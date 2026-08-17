import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Globe } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

export function LanguageSwitcher() {
  const { lang, setLang, languages } = useLanguage();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const onClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        data-testid="language-switcher-button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Cambia lingua"
        className="flex items-center gap-2 transition-opacity hover:opacity-70"
      >
        <Globe className="h-5 w-5" strokeWidth={1.5} />
        <span data-testid="language-current" className="hidden text-[10px] uppercase tracking-[0.2em] md:block">
          {lang}
        </span>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            data-testid="language-menu"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            dir="ltr"
            className="absolute right-0 top-full z-[70] mt-3 w-44 border border-white/10 bg-[#0A0A0A] text-white shadow-2xl"
          >
            {languages.map((l) => (
              <button
                key={l.code}
                data-testid={`language-option-${l.code}`}
                onClick={() => {
                  setLang(l.code);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between px-4 py-3 text-left text-xs tracking-[0.15em] transition-colors hover:bg-white/5 ${
                  lang === l.code ? "text-[#CBA365]" : "text-zinc-300"
                }`}
              >
                {l.label}
                {lang === l.code && <Check className="h-3.5 w-3.5" />}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
