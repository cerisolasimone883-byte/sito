import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import api from "@/lib/api";
import { FadeIn, Kicker, MaskedLine } from "@/components/Reveal";
import { Marquee } from "@/components/Marquee";
import { PaintingCard } from "@/components/PaintingCard";

const HERO_IMG = "https://images.pexels.com/photos/12794706/pexels-photo-12794706.jpeg";
const ARTIST_IMG = "https://images.pexels.com/photos/31251944/pexels-photo-31251944.jpeg";
const MONTI_IMG =
  "https://images.unsplash.com/photo-1781704285928-e324f160a4ad?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2Njl8MHwxfHNlYXJjaHwxfHxjbGFzc2ljJTIwZmluZSUyMGFydCUyMG9pbCUyMHBhaW50aW5nJTIwbGFuZHNjYXBlJTIwcG9ydHJhaXR8ZW58MHx8fHwxNzg2OTY3MDMwfDA&ixlib=rb-4.1.0&q=85";
const RITRATTI_IMG =
  "https://images.unsplash.com/photo-1786099875141-da2a84a63107?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2Njl8MHwxfHNlYXJjaHwyfHxjbGFzc2ljJTIwZmluZSUyMGFydCUyMG9pbCUyMHBhaW50aW5nJTIwbGFuZHNjYXBlJTIwcG9ydHJhaXR8ZW58MHx8fHwxNzg2OTY3MDMwfDA&ixlib=rb-4.1.0&q=85";
const ASTRATTI_IMG =
  "https://images.unsplash.com/photo-1541512416146-3cf58d6b27cc?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzB8MHwxfHNlYXJjaHw0fHxtb2Rlcm4lMjBhYnN0cmFjdCUyMGNvbnRlbXBvcmFyeSUyMHBhaW50aW5nJTIwYXJ0fGVufDB8fHx8MTc4Njk2NzAzMHww&ixlib=rb-4.1.0&q=85";

const CATEGORIES = [
  { name: "MARE", img: "https://picsum.photos/seed/cc-mare-1/1400/900", cls: "md:col-span-7 aspect-[4/3] md:aspect-[16/10]" },
  { name: "MONTI", img: MONTI_IMG, cls: "md:col-span-5 aspect-[4/3] md:aspect-auto" },
  { name: "CITTÀ", img: "https://picsum.photos/seed/cc-citta-1/900/1100", cls: "md:col-span-4 aspect-[3/4]" },
  { name: "RITRATTI", img: RITRATTI_IMG, cls: "md:col-span-4 aspect-[3/4]" },
  { name: "NATURA MORTA", img: "https://picsum.photos/seed/cc-natura-1/900/1100", cls: "md:col-span-4 aspect-[3/4]" },
  { name: "ASTRATTI", img: ASTRATTI_IMG, cls: "md:col-span-12 aspect-[4/3] md:aspect-[21/9]" },
];

const CHAPTERS = [
  {
    n: "01",
    title: "La Collezione",
    text: "Ogni opera entra in galleria dopo una selezione personale e rigorosa: dipinti di autori affermati, scelti per qualità pittorica e forza espressiva.",
  },
  {
    n: "02",
    title: "Autenticità Garantita",
    text: "Ogni quadro è accompagnato da certificazione e provenienza documentata. Acquistare da noi significa acquistare con assoluta serenità.",
  },
  {
    n: "03",
    title: "Consulenza Riservata",
    text: "Vi accompagniamo nella scelta con discrezione: dal primo incontro alla consegna, ogni dettaglio è curato come merita un capolavoro.",
  },
];

