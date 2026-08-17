import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import api, { formatPrice } from "@/lib/api";
import { useCart } from "@/context/CartContext";
import { useLanguage } from "@/context/LanguageContext";
import { FadeIn, Kicker } from "@/components/Reveal";

export default function QuadroDetail() {
  const { id } = useParams();
  const [painting, setPainting] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const { add, setOpen } = useCart();
  const { t } = useLanguage();

  useEffect(() => {
    api
      .get(`/paintings/${id}`)
      .then((r) => setPainting(r.data))
      .catch(() => setNotFound(true));
  }, [id]);

  if (notFound) {
    return (
      <main data-testid="quadro-not-found" className="flex min-h-screen flex-col items-center justify-center bg-[#F9F8F6] px-6 text-center">
        <h1 className="font-serif text-4xl font-light text-[#0A0A0A]">{t("detail.notFound")}</h1>
        <Link to="/catalogo" data-testid="not-found-back" className="mt-8 border border-black px-8 py-3 text-xs uppercase tracking-[0.25em] transition-colors hover:bg-black hover:text-white">
          {t("detail.back")}
        </Link>
      </main>
    );
  }

  if (!painting) {
    return (
      <main className="min-h-screen bg-[#F9F8F6] px-6 pt-32 md:px-12 lg:px-24">
        <div className="grid animate-pulse gap-16 lg:grid-cols-2">
          <div className="aspect-[3/4] bg-neutral-200" />
          <div className="mt-8 space-y-6">
            <div className="h-4 w-1/4 bg-neutral-200" />
            <div className="h-10 w-3/4 bg-neutral-200" />
            <div className="h-6 w-1/3 bg-neutral-200" />
          </div>
        </div>
      </main>
    );
  }

  const specs = [
    { key: "tecnica", label: t("detail.technique"), value: painting.technique },
    { key: "dimensioni", label: t("detail.dimensions"), value: painting.dimensions },
    { key: "anno", label: t("detail.year"), value: painting.year },
    { key: "disponibilita", label: t("detail.availability"), value: painting.available ? t("detail.available") : t("detail.sold") },
  ].filter((s) => s.value);

  const onAdd = () => {
    add(painting);
    toast.success(`"${painting.title}" ${t("detail.addedToast")}`);
    setOpen(true);
  };

  return (
    <main data-testid="quadro-detail-page" className="min-h-screen bg-[#F9F8F6] px-6 pb-32 pt-28 md:px-12 lg:px-24">
      <Link
        to="/catalogo"
        data-testid="back-to-catalogo"
        className="group inline-flex items-center gap-2 text-xs uppercase tracking-[0.25em] text-zinc-500 transition-colors hover:text-black"
      >
        <ArrowLeft className="h-4 w-4 transition-transform duration-300 group-hover:-translate-x-1" />
        {t("detail.back")}
      </Link>

      <div className="mt-10 grid gap-16 lg:grid-cols-2 lg:gap-24">
        <FadeIn className="lg:sticky lg:top-28 lg:self-start">
          <div data-testid="quadro-frame" className="border border-black/10 bg-white p-4 shadow-[0_40px_80px_-30px_rgba(0,0,0,0.35)] md:p-6">
            <img src={painting.image_url} alt={painting.title} className="w-full object-cover" />
          </div>
        </FadeIn>

        <FadeIn delay={0.15}>
          <Kicker>{t(`cat.${painting.category}`)}</Kicker>
          <h1 className="mt-6 font-serif text-4xl font-light leading-tight tracking-tighter text-[#0A0A0A] sm:text-5xl">
            {painting.title}
          </h1>
          <p data-testid="quadro-artist" className="mt-4 text-lg text-zinc-500">
            {painting.artist}
          </p>
          <p data-testid="quadro-price" className="mt-8 font-serif text-3xl text-[#0A0A0A]">
            {formatPrice(painting.price)}
          </p>

          <dl className="mt-10 border-t border-black/10">
            {specs.map((s) => (
              <div key={s.key} className="flex justify-between gap-6 border-b border-black/10 py-4 text-sm">
                <dt className="uppercase tracking-[0.2em] text-zinc-500">{s.label}</dt>
                <dd data-testid={`spec-${s.key}`} className="text-right text-[#0A0A0A]">
                  {s.value}
                </dd>
              </div>
            ))}
          </dl>

          {painting.description && (
            <p data-testid="quadro-description" className="mt-8 text-sm leading-relaxed text-zinc-600 md:text-base">
              {painting.description}
            </p>
          )}

          {painting.available ? (
            <button
              data-testid="add-to-cart-button"
              onClick={onAdd}
              className="mt-12 w-full bg-[#0A0A0A] px-10 py-5 text-xs font-semibold uppercase tracking-[0.25em] text-white transition-colors hover:bg-[#CBA365] hover:text-black sm:w-auto"
            >
              {t("detail.add")}
            </button>
          ) : (
            <p data-testid="sold-message" className="mt-12 border border-[#CBA365] px-6 py-4 text-center text-xs uppercase tracking-[0.25em] text-[#CBA365]">
              {t("detail.soldMsg")}
            </p>
          )}
          <p className="mt-6 text-xs leading-relaxed text-zinc-500">
            {t("detail.note")}
          </p>
        </FadeIn>
      </div>
    </main>
  );
}
