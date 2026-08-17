import { Link } from "react-router-dom";
import { useLanguage } from "@/context/LanguageContext";

export function Footer() {
  const { t } = useLanguage();
  return (
    <footer data-testid="site-footer" className="border-t border-white/10 bg-[#050505] text-white">
      <div className="grid gap-16 px-6 py-20 md:grid-cols-3 md:px-12 lg:px-24 lg:py-28">
        <div>
          <p className="font-serif text-2xl tracking-tight">Canepa Cerisola</p>
          <p className="mt-1 text-[10px] uppercase tracking-[0.35em] text-[#CBA365]">artgallery</p>
          <p className="mt-6 max-w-xs text-sm leading-relaxed text-zinc-400">{t("footer.tagline")}</p>
        </div>
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-zinc-500">{t("footer.explore")}</p>
          <div className="mt-6 flex flex-col gap-4 text-sm">
            <Link data-testid="footer-link-catalogo" to="/catalogo" className="text-zinc-300 transition-colors hover:text-white">
              {t("nav.catalogo")}
            </Link>
            <Link data-testid="footer-link-categorie" to="/catalogo" className="text-zinc-300 transition-colors hover:text-white">
              {t("footer.collections")}
            </Link>
            <Link data-testid="footer-link-contatti" to="/contatti" className="text-zinc-300 transition-colors hover:text-white">
              {t("nav.contatti")}
            </Link>
          </div>
        </div>
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-zinc-500">{t("footer.contactsLabel")}</p>
          <div className="mt-6 flex flex-col gap-4 text-sm text-zinc-300">
            <a data-testid="footer-phone" href="tel:+390102468100" className="transition-colors hover:text-white">
              +39 010 246 8100
            </a>
            <a data-testid="footer-email" href="mailto:info@canepacerisola.it" className="transition-colors hover:text-white">
              info@canepacerisola.it
            </a>
            <p className="text-zinc-500">{t("footer.online")}</p>
          </div>
        </div>
      </div>
      <div className="border-t border-white/10 px-6 py-6 text-center text-xs tracking-widest text-zinc-600 md:px-12">
        {t("footer.rights")}
      </div>
    </footer>
  );
}
