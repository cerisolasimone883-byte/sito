const ITEMS = ["ESCLUSIVITÀ", "RAFFINATEZZA", "ARTE CONTEMPORANEA", "CANEPA CERISOLA ARTGALLERY", "COLLEZIONI SELEZIONATE"];

export function Marquee() {
  const row = [...ITEMS, ...ITEMS, ...ITEMS];
  return (
    <div data-testid="editorial-marquee" className="overflow-hidden border-y border-white/10 bg-[#050505] py-6">
      <div className="animate-marquee flex w-max whitespace-nowrap">
        {[0, 1].map((half) => (
          <div key={half} className="flex items-center" aria-hidden={half === 1}>
            {row.map((t, i) => (
              <span key={i} className="flex items-center">
                <span className="font-serif text-lg font-light uppercase tracking-[0.25em] text-white/60 md:text-xl">{t}</span>
                <span className="mx-10 inline-block h-1.5 w-1.5 rotate-45 bg-[#CBA365]" />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
