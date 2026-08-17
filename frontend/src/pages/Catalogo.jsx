import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import api from "@/lib/api";
import { FadeIn, Kicker } from "@/components/Reveal";
import { PaintingCard } from "@/components/PaintingCard";
import { useLanguage } from "@/context/LanguageContext";

export default function Catalogo() {
  const [params, setParams] = useSearchParams();
  const categoria = params.get("categoria") || "";
  const [paintings, setPaintings] = useState(null);
  const [categories, setCategories] = useState([]);
  const { t } = useLanguage();

  useEffect(() => {
    api.get("/categories").then((r) => setCategories(r.data)).catch(() => {});
  }, []);

  useEffect(() => {
    setPaintings(null);
    api
      .get("/paintings", { params: categoria ? { category: categoria } : {} })
      .then((r) => setPaintings(r.data))
      .catch(() => setPaintings([]));
  }, [categoria]);

  const select = (name) => {
    setParams(name ? { categoria: name } : {});
  };

  return (
    <main data-testid="catalogo-page" className="min-h-screen bg-[#F9F8F6] px-6 pb-32 pt-32 md:px-12 lg:px-24">
      <FadeIn>
        <Kicker>{t("catalogo.kicker")}</Kicker>
        <div className="mt-6 flex flex-wrap items-end justify-between gap-6">
          <h1 className="font-serif text-4xl font-light tracking-tighter text-[#0A0A0A] sm:text-5xl lg:text-6xl">
            {categoria ? t(`cat.${categoria}`) : t("catalogo.all")}
          </h1>
          {paintings && (
            <p data-testid="catalogo-count" className="text-xs uppercase tracking-[0.25em] text-zinc-500">
              {paintings.length} {paintings.length === 1 ? t("catalogo.work") : t("catalogo.works")}
            </p>
          )}
        </div>
      </FadeIn>

      <FadeIn delay={0.1}>
        <div data-testid="category-filters" className="mt-12 flex flex-wrap gap-3">
          <button
            data-testid="filter-tutte"
            onClick={() => select("")}
            className={`rounded-full border px-5 py-2 text-xs uppercase tracking-[0.2em] transition-colors ${
              !categoria ? "border-black bg-black text-white" : "border-black/20 text-zinc-600 hover:border-black hover:text-black"
            }`}
          >
            {t("catalogo.filterAll")}
          </button>
          {categories.map((c) => (
            <button
              key={c.name}
              data-testid={`filter-${c.name.toLowerCase().replace("à", "a").replace(" ", "-")}`}
              onClick={() => select(c.name)}
              className={`rounded-full border px-5 py-2 text-xs uppercase tracking-[0.2em] transition-colors ${
                categoria === c.name
                  ? "border-black bg-black text-white"
                  : "border-black/20 text-zinc-600 hover:border-black hover:text-black"
              }`}
            >
              {t(`cat.${c.name}`)}
            </button>
          ))}
        </div>
      </FadeIn>

      <div className="mt-16 grid grid-cols-1 gap-x-12 gap-y-16 md:grid-cols-2 lg:grid-cols-3">
        {paintings === null ? (
          Array.from({ length: 6 }).map((_, i) => (
            <div key={i} data-testid="catalogo-skeleton" className="animate-pulse">
              <div className="aspect-[3/4] bg-neutral-200" />
              <div className="mt-6 h-4 w-1/3 bg-neutral-200" />
              <div className="mt-3 h-6 w-2/3 bg-neutral-200" />
            </div>
          ))
        ) : paintings.length === 0 ? (
          <p data-testid="catalogo-empty" className="col-span-full text-sm text-zinc-500">
            {t("catalogo.empty")}
          </p>
        ) : (
          paintings.map((p, i) => (
            <FadeIn key={p.id} delay={(i % 3) * 0.08}>
              <PaintingCard painting={p} />
            </FadeIn>
          ))
        )}
      </div>
    </main>
  );
}
