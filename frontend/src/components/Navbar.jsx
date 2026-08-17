import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, ShoppingBag, X } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useLanguage } from "@/context/LanguageContext";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";

const LINKS = [
  { to: "/", key: "home" },
  { to: "/catalogo", key: "catalogo" },
  { to: "/contatti", key: "contatti" },
];

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const { items, setOpen } = useCart();
  const { t } = useLanguage();
  const { pathname } = useLocation();
  const onDark = pathname === "/" || pathname.startsWith("/quadro") || pathname.startsWith("/admin/login");

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => setMenuOpen(false), [pathname]);

  const tone = onDark ? "text-white" : "text-[#0A0A0A]";
  const surface = scrolled
    ? onDark
      ? "bg-black/60 backdrop-blur-xl border-b border-white/10"
      : "bg-white/70 backdrop-blur-xl border-b border-black/5"
    : "";

  return (
    <>
      <header
        data-testid="main-navbar"
        className={`fixed inset-x-0 top-0 z-50 transition-[background-color,border-color] duration-500 ${tone} ${surface}`}
      >
        <div className="flex items-center justify-between px-6 py-5 md:px-12">
          <Link to="/" data-testid="nav-logo" className="leading-none">
            <span className="font-serif text-xl tracking-tight md:text-2xl">Canepa Cerisola</span>
            <span className="ml-2 text-[10px] uppercase tracking-[0.35em] text-[#CBA365]">artgallery</span>
          </Link>

          <nav className="hidden items-center gap-10 md:flex">
            {LINKS.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                data-testid={`nav-link-${l.key}`}
                className={`text-xs uppercase tracking-[0.25em] transition-opacity hover:opacity-100 ${
                  pathname === l.to ? "opacity-100" : "opacity-60"
                }`}
              >
                {t(`nav.${l.key}`)}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-5">
            <LanguageSwitcher />
            <Link
              to="/admin/login"
              data-testid="nav-admin-link"
              className="hidden text-[10px] uppercase tracking-[0.25em] opacity-50 transition-opacity hover:opacity-100 md:block"
            >
              {t("nav.admin")}
            </Link>
            <button
              data-testid="nav-cart-button"
              onClick={() => setOpen(true)}
              className="relative flex items-center gap-2 transition-opacity hover:opacity-70"
              aria-label="Apri la selezione"
            >
              <ShoppingBag className="h-5 w-5" strokeWidth={1.5} />
              {items.length > 0 && (
                <span
                  data-testid="nav-cart-count"
                  className="absolute -right-2 -top-2 flex h-4 w-4 items-center justify-center rounded-full bg-[#CBA365] text-[10px] font-semibold text-black"
                >
                  {items.length}
                </span>
              )}
            </button>
            <button
              data-testid="nav-menu-button"
              onClick={() => setMenuOpen(true)}
              className="md:hidden"
              aria-label="Apri il menu"
            >
              <Menu className="h-6 w-6" strokeWidth={1.5} />
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            data-testid="mobile-menu"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-0 z-[60] flex flex-col bg-[#050505] px-6 py-5 text-white"
          >
            <div className="flex items-center justify-between">
              <span className="font-serif text-xl">Canepa Cerisola</span>
              <button data-testid="mobile-menu-close" onClick={() => setMenuOpen(false)} aria-label="Chiudi il menu">
                <X className="h-6 w-6" strokeWidth={1.5} />
              </button>
            </div>
            <nav className="mt-16 flex flex-col gap-8">
              {LINKS.map((l, i) => (
                <motion.div
                  key={l.to}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 + i * 0.08 }}
                >
                  <Link to={l.to} data-testid={`mobile-nav-link-${l.key}`} className="font-serif text-4xl font-light">
                    {t(`nav.${l.key}`)}
                  </Link>
                </motion.div>
              ))}
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}>
                <Link to="/admin/login" data-testid="mobile-nav-link-admin" className="text-xs uppercase tracking-[0.3em] text-zinc-500">
                  {t("nav.admin")}
                </Link>
              </motion.div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
