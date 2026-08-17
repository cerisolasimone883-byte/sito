import { Link } from "react-router-dom";
import { formatPrice } from "@/lib/api";
import { useLanguage } from "@/context/LanguageContext";

export function PaintingCard({ painting, dark = false }) {
  const { t } = useLanguage();
  return (
    <Link data-testid={`painting-card-${painting.id}`} to={`/quadro/${painting.id}`} className="group block">
      <div className="overflow-hidden bg-neutral-200">
        <img
          src={painting.image_url}
          alt={painting.title}
          loading="lazy"
          className="aspect-[3/4] w-full object-cover transition-[transform,filter] duration-700 ease-out group-hover:scale-105 group-hover:brightness-110"
        />
      </div>
      <div className="mt-6">
        <p className="text-xs uppercase tracking-[0.3em] text-[#CBA365]">{painting.category}</p>
        <h3 className={`mt-2 font-serif text-2xl leading-tight ${dark ? "text-white" : "text-[#0A0A0A]"}`}>
          {painting.title}
        </h3>
        <p className={`mt-1 text-sm ${dark ? "text-zinc-400" : "text-zinc-500"}`}>{painting.artist}</p>
        <div className="mt-3 flex items-center gap-3">
          <p className={`text-sm font-medium tracking-wide ${dark ? "text-white" : "text-[#0A0A0A]"}`}>
            {formatPrice(painting.price)}
          </p>
          {!painting.available && (
            <span data-testid={`sold-badge-${painting.id}`} className="border border-[#CBA365] px-2 py-0.5 text-[10px] uppercase tracking-[0.2em] text-[#CBA365]">
              {t("card.sold")}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
