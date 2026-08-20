# PRD — Canepa Cerisola artgallery

## Problem statement originale
Sito per la vendita di quadri di pittori abbastanza famosi. Sito molto professionale che invogli a comprare. Home page con scelta della tipologia di quadro (MARE, MONTI, CITTÀ, RITRATTI ecc.) per portare il cliente direttamente nella categoria di interesse. Homepage di impatto, catalogo, contatti con telefono ed email. Compatibile con il telefono (mobile).

## Scelte dell'utente
- Acquisto: carrello + richiesta d'acquisto (nessun pagamento online)
- Catalogo iniziale: dati di esempio realistici (da sostituire con i quadri veri)
- Area riservata admin con login per gestire i quadri
- Stile: fusione galleria scura elegante + boutique chiara raffinata
- Nome: Canepa Cerisola artgallery. Recapiti: segnaposto (+39 010 246 8100, info@canepacerisola.it)

## Personas
- Collezionista/cliente: sfoglia per categoria, vede dettagli e prezzi, aggiunge alla selezione, invia richiesta d'acquisto
- Gallerista (admin): gestisce catalogo e richieste ricevute

## Architettura
- Backend: FastAPI + MongoDB (motor), JWT bearer auth (admin singolo seedato da .env), prefisso /api
- Frontend: React 19, framer-motion (reveal mascherati, parallasse hero), lenis (smooth scroll), Tailwind, Shadcn UI, sonner
- Font: Cormorant Garamond (display) + Manrope (corpo). Accento oro #CBA365

## Implementato (17 agosto 2026)
- Multilingua: switcher con 7 lingue (IT, EN, FR, DE, RU, ZH, AR con RTL), testi UI tradotti; titoli/descrizioni dei quadri restano in italiano (contenuto del gallerista)
- Home cinetica: hero 100vh con parallasse + reveal riga-per-riga, marquee editoriale lento, griglia bento asimmetrica delle 6 categorie (MARE, MONTI, CITTÀ, RITRATTI, NATURA MORTA, ASTRATTI), manifesto a capitoli numerati, opere in evidenza, CTA finale
- Catalogo chiaro con filtri per categoria (query param ?categoria=)
- Dettaglio quadro: split screen, immagine sticky con cornice, specifiche, "Aggiungi alla Selezione", badge Venduto
- Carrello drawer (localStorage) + form richiesta d'acquisto -> POST /api/requests
- Pagina contatti con telefono/email/orari + form contatto
- Admin: login JWT, dashboard con tab Quadri (CRUD completo via dialog) e Richieste (lista + elimina)
- Seed: 12 quadri di esempio (2 per categoria), admin seedato idempotente
- Mobile responsive verificato (menu hamburger full-screen)

- Logo monogramma CC (favicon, apple-touch-icon, og-image, manifest)
- Import CSV da Google Sheets in admin (tab "Importa CSV"): colonne Titolo, Artista, Stile, Descrizione, Anno, Prezzo, Tecnica, Dimensioni, Immagine; mappatura stile→categoria tollerante, prezzo formato italiano; Libreria Immagini persistente con upload in blocco e pulsante "copia link" per ogni immagine; colonna Immagine accetta nome file, link interno (/api/files/...) o URL esterno; report con conferma verde ed errori per riga; CSV di esempio scaricabile

- Conferma acquisto in admin: pulsante "Conferma Acquisto" sulle richieste → email automatica di ringraziamento al cliente (Resend managed, template HTML brandizzato nero/oro in italiano con opere e totale), stato "confermata" con badge, doppia conferma bloccata; il quadro viene segnato automaticamente come Venduto (sparisce dalle opere disponibili)

## Verificato
- curl: login, /me, 401 senza token, CRUD quadri, creazione/lista richieste, filtri categoria
- UI: home scroll, catalogo -> dettaglio -> carrello -> invio richiesta (arrivata in admin), login admin, tab richieste, mobile home + menu

## Backlog prioritizzato
- P0: sostituire immagini/dati di esempio con quadri reali (alcune immagini seed sono foto stock non coerenti col soggetto)
- P1: upload immagini da admin (object storage) invece di URL; notifica email al gallerista a ogni richiesta (Resend); recapiti reali
- P2: stato richieste (nuova/contattata/chiusa), ricerca testuale nel catalogo, paginazione, opere correlate nel dettaglio, SEO/meta OG

## Prossimi task
1. Inserire recapiti reali (telefono/email/indirizzo)
2. Upload foto quadri dall'admin
3. Notifica email sulle richieste d'acquisto
