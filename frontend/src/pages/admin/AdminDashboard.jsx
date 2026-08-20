import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { LogOut, Pencil, Plus, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AdminImport } from "@/components/AdminImport";
import api, { apiErrorMessage, formatDate, formatPrice } from "@/lib/api";

const CATEGORIES = ["MARE", "MONTI", "CITTÀ", "RITRATTI", "NATURA MORTA", "ASTRATTI"];

const EMPTY_FORM = {
  title: "",
  artist: "",
  category: "MARE",
  price: "",
  dimensions: "",
  technique: "",
  year: "",
  description: "",
  image_url: "",
  available: true,
  featured: false,
};

const inputCls =
  "w-full border border-black/15 bg-white px-3 py-2.5 text-sm outline-none transition-colors focus:border-[#CBA365]";

function PaintingForm({ initial, onSave, onCancel, saving }) {
  const [form, setForm] = useState(initial);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));

  return (
    <form
      data-testid="painting-form"
      onSubmit={(e) => {
        e.preventDefault();
        onSave({ ...form, price: Number(form.price) });
      }}
      className="grid grid-cols-1 gap-4 md:grid-cols-2"
    >
      <input data-testid="form-title" required placeholder="Titolo *" value={form.title} onChange={set("title")} className={inputCls} />
      <input data-testid="form-artist" required placeholder="Artista *" value={form.artist} onChange={set("artist")} className={inputCls} />
      <select data-testid="form-category" value={form.category} onChange={set("category")} className={inputCls}>
        {CATEGORIES.map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
      </select>
      <input data-testid="form-price" required type="number" min="0" step="1" placeholder="Prezzo (€) *" value={form.price} onChange={set("price")} className={inputCls} />
      <input data-testid="form-dimensions" placeholder="Dimensioni (es. 80 × 100 cm)" value={form.dimensions} onChange={set("dimensions")} className={inputCls} />
      <input data-testid="form-technique" placeholder="Tecnica (es. Olio su tela)" value={form.technique} onChange={set("technique")} className={inputCls} />
      <input data-testid="form-year" placeholder="Anno" value={form.year} onChange={set("year")} className={inputCls} />
      <input data-testid="form-image-url" required placeholder="URL immagine *" value={form.image_url} onChange={set("image_url")} className={inputCls} />
      <textarea data-testid="form-description" rows={3} placeholder="Descrizione" value={form.description} onChange={set("description")} className={`${inputCls} md:col-span-2`} />
      <label className="flex items-center gap-3 text-sm text-zinc-600">
        <input data-testid="form-available" type="checkbox" checked={form.available} onChange={set("available")} className="h-4 w-4 accent-[#CBA365]" />
        Disponibile
      </label>
      <label className="flex items-center gap-3 text-sm text-zinc-600">
        <input data-testid="form-featured" type="checkbox" checked={form.featured} onChange={set("featured")} className="h-4 w-4 accent-[#CBA365]" />
        In evidenza
      </label>
      <div className="flex gap-3 md:col-span-2">
        <button
          data-testid="painting-form-submit"
          disabled={saving}
          className="bg-[#0A0A0A] px-8 py-3 text-xs font-semibold uppercase tracking-[0.25em] text-white transition-colors hover:bg-[#CBA365] hover:text-black disabled:opacity-50"
        >
          {saving ? "Salvataggio…" : "Salva"}
        </button>
        <button
          type="button"
          data-testid="painting-form-cancel"
          onClick={onCancel}
          className="border border-black/20 px-8 py-3 text-xs uppercase tracking-[0.25em] text-zinc-600 transition-colors hover:border-black hover:text-black"
        >
          Annulla
        </button>
      </div>
    </form>
  );
}

