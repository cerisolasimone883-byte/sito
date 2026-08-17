import { useState } from "react";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { toast } from "sonner";
import api, { apiErrorMessage } from "@/lib/api";
import { FadeIn, Kicker } from "@/components/Reveal";

const INFO = [
  { icon: Phone, label: "Telefono", value: "+39 010 246 8100", href: "tel:+390102468100", testid: "contact-phone" },
  { icon: Mail, label: "Email", value: "info@canepacerisola.it", href: "mailto:info@canepacerisola.it", testid: "contact-email" },
  { icon: MapPin, label: "Studio", value: "Genova · su appuntamento", testid: "contact-address" },
  { icon: Clock, label: "Orari", value: "Lun – Sab · 10:00 – 19:00", testid: "contact-hours" },
];

const inputCls =
  "w-full border border-black/15 bg-white px-4 py-3 text-sm text-[#0A0A0A] placeholder:text-zinc-400 outline-none transition-colors focus:border-[#CBA365]";

export default function Contatti() {
  const [form, setForm] = useState({ name: "", email: "", phone: "", message: "" });
  const [sending, setSending] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setSending(true);
    try {
      await api.post("/requests", { type: "contatto", ...form, items: [] });
      toast.success("Messaggio inviato. Ti risponderemo al più presto.");
      setForm({ name: "", email: "", phone: "", message: "" });
    } catch (err) {
      toast.error(apiErrorMessage(err, "Invio non riuscito. Riprova."));
    } finally {
      setSending(false);
    }
  };

  return (
    <main data-testid="contatti-page" className="min-h-screen bg-[#F9F8F6] px-6 pb-32 pt-32 md:px-12 lg:px-24">
      <FadeIn>
        <Kicker>Contatti</Kicker>
        <h1 className="mt-6 max-w-2xl font-serif text-4xl font-light leading-tight tracking-tighter text-[#0A0A0A] sm:text-5xl lg:text-6xl">
          Parliamone di persona.
        </h1>
        <p className="mt-8 max-w-md text-sm leading-relaxed text-zinc-600 md:text-base">
          Per una visita in galleria, una valutazione o semplicemente un consiglio: siamo a vostra disposizione.
        </p>
      </FadeIn>

      <div className="mt-20 grid gap-20 lg:grid-cols-2">
        <div className="flex flex-col gap-10">
          {INFO.map((item, i) => (
            <FadeIn key={item.label} delay={i * 0.08}>
              <div className="flex items-start gap-5 border-b border-black/10 pb-8">
                <item.icon className="mt-1 h-5 w-5 text-[#CBA365]" strokeWidth={1.5} />
                <div>
                  <p className="text-xs uppercase tracking-[0.3em] text-zinc-500">{item.label}</p>
                  {item.href ? (
                    <a data-testid={item.testid} href={item.href} className="mt-2 block font-serif text-2xl font-light text-[#0A0A0A] transition-colors hover:text-[#CBA365]">
                      {item.value}
                    </a>
                  ) : (
                    <p data-testid={item.testid} className="mt-2 font-serif text-2xl font-light text-[#0A0A0A]">
                      {item.value}
                    </p>
                  )}
                </div>
              </div>
            </FadeIn>
          ))}
        </div>

        <FadeIn delay={0.15}>
          <form data-testid="contact-form" onSubmit={submit} className="flex flex-col gap-5 border border-black/10 bg-white p-8 md:p-10">
            <p className="font-serif text-2xl font-light text-[#0A0A0A]">Scrivici</p>
            <input data-testid="contact-name-input" required placeholder="Nome e cognome" value={form.name} onChange={set("name")} className={inputCls} />
            <input data-testid="contact-email-input" required type="email" placeholder="Email" value={form.email} onChange={set("email")} className={inputCls} />
            <input data-testid="contact-phone-input" placeholder="Telefono" value={form.phone} onChange={set("phone")} className={inputCls} />
            <textarea data-testid="contact-message-input" required rows={5} placeholder="Il tuo messaggio" value={form.message} onChange={set("message")} className={inputCls} />
            <button
              data-testid="contact-submit-button"
              disabled={sending}
              className="mt-2 bg-[#0A0A0A] px-8 py-4 text-xs font-semibold uppercase tracking-[0.25em] text-white transition-colors hover:bg-[#CBA365] hover:text-black disabled:opacity-50"
            >
              {sending ? "Invio in corso…" : "Invia Messaggio"}
            </button>
          </form>
        </FadeIn>
      </div>
    </main>
  );
}