function Hero() {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["0%", "22%"]);
  const opacity = useTransform(scrollYProgress, [0, 0.85], [1, 0.15]);

  return (
    <section ref={ref} data-testid="hero-section" className="relative flex min-h-screen items-end overflow-hidden bg-[#050505]">
      <motion.div style={{ y }} className="absolute inset-0 scale-110">
        <img src={HERO_IMG} alt="Interno di galleria d'arte" className="h-full w-full object-cover opacity-45" />
      </motion.div>
      <div className="absolute inset-0 bg-black/35" />

      <motion.div style={{ opacity }} className="relative z-10 w-full px-6 pb-20 pt-44 md:px-12 lg:px-24 lg:pb-28">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8, delay: 0.1 }}>
          <Kicker>Galleria d'arte · Genova</Kicker>
        </motion.div>
        <h1 className="mt-10 font-serif text-4xl font-light leading-[1.06] tracking-tighter text-white sm:text-5xl lg:text-6xl">
          <MaskedLine delay={0.25}>L'arte non si osserva.</MaskedLine>
          <MaskedLine delay={0.45} className="italic text-[#CBA365]">
            Si vive.
          </MaskedLine>
        </h1>
        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.75 }}
          className="mt-8 max-w-md text-sm leading-relaxed text-zinc-300 md:text-base"
        >
          Dipinti originali di pittori affermati, selezionati con cura dalla nostra galleria. Opere che trasformano le
          pareti in orizzonti.
        </motion.p>
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.9 }}
          className="mt-12 flex flex-wrap items-center gap-5"
        >
          <Link
            to="/catalogo"
            data-testid="hero-cta-catalogo"
            className="group flex items-center gap-3 bg-[#CBA365] px-8 py-4 text-xs font-semibold uppercase tracking-[0.25em] text-black transition-colors hover:bg-white"
          >
            Esplora il Catalogo
            <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
          </Link>
          <a
            href="#collezioni"
            data-testid="hero-cta-categorie"
            className="border border-white/40 px-8 py-4 text-xs uppercase tracking-[0.25em] text-white transition-colors hover:bg-white hover:text-black"
          >
            Scopri le Collezioni
          </a>
        </motion.div>
      </motion.div>
    </section>
  );
}

function CategoryGrid() {
  return (
    <section id="collezioni" data-testid="categories-section" className="bg-[#050505] px-6 py-24 md:px-12 md:py-32 lg:px-24">
      <div className="flex flex-wrap items-end justify-between gap-8">
        <FadeIn>
          <Kicker>Le Collezioni</Kicker>
          <h2 className="mt-6 font-serif text-4xl font-light tracking-tighter text-white sm:text-5xl">
            Scegli il tuo mondo
          </h2>
        </FadeIn>
        <FadeIn delay={0.15}>
          <Link
            to="/catalogo"
            data-testid="categories-see-all"
            className="group flex items-center gap-2 text-xs uppercase tracking-[0.25em] text-zinc-400 transition-colors hover:text-white"
          >
            Tutto il catalogo
            <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </Link>
        </FadeIn>
      </div>

      <div className="mt-16 grid grid-cols-1 gap-6 md:grid-cols-12">
        {CATEGORIES.map((c, i) => (
          <FadeIn key={c.name} delay={i * 0.07} className={c.cls.split(" ").filter((s) => s.startsWith("md:col-span")).join(" ")}>
            <Link
              to={`/catalogo?categoria=${encodeURIComponent(c.name)}`}
              data-testid={`category-card-${c.name.toLowerCase().replace("à", "a").replace(" ", "-")}`}
              className={`group relative block overflow-hidden ${c.cls.replace(/md:col-span-\d+/g, "").trim()}`}
            >
              <img
                src={c.img}
                alt={`Collezione ${c.name}`}
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover opacity-75 transition-[transform,opacity] duration-700 ease-out group-hover:scale-105 group-hover:opacity-95"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
              <div className="absolute bottom-0 left-0 flex w-full items-end justify-between p-6 md:p-8">
                <span className="font-serif text-2xl font-light tracking-wide text-white md:text-3xl">{c.name}</span>
                <ArrowUpRight className="h-6 w-6 text-[#CBA365] opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100 -translate-x-2" />
              </div>
            </Link>
          </FadeIn>
        ))}
      </div>
    </section>
  );
}