export default function AdminDashboard() {
  const [tab, setTab] = useState("quadri");
  const [paintings, setPaintings] = useState([]);
  const [requests, setRequests] = useState([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();

  const load = useCallback(() => {
    api.get("/paintings").then((r) => setPaintings(r.data)).catch(() => {});
    api.get("/requests").then((r) => setRequests(r.data)).catch(() => {});
  }, []);

  useEffect(() => {
    if (!localStorage.getItem("cc_admin_token")) {
      navigate("/admin/login");
      return;
    }
    api.get("/auth/me").then(load).catch(() => navigate("/admin/login"));
  }, [navigate, load]);

  const logout = () => {
    localStorage.removeItem("cc_admin_token");
    navigate("/admin/login");
  };

  const save = async (form) => {
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/paintings/${editing.id}`, form);
        toast.success("Quadro aggiornato");
      } else {
        await api.post("/paintings", form);
        toast.success("Quadro aggiunto al catalogo");
      }
      setDialogOpen(false);
      setEditing(null);
      load();
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const removePainting = async (p) => {
    if (!window.confirm(`Eliminare "${p.title}"?`)) return;
    try {
      await api.delete(`/paintings/${p.id}`);
      toast.success("Quadro eliminato");
      load();
    } catch (err) {
      toast.error(apiErrorMessage(err));
    }
  };

  const removeRequest = async (r) => {
    try {
      await api.delete(`/requests/${r.id}`);
      toast.success("Richiesta eliminata");
      load();
    } catch (err) {
      toast.error(apiErrorMessage(err));
    }
  };

  const [confirming, setConfirming] = useState(null);
  const confirmRequest = async (r) => {
    setConfirming(r.id);
    try {
      await api.post(`/requests/${r.id}/confirm`);
      toast.success(`Acquisto confermato: email inviata a ${r.email} e quadro segnato come venduto`);
      load();
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setConfirming(null);
    }
  };

  const tabBtn = (key, label, testid) => (
    <button
      data-testid={testid}
      onClick={() => setTab(key)}
      className={`pb-3 text-xs uppercase tracking-[0.25em] transition-colors ${
        tab === key ? "border-b-2 border-[#CBA365] text-black" : "text-zinc-400 hover:text-black"
      }`}
    >
      {label}
    </button>
  );

  return (
    <main data-testid="admin-dashboard" className="min-h-screen bg-[#F9F8F6] px-6 pb-24 pt-10 md:px-12">
      <div className="flex flex-wrap items-center justify-between gap-6">
        <div>
          <p className="font-serif text-3xl font-light text-[#0A0A0A]">Dashboard</p>
          <p className="mt-1 text-[10px] uppercase tracking-[0.35em] text-[#CBA365]">Canepa Cerisola artgallery</p>
        </div>
        <div className="flex gap-3">
          <button
            data-testid="admin-new-painting-button"
            onClick={() => {
              setEditing(null);
              setDialogOpen(true);
            }}
            className="flex items-center gap-2 bg-[#0A0A0A] px-6 py-3 text-xs font-semibold uppercase tracking-[0.2em] text-white transition-colors hover:bg-[#CBA365] hover:text-black"
          >
            <Plus className="h-4 w-4" /> Nuovo Quadro
          </button>
          <button
            data-testid="admin-logout-button"
            onClick={logout}
            className="flex items-center gap-2 border border-black/20 px-6 py-3 text-xs uppercase tracking-[0.2em] text-zinc-600 transition-colors hover:border-black hover:text-black"
          >
            <LogOut className="h-4 w-4" /> Esci
          </button>
        </div>
      </div>

      <div className="mt-10 flex gap-8 border-b border-black/10">
        {tabBtn("quadri", `Quadri (${paintings.length})`, "admin-tab-quadri")}
        {tabBtn("richieste", `Richieste (${requests.length})`, "admin-tab-richieste")}
        {tabBtn("importa", "Importa CSV", "admin-tab-importa")}
      </div>

      {tab === "quadri" && (
        <div data-testid="admin-paintings-table" className="mt-8 overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="border-b border-black/10 text-xs uppercase tracking-[0.2em] text-zinc-500">
                <th className="py-3 pr-4 font-medium">Opera</th>
                <th className="py-3 pr-4 font-medium">Artista</th>
                <th className="py-3 pr-4 font-medium">Categoria</th>
                <th className="py-3 pr-4 font-medium">Prezzo</th>
                <th className="py-3 pr-4 font-medium">Stato</th>
                <th className="py-3 font-medium">Azioni</th>
              </tr>
            </thead>
            <tbody>
              {paintings.map((p) => (
                <tr key={p.id} data-testid={`admin-row-${p.id}`} className="border-b border-black/5">
                  <td className="py-4 pr-4">
                    <div className="flex items-center gap-4">
                      <img src={p.image_url} alt="" className="h-14 w-11 object-cover" />
                      <span className="font-medium text-[#0A0A0A]">{p.title}</span>
                    </div>
                  </td>
                  <td className="py-4 pr-4 text-zinc-600">{p.artist}</td>
                  <td className="py-4 pr-4 text-zinc-600">{p.category}</td>
                  <td className="py-4 pr-4 text-zinc-600">{formatPrice(p.price)}</td>
                  <td className="py-4 pr-4">
                    <span className={`px-2 py-1 text-[10px] uppercase tracking-[0.15em] ${p.available ? "bg-emerald-100 text-emerald-700" : "bg-zinc-200 text-zinc-500"}`}>
                      {p.available ? "Disponibile" : "Venduto"}
                    </span>
                  </td>
                  <td className="py-4">
                    <div className="flex gap-2">
                      <button
                        data-testid={`admin-edit-${p.id}`}
                        onClick={() => {
                          setEditing(p);
                          setDialogOpen(true);
                        }}
                        aria-label={`Modifica ${p.title}`}
                        className="border border-black/15 p-2 text-zinc-600 transition-colors hover:border-black hover:text-black"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        data-testid={`admin-delete-${p.id}`}
                        onClick={() => removePainting(p)}
                        aria-label={`Elimina ${p.title}`}
                        className="border border-black/15 p-2 text-zinc-600 transition-colors hover:border-red-500 hover:text-red-500"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "richieste" && (
        <div data-testid="admin-requests-list" className="mt-8 grid gap-6 lg:grid-cols-2">
          {requests.length === 0 && (
            <p data-testid="admin-requests-empty" className="text-sm text-zinc-500">
              Nessuna richiesta ricevuta finora.
            </p>
          )}
          {requests.map((r) => (
            <div key={r.id} data-testid={`request-card-${r.id}`} className="border border-black/10 bg-white p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-serif text-xl text-[#0A0A0A]">{r.name}</p>
                  <p className="mt-1 text-xs text-zinc-500">
                    {r.email} {r.phone && `· ${r.phone}`}
                  </p>
                </div>
                <span className={`px-2 py-1 text-[10px] uppercase tracking-[0.15em] ${r.type === "acquisto" ? "bg-[#CBA365]/15 text-[#8a6a33]" : "bg-zinc-100 text-zinc-500"}`}>
                  {r.type}
                </span>
              </div>
              {r.items.length > 0 && (
                <ul className="mt-4 border-t border-black/5 pt-4 text-sm text-zinc-700">
                  {r.items.map((i) => (
                    <li key={i.painting_id} className="flex justify-between gap-4 py-1">
                      <span>
                        {i.title} <span className="text-zinc-400">— {i.artist}</span>
                      </span>
                      <span>{formatPrice(i.price)}</span>
                    </li>
                  ))}
                </ul>
              )}
              {r.message && <p className="mt-4 text-sm italic text-zinc-500">“{r.message}”</p>}
              <div className="mt-4 flex items-center justify-between border-t border-black/5 pt-4">
                <span className="text-xs text-zinc-400">{formatDate(r.created_at)}</span>
                <div className="flex items-center gap-5">
                  {r.type === "acquisto" && r.status !== "confermata" ? (
                    <button
                      data-testid={`request-confirm-${r.id}`}
                      onClick={() => confirmRequest(r)}
                      disabled={confirming === r.id}
                      className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8a6a33] transition-colors hover:text-black disabled:opacity-40"
                    >
                      {confirming === r.id ? "Invio email…" : "Conferma Acquisto"}
                    </button>
                  ) : r.status === "confermata" ? (
                    <span data-testid={`request-confirmed-badge-${r.id}`} className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-600">
                      ✓ Confermata
                    </span>
                  ) : null}
                  <button
                    data-testid={`request-delete-${r.id}`}
                    onClick={() => removeRequest(r)}
                    className="text-xs uppercase tracking-[0.2em] text-zinc-400 transition-colors hover:text-red-500"
                  >
                    Elimina
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "importa" && <AdminImport onImported={load} />}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent data-testid="painting-dialog" className="max-w-2xl border-black/10 bg-[#F9F8F6]">
          <DialogHeader>
            <DialogTitle className="font-serif text-2xl font-light">
              {editing ? `Modifica: ${editing.title}` : "Nuovo Quadro"}
            </DialogTitle>
          </DialogHeader>
          <PaintingForm
            key={editing ? editing.id : "new"}
            initial={editing ? { ...EMPTY_FORM, ...editing } : EMPTY_FORM}
            onSave={save}
            onCancel={() => setDialogOpen(false)}
            saving={saving}
          />
        </DialogContent>
      </Dialog>
    </main>
  );
}
