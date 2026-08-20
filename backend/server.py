from pathlib import Path
from dotenv import load_dotenv

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

import csv
import io
import ipaddress
import json
import logging
import os
import re
import unicodedata
import uuid
from datetime import datetime, timezone, timedelta
from html import escape
from html.parser import HTMLParser
from typing import List, Optional
from urllib.parse import urlparse

import bcrypt
import httpx
import jwt
import requests
from fastapi import FastAPI, APIRouter, File, Form, HTTPException, Depends, UploadFile
from fastapi.responses import Response
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, EmailStr
from starlette.middleware.cors import CORSMiddleware

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")

JWT_ALGORITHM = "HS256"
CATEGORIES = ["MARE", "MONTI", "CITTÀ", "RITRATTI", "NATURA MORTA", "ASTRATTI"]

security = HTTPBearer(auto_error=False)
logger = logging.getLogger(__name__)


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))


def create_token(user_id: str, email: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "exp": datetime.now(timezone.utc) + timedelta(hours=12),
        "type": "access",
    }
    return jwt.encode(payload, os.environ["JWT_SECRET"], algorithm=JWT_ALGORITHM)


async def get_admin(credentials: HTTPAuthorizationCredentials = Depends(security)):
    if not credentials:
        raise HTTPException(status_code=401, detail="Non autenticato")
    try:
        payload = jwt.decode(credentials.credentials, os.environ["JWT_SECRET"], algorithms=[JWT_ALGORITHM])
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Token non valido")
    user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0, "password_hash": 0})
    if not user or user.get("role") != "admin":
        raise HTTPException(status_code=401, detail="Non autorizzato")
    return user


class LoginInput(BaseModel):
    email: EmailStr
    password: str


class PaintingBase(BaseModel):
    title: str
    artist: str
    category: str
    price: float
    dimensions: str = ""
    technique: str = ""
    year: str = ""
    description: str = ""
    image_url: str
    available: bool = True
    featured: bool = False


class Painting(PaintingBase):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


class PaintingUpdate(BaseModel):
    title: Optional[str] = None
    artist: Optional[str] = None
    category: Optional[str] = None
    price: Optional[float] = None
    dimensions: Optional[str] = None
    technique: Optional[str] = None
    year: Optional[str] = None
    description: Optional[str] = None
    image_url: Optional[str] = None
    available: Optional[bool] = None
    featured: Optional[bool] = None


class RequestItem(BaseModel):
    painting_id: str
    title: str
    artist: str
    price: float


class PurchaseRequestCreate(BaseModel):
    type: str = "acquisto"
    name: str
    email: EmailStr
    phone: str = ""
    message: str = ""
    items: List[RequestItem] = []


class PurchaseRequest(PurchaseRequestCreate):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    status: str = "nuova"
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


@api_router.get("/")
async def root():
    return {"message": "Canepa Cerisola artgallery API"}


