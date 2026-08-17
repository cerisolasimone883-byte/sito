import { createContext, useContext, useEffect, useState } from "react";
import { LANGUAGES, translations } from "@/i18n/translations";

const LanguageContext = createContext(null);

const lookup = (obj, key) => key.split(".").reduce((o, k) => (o == null ? o : o[k]), obj);

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => localStorage.getItem("cc_lang") || "it");

  useEffect(() => {
    localStorage.setItem("cc_lang", lang);
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);

  const t = (key) => lookup(translations[lang], key) ?? lookup(translations.it, key) ?? key;

  return <LanguageContext.Provider value={{ lang, setLang, t, languages: LANGUAGES }}>{children}</LanguageContext.Provider>;
}

export const useLanguage = () => useContext(LanguageContext);