function Manifesto() {
  return (
    <section data-testid="manifesto-section" className="border-t border-white/10 bg-[#050505] px-6 py-24 md:px-12 md:py-32 lg:px-24">
      <div className="grid gap-16 lg:grid-cols-2 lg:gap-24">
        <FadeIn className="relative">
          <div className="absolute -left-4 -top-4 h-full w-full border border-[#CBA365]/40" aria-hidden="true" />
          <img src={ARTIST_IMG} alt="Artista al lavoro" loading="lazy" className="relative aspect-[4/5] w-full object-cover" />
        </FadeIn>
        <div>
          <FadeIn>
            <Kicker>Il Manifesto</Kicker>
            <h2 className="mt-6 font-serif text-4xl font-light leading-tight tracking-tighter text-white sm:text-5xl">
              Tre promesse,
              <br />
              una sola galleria.
            </h2>
          </FadeIn>
          <div className="mt-12">
            {CHAPTERS.map((c, i) => (
              <FadeIn key={c.n} delay={0.1 + i * 0.1}>
                <div data-testid={`manifesto-chapter-${c.n}`} className="border-b border-white/10 py-8 first:border-t">
                  <div className="flex items-baseline gap-6">
                    <span className="font-serif text-lg italic text-[#CBA365]">{c.n}</span>
                    <div>
                      <h3 className="font-serif text-2xl font-light text-white">{c.title}</h3>
                      <p className="mt-3 max-w-lg text-sm leading-relaxed text-zinc-400">{c.text}</p>
                    </div>
                  </div>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function Featured() {
  const [paintings, setPaintings] = useState([]);
  useEffect(() => {
    api.get("/paintings", { params: { featured: true } }).then((r) => setPaintings(r.data.slice(0, 3))).catch(() => {});
  }, []);
  if (paintings.length === 0) return null;

  return (
    <section data-testid="featured-section" className="bg-[#F9F8F6] px-6 py-24 md:px-12 md:py-32 lg:px-24">
      <div className="flex flex-wrap items-end justify-between gap-8">
        <FadeIn>
          <Kicker>Selezione del Mese</Kicker>
          <h2 className="mt-6 font-serif text-4xl font-light tracking-tighter text-[#0A0A0A] sm:text-5xl">
            Opere in evidenza
          </h2>
        </FadeIn>
        <FadeIn delay={0.15}>
          <Link
            to="/catalogo"
            data-testid="featured-see-all"
            className="group flex items-center gap-2 text-xs uppercase tracking-[0.25em] text-zinc-500 transition-colors hover:text-black"
          >
            Vedi tutte
            <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </Link>
        </FadeIn>
      </div>
      <div className="mt-16 grid grid-cols-1 gap-x-12 gap-y-16 md:grid-cols-3">
        {paintings.map((p, i) => (
          <FadeIn key={p.id} delay={i * 0.1}>
            <PaintingCard painting={p} />
          </FadeIn>
        ))}
      </div>
    </section>
  );
}

function FinalCta() {
  return (
    <section data-testid="final-cta-section" className="bg-[#050505] px-6 py-24 text-center md:py-36">
      <FadeIn>
        <h2 className="mx-auto max-w-3xl font-serif text-4xl font-light leading-tight tracking-tighter text-white sm:text-5xl">
          Porta un capolavoro
          <br />
          <span className="italic text-[#CBA365]">nella tua vita.</span>
        </h2>
        <p className="mx-auto mt-8 max-w-md text-sm leading-relaxed text-zinc-400">
          Scrivici o chiamaci: saremo lieti di presentarti le opere di persona, nel rispetto dei tuoi tempi e dei tuoi
          spazi.
        </p>
        <Link
          to="/contatti"
          data-testid="final-cta-button"
          className="mt-12 inline-block border border-[#CBA365] px-10 py-4 text-xs uppercase tracking-[0.25em] text-[#CBA365] transition-colors hover:bg-[#CBA365] hover:text-black"
        >
          Contattaci
        </Link>
      </FadeIn>
    </section>
  );
}

export default function Home() {
  return (
    <main data-testid="home-page">
      <Hero />
      <Marquee />
      <CategoryGrid />
      <Manifesto />
      <Featured />
      <FinalCta />
    </main>
  );
}