@api_router.post("/auth/login")
async def login(input: LoginInput):
    email = input.email.lower()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(input.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Credenziali non valide")
    token = create_token(user["id"], email)
    return {"token": token, "email": email, "role": user.get("role", "admin")}


@api_router.get("/auth/me")
async def me(admin=Depends(get_admin)):
    return admin


@api_router.get("/categories")
async def get_categories():
    result = []
    for cat in CATEGORIES:
        count = await db.paintings.count_documents({"category": cat})
        result.append({"name": cat, "count": count})
    return result


@api_router.get("/paintings", response_model=List[Painting])
async def list_paintings(category: Optional[str] = None, featured: Optional[bool] = None):
    query = {}
    if category:
        query["category"] = category
    if featured is not None:
        query["featured"] = featured
    paintings = await db.paintings.find(query, {"_id": 0}).sort("created_at", 1).to_list(500)
    return paintings


@api_router.get("/paintings/{painting_id}", response_model=Painting)
async def get_painting(painting_id: str):
    painting = await db.paintings.find_one({"id": painting_id}, {"_id": 0})
    if not painting:
        raise HTTPException(status_code=404, detail="Quadro non trovato")
    return painting


@api_router.post("/paintings", response_model=Painting)
async def create_painting(input: PaintingBase, admin=Depends(get_admin)):
    painting = Painting(**input.model_dump())
    await db.paintings.insert_one(painting.model_dump())
    return painting


@api_router.put("/paintings/{painting_id}", response_model=Painting)
async def update_painting(painting_id: str, input: PaintingUpdate, admin=Depends(get_admin)):
    update = {k: v for k, v in input.model_dump().items() if v is not None}
    if not update:
        raise HTTPException(status_code=400, detail="Nessun dato da aggiornare")
    result = await db.paintings.update_one({"id": painting_id}, {"$set": update})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Quadro non trovato")
    painting = await db.paintings.find_one({"id": painting_id}, {"_id": 0})
    return painting


@api_router.delete("/paintings/{painting_id}")
async def delete_painting(painting_id: str, admin=Depends(get_admin)):
    result = await db.paintings.delete_one({"id": painting_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Quadro non trovato")
    return {"deleted": True}


@api_router.post("/requests", response_model=PurchaseRequest)
async def create_request(input: PurchaseRequestCreate):
    request = PurchaseRequest(**input.model_dump())
    await db.requests.insert_one(request.model_dump())
    return request


@api_router.get("/requests", response_model=List[PurchaseRequest])
async def list_requests(admin=Depends(get_admin)):
    return await db.requests.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)


@api_router.delete("/requests/{request_id}")
async def delete_request(request_id: str, admin=Depends(get_admin)):
    result = await db.requests.delete_one({"id": request_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Richiesta non trovata")
    return {"deleted": True}


STORAGE_BASE = (os.environ.get("INTEGRATION_PROXY_URL") or "").strip() or "https://integrations.emergentagent.com"
STORAGE_URL = STORAGE_BASE.rstrip("/") + "/objstore/api/v1/storage"
APP_NAME = "canepa-cerisola"
storage_key = None


def init_storage(force: bool = False):
    global storage_key
    if storage_key and not force:
        return storage_key
    resp = requests.post(f"{STORAGE_URL}/init", json={"emergent_key": os.environ.get("EMERGENT_LLM_KEY")}, timeout=30)
    resp.raise_for_status()
    storage_key = resp.json()["storage_key"]
    return storage_key


def put_object(path: str, data: bytes, content_type: str) -> dict:
    key = init_storage()
    resp = requests.put(
        f"{STORAGE_URL}/objects/{path}",
        headers={"X-Storage-Key": key, "Content-Type": content_type},
        data=data,
        timeout=120,
    )
    resp.raise_for_status()
    return resp.json()


def get_object(path: str):
    key = init_storage()
    resp = requests.get(f"{STORAGE_URL}/objects/{path}", headers={"X-Storage-Key": key}, timeout=60)
    resp.raise_for_status()
    return resp.content, resp.headers.get("Content-Type", "application/octet-stream")


ALLOWED_IMAGE_TYPES = {"jpg": "image/jpeg", "jpeg": "image/jpeg", "png": "image/png", "webp": "image/webp"}


@api_router.post("/images/upload")
async def upload_images(files: List[UploadFile] = File(...), admin=Depends(get_admin)):
    uploaded = []
    errors = []
    for f in files:
        ext = f.filename.rsplit(".", 1)[-1].lower() if "." in f.filename else ""
        if ext not in ALLOWED_IMAGE_TYPES:
            errors.append({"filename": f.filename, "message": "Formato non supportato (usa JPG, PNG o WEBP)"})
            continue
        data = await f.read()
        if len(data) > 15 * 1024 * 1024:
            errors.append({"filename": f.filename, "message": "File troppo grande (max 15 MB)"})
            continue
        path = f"{APP_NAME}/uploads/{uuid.uuid4()}.{ext}"
        try:
            result = put_object(path, data, ALLOWED_IMAGE_TYPES[ext])
        except Exception as e:
            logger.error("Upload fallito per %s: %s", f.filename, e)
            errors.append({"filename": f.filename, "message": "Caricamento fallito, riprova"})
            continue
        await db.files.insert_one({
            "id": str(uuid.uuid4()),
            "storage_path": result["path"],
            "original_filename": f.filename,
            "content_type": ALLOWED_IMAGE_TYPES[ext],
            "size": result.get("size", len(data)),
            "is_deleted": False,
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
        uploaded.append({"filename": f.filename, "path": result["path"]})
    return {"uploaded": uploaded, "errors": errors}


@api_router.get("/files/{path:path}")
async def serve_file(path: str):
    record = await db.files.find_one({"storage_path": path, "is_deleted": False}, {"_id": 0})
    if not record:
        raise HTTPException(status_code=404, detail="File non trovato")
    try:
        data, content_type = get_object(path)
    except Exception:
        raise HTTPException(status_code=404, detail="File non trovato")
    return Response(content=data, media_type=record.get("content_type", content_type))


@api_router.get("/images")
async def list_images(admin=Depends(get_admin)):
    return await db.files.find({"is_deleted": False}, {"_id": 0}).sort("created_at", -1).to_list(500)


STYLE_MAP = {
    "mare": "MARE",
    "monti": "MONTI",
    "montagna": "MONTI",
    "montagne": "MONTI",
    "citta": "CITTÀ",
    "ritratti": "RITRATTI",
    "ritratto": "RITRATTI",
    "natura morta": "NATURA MORTA",
    "astratti": "ASTRATTI",
    "astratto": "ASTRATTI",
}


def normalize_style(value: str) -> Optional[str]:
    normalized = unicodedata.normalize("NFKD", value).encode("ascii", "ignore").decode()
    normalized = " ".join(normalized.strip().lower().split())
    return STYLE_MAP.get(normalized)


def parse_price(raw: str) -> Optional[float]:
    s = raw.replace("€", "").replace(" ", "").strip()
    if not s:
        return None
    if "," in s and "." in s:
        s = s.replace(".", "").replace(",", ".")
    elif "," in s:
        s = s.replace(",", ".")
    try:
        return float(s)
    except ValueError:
        return None


@api_router.post("/paintings/import")
async def import_paintings(file: UploadFile = File(...), image_map: str = Form("{}"), admin=Depends(get_admin)):
    if not file.filename.lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="Il file deve essere un CSV esportato da Google Sheets")
    try:
        content = (await file.read()).decode("utf-8-sig")
    except UnicodeDecodeError:
        raise HTTPException(status_code=400, detail="Impossibile leggere il file: esportalo di nuovo da Google Sheets (CSV UTF-8)")
    try:
        images = json.loads(image_map)
    except json.JSONDecodeError:
        images = {}
    images_lower = {k.strip().lower(): v for k, v in images.items()}

    reader = csv.DictReader(io.StringIO(content))
    headers = {h.strip().lower(): h for h in (reader.fieldnames or [])}
    required = ["titolo", "artista", "stile", "prezzo"]
    missing = [c for c in required if c not in headers]
    if missing:
        raise HTTPException(
            status_code=400,
            detail=f"Colonne mancanti nel CSV: {', '.join(missing)}. Servono: Titolo, Artista, Stile, Prezzo (più Descrizione, Anno, Tecnica, Dimensioni, Immagine)",
        )

    def col(row, name):
        original = headers.get(name)
        return (row.get(original) or "").strip() if original else ""

    imported = 0
    errors = []
    for idx, row in enumerate(reader, start=2):
        title = col(row, "titolo")
        artist = col(row, "artista")
        style_raw = col(row, "stile")
        price_raw = col(row, "prezzo")
        if not any([title, artist, style_raw, price_raw]):
            continue
        if not title or not artist:
            errors.append({"row": idx, "message": "Titolo e Artista sono obbligatori"})
            continue
        category = normalize_style(style_raw)
        if not category:
            errors.append({
                "row": idx,
                "message": f"Stile '{style_raw}' non riconosciuto. Valori ammessi: Mare, Monti, Città, Ritratti, Natura Morta, Astratti",
            })
            continue
        price = parse_price(price_raw)
        if price is None or price <= 0:
            errors.append({"row": idx, "message": f"Prezzo '{price_raw}' non valido"})
            continue
        image_name = col(row, "immagine")
        image_url = None
        if image_name:
            if image_name.startswith("http://") or image_name.startswith("https://") or image_name.startswith("/api/files/"):
                image_url = image_name
            else:
                image_url = images_lower.get(image_name.lower())
        if not image_url:
            label = image_name if image_name else "non indicata"
            errors.append({
                "row": idx,
                "message": f"Immagine '{label}' non trovata: usa il nome di un file della Libreria Immagini oppure un link diretto",
            })
            continue
        painting = Painting(
            title=title,
            artist=artist,
            category=category,
            price=price,
            description=col(row, "descrizione"),
            year=col(row, "anno"),
            technique=col(row, "tecnica"),
            dimensions=col(row, "dimensioni"),
            image_url=image_url,
        )
        await db.paintings.insert_one(painting.model_dump())
        imported += 1
    return {"imported": imported, "errors": errors}


EMAIL_BASE_URL = "https://integrations.emergentagent.com"
EMAIL_KEY = os.environ["EMERGENT_EMAIL_KEY"]
EMAIL_FROM_NAME = os.environ["EMAIL_FROM_NAME"]
EMAIL_REPLY_TO = os.environ.get("EMAIL_REPLY_TO")

_SHORTENERS = ("bit.ly", "tinyurl.com", "t.co", "is.gd", "cutt.ly", "goo.gl", "rebrand.ly")
_CRED_ASK = ("reply with your password", "reply with the code", "send your password", "cvv",
             "send us your password", "enter your password below", "confirm your card number",
             "your full card number", "seed phrase", "recovery phrase", "verify your card",
             "social security number", "confirm your bank details")
_HOSTISH = re.compile(r"\b(?:https?://)?((?:[a-z0-9-]+\.)+[a-z]{2,})", re.I)


def _host_ok(host: str) -> bool:
    if not host or "xn--" in host:
        return False
    try:
        ipaddress.ip_address(host)
        return False
    except ValueError:
        pass
    return not any(host == s or host.endswith("." + s) for s in _SHORTENERS)


def _same_site(shown: str, real: str) -> bool:
    return shown == real or real.endswith("." + shown) or shown.endswith("." + real)


class _EmailScan(HTMLParser):
    def __init__(self):
        super().__init__()
        self.tags, self.urls, self.anchors = set(), [], []
        self._href, self._text = None, []

    def handle_starttag(self, tag, attrs):
        self.tags.add(tag.lower())
        self.urls += [v for k, v in attrs if k.lower() in ("href", "src") and v]
        if tag.lower() == "a":
            self._href = dict((k.lower(), v) for k, v in attrs).get("href")
            self._text = []

    def handle_data(self, data):
        if self._href is not None:
            self._text.append(data)

    def handle_endtag(self, tag):
        if tag.lower() == "a" and self._href is not None:
            self.anchors.append((self._href, "".join(self._text)))
            self._href, self._text = None, []


def _assert_safe_email(subject: str, html: str) -> None:
    scan = _EmailScan()
    scan.feed(html)
    if scan.tags & {"form", "input", "textarea", "select"}:
        raise ValueError("No forms or input fields in email (G2)")
    body = f"{subject}\n{html}".lower()
    for p in _CRED_ASK:
        if p in body:
            raise ValueError(f"Email asks the recipient for credentials: {p!r} (G2)")
    for url in scan.urls:
        low = url.strip().lower()
        if low.startswith(("mailto:", "tel:", "cid:", "#")):
            continue
        if not low.startswith("https://"):
            raise ValueError(f"Email links/assets must be absolute https: {url!r} (G3)")
        host = urlparse(low).hostname or ""
        if not _host_ok(host) or urlparse(low).username is not None:
            raise ValueError(f"Shortened, numeric-host or credential-bearing URL: {url!r} (G3)")
    for href, text in scan.anchors:
        real = urlparse(href.strip().lower()).hostname or ""
        if not real:
            continue
        for m in _HOSTISH.finditer(text):
            if not _same_site(m.group(1).lower(), real):
                raise ValueError(f"Anchor text {m.group(1)!r} != real link host {real!r} (G3)")


async def send_email(*, to: str, subject: str, html: str, reply_to: Optional[str] = None) -> Optional[str]:
    _assert_safe_email(subject, html)
    payload = {"to": [to], "subject": subject, "html": html, "from_name": EMAIL_FROM_NAME}
    if reply_to or EMAIL_REPLY_TO:
        payload["contact_email"] = reply_to or EMAIL_REPLY_TO
    try:
        async with httpx.AsyncClient(timeout=30) as http:
            resp = await http.post(
                f"{EMAIL_BASE_URL}/api/v1/email/send",
                headers={"X-Email-Key": EMAIL_KEY},
                json=payload,
            )
        resp.raise_for_status()
        return resp.json().get("id")
    except httpx.HTTPStatusError as e:
        logger.error("Email send failed: %s %s", e.response.status_code, e.response.text)
        raise HTTPException(status_code=502, detail="Invio email non riuscito. Riprova.")
    except HTTPException:
        raise
    except Exception as e:
        logger.error("Email send error: %s", e)
        raise HTTPException(status_code=500, detail="Invio email non riuscito. Riprova.")


def format_eur(value: float) -> str:
    return f"{value:,.0f} €".replace(",", ".")


def build_confirmation_html(request: dict) -> str:
    name = escape(request.get("name", ""))
    items = request.get("items", [])
    items_block = ""
    if items:
        rows = "".join(
            '<tr>'
            f'<td style="padding:12px 0;border-bottom:1px solid #eee;font-family:Georgia,serif;font-size:16px;color:#0A0A0A">{escape(i["title"])}'
            f'<br><span style="font-family:Arial,sans-serif;font-size:12px;color:#888">{escape(i["artist"])}</span></td>'
            f'<td style="padding:12px 0;border-bottom:1px solid #eee;text-align:right;font-family:Arial,sans-serif;font-size:14px;color:#0A0A0A;white-space:nowrap">{format_eur(i["price"])}</td>'
            "</tr>"
            for i in items
        )
        total = sum(i["price"] for i in items)
        items_block = (
            '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:28px 0">'
            f"{rows}"
            "<tr>"
            '<td style="padding:16px 0 0;font-family:Arial,sans-serif;font-size:11px;letter-spacing:3px;color:#999">TOTALE</td>'
            f'<td style="padding:16px 0 0;text-align:right;font-family:Georgia,serif;font-size:22px;color:#0A0A0A">{format_eur(total)}</td>'
            "</tr></table>"
        )

    return (
        '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F9F8F6;padding:40px 12px">'
        '<tr><td align="center">'
        '<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%">'
        '<tr><td style="background:#050505;padding:36px 40px;text-align:center">'
        '<span style="font-family:Georgia,serif;font-size:26px;color:#ffffff">Canepa Cerisola</span><br>'
        '<span style="font-family:Arial,sans-serif;font-size:10px;letter-spacing:6px;color:#CBA365">ARTGALLERY</span>'
        "</td></tr>"
        '<tr><td style="background:#ffffff;padding:44px 40px">'
        f'<p style="margin:0;font-family:Georgia,serif;font-size:24px;color:#0A0A0A">Gentile {name},</p>'
        '<p style="margin:20px 0 0;font-family:Arial,sans-serif;font-size:14px;line-height:1.8;color:#444">'
        "grazie di cuore per aver scelto la nostra galleria. &Egrave; un piacere confermarle la sua richiesta "
        "d&rsquo;acquisto: le opere da lei scelte sono ora riservate a lei e a nessun altro.</p>"
        f"{items_block}"
        '<p style="margin:0;font-family:Arial,sans-serif;font-size:14px;line-height:1.8;color:#444">'
        "Nelle prossime ore la ricontatteremo personalmente per concordare ogni dettaglio &mdash; consegna, imballo "
        "dedicato e modalit&agrave; di pagamento &mdash; con la cura e la discrezione che riserviamo a ogni nostro cliente.</p>"
        '<p style="margin:20px 0 0;font-family:Arial,sans-serif;font-size:14px;line-height:1.8;color:#444">'
        "Ogni opera che lascia la nostra galleria porta con s&eacute; una storia: siamo felici che il prossimo "
        "capitolo lo scriva nella sua casa.</p>"
        '<p style="margin:20px 0 0;font-family:Arial,sans-serif;font-size:14px;line-height:1.8;color:#444">'
        "Per qualsiasi necessit&agrave; pu&ograve; rispondere direttamente a questa email oppure chiamarci al "
        "+39 010 246 8100: saremo felici di assisterla.</p>"
        '<p style="margin:28px 0 0;font-family:Arial,sans-serif;font-size:14px;line-height:1.8;color:#444">'
        "Con stima e gratitudine,<br>"
        '<span style="font-family:Georgia,serif;font-size:16px;color:#0A0A0A">Canepa Cerisola artgallery</span></p>'
        "</td></tr>"
        '<tr><td style="background:#050505;padding:20px 40px;text-align:center">'
        '<span style="font-family:Arial,sans-serif;font-size:10px;letter-spacing:2px;color:#777">'
        "CANEPA CERISOLA ARTGALLERY &mdash; VENDITA ONLINE DI OPERE D&rsquo;ARTE</span>"
        "</td></tr>"
        "</table></td></tr></table>"
    )


@api_router.post("/requests/{request_id}/confirm")
async def confirm_request(request_id: str, admin=Depends(get_admin)):
    request = await db.requests.find_one({"id": request_id}, {"_id": 0})
    if not request:
        raise HTTPException(status_code=404, detail="Richiesta non trovata")
    if request.get("status") == "confermata":
        raise HTTPException(status_code=400, detail="Questa richiesta è già stata confermata")
    subject = f"La sua richiesta è confermata — {EMAIL_FROM_NAME}"
    html = build_confirmation_html(request)
    email_id = await send_email(to=request["email"], subject=subject, html=html)
    await db.requests.update_one(
        {"id": request_id},
        {"$set": {"status": "confermata", "confirmed_at": datetime.now(timezone.utc).isoformat(), "email_id": email_id}},
    )
    for item in request.get("items", []):
        await db.paintings.update_one({"id": item["painting_id"]}, {"$set": {"available": False}})
    return {"status": "confermata", "email_id": email_id}


SEED_PAINTINGS = [
    {"title": "Alba su Portofino", "artist": "Ettore Maggi", "category": "MARE", "price": 4800,
     "dimensions": "80 × 100 cm", "technique": "Olio su tela", "year": "1987", "featured": True,
     "description": "La luce del primo mattino accende il borgo ligure: pennellate dense e materiche restituiscono il respiro del mare.",
     "image_url": "https://picsum.photos/seed/cc-mare-1/900/1200"},
    {"title": "Mareggiata d'Inverno", "artist": "Livia Sartori", "category": "MARE", "price": 3200,
     "dimensions": "60 × 80 cm", "technique": "Olio su tavola", "year": "1994",
     "description": "Una scossa di blu e grigio: la forza del mare d'inverno, tra schiuma e vento, in una composizione di rara intensità.",
     "image_url": "https://picsum.photos/seed/cc-mare-2/900/1200"},
    {"title": "Pascolo Alpino", "artist": "Bruno Valsesia", "category": "MONTI", "price": 5600,
     "dimensions": "100 × 120 cm", "technique": "Olio su tela", "year": "1979", "featured": False,
     "description": "Alpeggi luminosi e figure en plein air: un omaggio alla tradizione paesaggistica di fine Ottocento.",
     "image_url": "https://images.unsplash.com/photo-1781704285928-e324f160a4ad?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2Njl8MHwxfHNlYXJjaHwxfHxjbGFzc2ljJTIwZmluZSUyMGFydCUyMG9pbCUyMHBhaW50aW5nJTIwbGFuZHNjYXBlJTIwcG9ydHJhaXR8ZW58MHx8fHwxNzg2OTY3MDMwfDA&ixlib=rb-4.1.0&q=85"},
    {"title": "Cime al Tramonto", "artist": "Bruno Valsesia", "category": "MONTI", "price": 4100,
     "dimensions": "70 × 90 cm", "technique": "Olio su tela", "year": "1983",
     "description": "Gli ultimi raggi incendiano le creste: una sinfonia di rosa e viola sospesa tra cielo e roccia.",
     "image_url": "https://picsum.photos/seed/cc-monti-2/900/1200"},
    {"title": "Notturno Metropolitano", "artist": "Carla Ferrero", "category": "CITTÀ", "price": 6200,
     "dimensions": "90 × 120 cm", "technique": "Acrilico su tela", "year": "2008", "featured": False,
     "description": "La città di notte come palcoscenico di luci e riflessi: geometrie urbane e umanità in movimento.",
     "image_url": "https://picsum.photos/seed/cc-citta-1/900/1200"},
    {"title": "Vicoli della Vecchia Genova", "artist": "Aldo Bruzzone", "category": "CITTÀ", "price": 3900,
     "dimensions": "60 × 90 cm", "technique": "Olio su tela", "year": "1991",
     "description": "I carruggi genovesi in una luce obliqua di mezzogiorno: memoria e quotidianità in equilibrio perfetto.",
     "image_url": "https://picsum.photos/seed/cc-citta-2/900/1200"},
    {"title": "La Dama col Ventaglio", "artist": "Ettore Maggi", "category": "RITRATTI", "price": 9500,
     "dimensions": "70 × 100 cm", "technique": "Olio su tela", "year": "1975", "featured": True,
     "description": "Un ritratto di scuola classica: lo sguardo della dama, appena velato, domina la scena con eleganza senza tempo.",
     "image_url": "https://images.unsplash.com/photo-1786099875141-da2a84a63107?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2Njl8MHwxfHNlYXJjaHwyfHxjbGFzc2ljJTIwZmluZSUyMGFydCUyMG9pbCUyMHBhaW50aW5nJTIwbGFuZHNjYXBlJTIwcG9ydHJhaXR8ZW58MHx8fHwxNzg2OTY3MDMwfDA&ixlib=rb-4.1.0&q=85"},
    {"title": "Ritratto di Giovane Donna", "artist": "Livia Sartori", "category": "RITRATTI", "price": 5400,
     "dimensions": "50 × 70 cm", "technique": "Olio su tavola", "year": "1998",
     "description": "Un volto che emerge dal fondo scuro con la luce cara¬vaggesca dei grandi maestri: intenso, silenzioso, indimenticabile.",
     "image_url": "https://picsum.photos/seed/cc-ritratti-2/900/1200"},
    {"title": "Melograni e Argento", "artist": "Aldo Bruzzone", "category": "NATURA MORTA", "price": 2800,
     "dimensions": "50 × 60 cm", "technique": "Olio su tela", "year": "2002",
     "description": "Frutti maturi e argenteria antica: una natura morta di tradizione fiamminga, curata in ogni riflesso.",
     "image_url": "https://picsum.photos/seed/cc-natura-1/900/1200"},
    {"title": "Composizione con Limoni", "artist": "Carla Ferrero", "category": "NATURA MORTA", "price": 2400,
     "dimensions": "40 × 50 cm", "technique": "Olio su tavola", "year": "2011",
     "description": "Il giallo dei limoni esplode sul fondo neutro: semplicità mediterranea e rigore compositivo.",
     "image_url": "https://picsum.photos/seed/cc-natura-2/900/1200"},
    {"title": "Frammenti di Luce", "artist": "Mario Castelnuovo", "category": "ASTRATTI", "price": 7200,
     "dimensions": "120 × 150 cm", "technique": "Tecnica mista su tela", "year": "2019", "featured": True,
     "description": "Campiture cromatiche che si fondono e si respingono: un astrattismo lirico di grande presenza scenica.",
     "image_url": "https://images.unsplash.com/photo-1541512416146-3cf58d6b27cc?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzB8MHwxfHNlYXJjaHw0fHxtb2Rlcm4lMjBhYnN0cmFjdCUyMGNvbnRlbXBvcmFyeSUyMHBhaW50aW5nJTIwYXJ0fGVufDB8fHx8MTc4Njk2NzAzMHww&ixlib=rb-4.1.0&q=85"},
    {"title": "Oceano Interiore", "artist": "Mario Castelnuovo", "category": "ASTRATTI", "price": 6800,
     "dimensions": "100 × 140 cm", "technique": "Acrilico su tela", "year": "2021",
     "description": "Onde di blu e bianco in perenne movimento: un'opera che trasforma lo spazio in cui viene accolta.",
     "image_url": "https://images.unsplash.com/photo-1618331833071-ce81bd50d300?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzB8MHwxfHNlYXJjaHwzfHxtb2Rlcm4lMjBhYnN0cmFjdCUyMGNvbnRlbXBvcmFyeSUyMHBhaW50aW5nJTIwYXJ0fGVufDB8fHx8MTc4Njk2NzAzMHww&ixlib=rb-4.1.0&q=85"},
]


async def seed_admin():
    admin_email = os.environ.get("ADMIN_EMAIL")
    admin_password = os.environ.get("ADMIN_PASSWORD")
    existing = await db.users.find_one({"email": admin_email})
    if existing is None:
        await db.users.insert_one({
            "id": str(uuid.uuid4()),
            "email": admin_email,
            "password_hash": hash_password(admin_password),
            "name": "Admin Galleria",
            "role": "admin",
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
        logger.info("Admin seeded: %s", admin_email)
    elif not verify_password(admin_password, existing["password_hash"]):
        await db.users.update_one({"email": admin_email}, {"$set": {"password_hash": hash_password(admin_password)}})
        logger.info("Admin password updated: %s", admin_email)


async def seed_paintings():
    count = await db.paintings.count_documents({})
    if count > 0:
        return
    for p in SEED_PAINTINGS:
        painting = Painting(**p)
        await db.paintings.insert_one(painting.model_dump())
    logger.info("Seeded %d paintings", len(SEED_PAINTINGS))


@app.on_event("startup")
async def startup():
    await db.users.create_index("email", unique=True)
    await seed_admin()
    await seed_paintings()
    try:
        init_storage()
        logger.info("Object storage initialized")
    except Exception as e:
        logger.error("Storage init failed: %s", e)


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
