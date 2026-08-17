import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { X } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useCart } from "@/context/CartContext";
import api, { apiErrorMessage, formatPrice } from "@/lib/api";

const inputCls =
  "w-full border border-white/15 bg-transparent px-4 py-3 text-sm text-white placeholder:text-zinc-500 outline-none transition-colors focus:border-[#CBA365]";

export function CartDrawer() {
  const { items, remove, clear, total, open, setOpen } = useCart();
  const [form, setForm] = useState({ name: "", email: "", phone: "", message: "" });
  const [sending, setSending] = useState(false);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setSending(true);
    try {
      await api.post("/requests", {
        type: "acquisto",
        ...form,
        items: items.map((i) => ({ painting_id: i.id, title: i.title, artist: i.artist, price: i.price })),
      });
      toast.success("Richiesta inviata. La galleria ti ricontatterà a breve.");
      clear();
      setForm({ name: "", email: "", phone: "", message: "" });
      setOpen(false);
    } catch (err) {
      toast.error(apiErrorMessage(err, "Invio non riuscito. Riprova."));
    } finally {
      setSending(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent
        data-testid="cart-drawer"
        side="right"
        className="w-full overflow-y-auto border-l border-white/10 bg-[#0A0A0A] p-0 text-white sm:max-w-md"
      >
        <SheetHeader className="border-b border-white/10 px-6 py-6 text-left">
          <SheetTitle className="font-serif text-2xl font-light text-white">La tua Selezione</SheetTitle>
        </SheetHeader>

        {items.length === 0 ? (
          <div data-testid="cart-empty-state" className="px-6 py-16 text-center">
            <p className="text-sm text-zinc-400">La selezione è vuota.</p>
            <Link
              to="/catalogo"
              data-testid="cart-go-catalogo"
              onClick={() => setOpen(false)}
              className="mt-6 inline-block border border-white/30 px-8 py-3 text-xs uppercase tracking-[0.25em] transition-colors hover:bg-white hover:text-black"
            >
              Vai al Catalogo
            </Link>
          </div>
        ) : (
          <div className="px-6 py-6">
            <ul className="flex flex-col gap-6">
              {items.map((i) => (
                <li key={i.id} data-testid={`cart-item-${i.id}`} className="flex gap-4">
                  <img src={i.image_url} alt={i.title} className="h-20 w-16 object-cover" />
                  <div className="flex-1">
                    <p className="font-serif text-lg leading-tight">{i.title}</p>
                    <p className="mt-1 text-xs text-zinc-400">{i.artist}</p>
                    <p className="mt-2 text-sm text-[#CBA365]">{formatPrice(i.price)}</p>
                  </div>
                  <button
                    data-testid={`cart-remove-${i.id}`}
                    onClick={() => remove(i.id)}
                    aria-label={`Rimuovi ${i.title}`}
                    className="self-start text-zinc-500 transition-colors hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>

            <div className="mt-8 flex items-center justify-between border-t border-white/10 pt-6">
              <span className="text-xs uppercase tracking-[0.25em] text-zinc-400">Totale</span>
              <span data-testid="cart-total" className="font-serif text-2xl">
                {formatPrice(total)}
              </span>
            </div>

            <form data-testid="purchase-request-form" onSubmit={submit} className="mt-8 flex flex-col gap-4">
              <p className="text-xs leading-relaxed text-zinc-500">
                Nessun pagamento online: invia la richiesta e la galleria ti ricontatterà per confermare disponibilità e
                condizioni.
              </p>
              <input data-testid="request-name-input" required placeholder="Nome e cognome" value={form.name} onChange={set("name")} className={inputCls} />
              <input data-testid="request-email-input" required type="email" placeholder="Email" value={form.email} onChange={set("email")} className={inputCls} />
              <input data-testid="request-phone-input" placeholder="Telefono" value={form.phone} onChange={set("phone")} className={inputCls} />
              <textarea data-testid="request-message-input" rows={3} placeholder="Messaggio (facoltativo)" value={form.message} onChange={set("message")} className={inputCls} />
              <button
                data-testid="request-submit-button"
                disabled={sending}
                className="mt-2 bg-[#CBA365] px-8 py-4 text-xs font-semibold uppercase tracking-[0.25em] text-black transition-colors hover:bg-white disabled:opacity-50"
              >
                {sending ? "Invio in corso…" : "Invia Richiesta d'Acquisto"}
              </button>
            </form>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
