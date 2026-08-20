import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Copy, Download, FileSpreadsheet, ImagePlus } from "lucide-react";
import api, { apiErrorMessage } from "@/lib/api";

const BACKEND = process.env.REACT_APP_BACKEND_URL;

const EXAMPLE_CSV = `Titolo,Artista,Stile,Descrizione,Anno,Prezzo,Tecnica,Dimensioni,Immagine
Alba sul Mare,Ettore Maggi,Mare,"Olio su tela, luce del mattino",1987,4800,Olio su tela,80 × 100 cm,alba.jpg
Cime Innevate,Bruno Valsesia,Monti,"Paesaggio alpino invernale",1983,4100,Olio su tela,70 × 90 cm,cime.jpg
`;

export function AdminImport({ onImported }) {
  const [library, setLibrary] = useState([]);
  const [csvFile, setCsvFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [report, setReport] = useState(null);
  const imgInputRef = useRef(null);
  const csvInputRef = useRef(null);

  const loadLibrary = useCallback(() => {
    api.get("/images").then((r) => setLibrary(r.data)).catch(() => {});
  }, []);

  useEffect(loadLibrary, [loadLibrary]);

  const uploadImages = async (fileList) => {
    if (!fileList.length) return;
    const fd = new FormData();
    [...fileList].forEach((f) => fd.append("files", f));
    setUploading(true);
    try {
      const { data } = await api.post("/images/upload", fd);
      if (data.uploaded.length) toast.success(`${data.uploaded.length} immagini caricate`);
      data.errors.forEach((e) => toast.error(`${e.filename}: ${e.message}`));
      loadLibrary();
    } catch (err) {
      toast.error(apiErrorMessage(err, "Caricamento immagini fallito"));
    } finally {
      setUploading(false);
      if (imgInputRef.current) imgInputRef.current.value = "";
    }
  };

  const copyLink = async (item) => {
    const url = `${BACKEND}/api/files/${item.path || item.storage_path}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success(`Link copiato: ${item.original_filename}`);
      return;
    } catch {}
    try {
      const ta = document.createElement("textarea");
      ta.value = url;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      toast.success(`Link copiato: ${item.original_filename}`);
    } catch {
      toast.info(url, { duration: 8000 });
    }
  };

  const runImport = async () => {
    if (!csvFile) return;
    const map = {};
    library.forEach((i) => {
      map[i.original_filename] = `${BACKEND}/api/files/${i.path || i.storage_path}`;
    });
    const fd = new FormData();
    fd.append("file", csvFile);
    fd.append("image_map", JSON.stringify(map));
    setImporting(true);
    setReport(null);
    try {
      const { data } = await api.post("/paintings/import", fd);
      setReport(data);
      if (data.imported > 0) {
        toast.success(`${data.imported} ${data.imported === 1 ? "opera importata" : "opere importate"} con successo`);
        onImported();
      } else if (data.errors.length === 0) {
        toast.info("Nessuna opera trovata nel file");
      } else {
        toast.error("Nessuna opera importata: controlla gli errori");
      }
      if (csvInputRef.current) csvInputRef.current.value = "";
      setCsvFile(null);
    } catch (err) {
      toast.error(apiErrorMessage(err, "Importazione fallita"));
    } finally {
      setImporting(false);
    }
  };

  const downloadExample = () => {
    const blob = new Blob(["\ufeff" + EXAMPLE_CSV], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "esempio-importazione.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const boxCls = "border border-black/10 bg-white p-8";

  return (
    <div data-testid="admin-import-section" className="mt-8 grid gap-6 lg:grid-cols-2">
      <div className={boxCls}>
        <div className="flex items-center gap-3">
          <ImagePlus className="h-5 w-5 text-[#CBA365]" strokeWidth={1.5} />
          <p className="font-serif text-xl text-[#0A0A0A]">1 · Libreria Immagini</p>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-zinc-500">
          Carica le foto dei quadri (anche tutte insieme). Ogni immagine ottiene un link permanente: copialo con il
          pulsante e incollalo nella colonna <span className="font-medium text-zinc-700">Immagine</span> del CSV, oppure
          usa semplicemente il nome del file.
        </p>
        <input
          ref={imgInputRef}
          data-testid="import-images-input"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          onChange={(e) => uploadImages(e.target.files)}
          className="mt-6 block w-full text-sm text-zinc-600 file:mr-4 file:border-0 file:bg-[#0A0A0A] file:px-6 file:py-3 file:text-xs file:uppercase file:tracking-[0.2em] file:text-white hover:file:bg-[#CBA365] hover:file:text-black"
        />
        {uploading && <p className="mt-4 text-sm text-zinc-500">Caricamento in corso…</p>}

        <div data-testid="image-library" className="mt-6">
          <p className="text-xs uppercase tracking-[0.25em] text-zinc-500">
            Immagini caricate ({library.length})
          </p>
          {library.length === 0 ? (
            <p className="mt-3 text-sm text-zinc-400">Nessuna immagine ancora caricata.</p>
          ) : (
            <ul data-testid="import-images-list" className="mt-3 grid max-h-72 grid-cols-2 gap-3 overflow-y-auto pr-1">
              {library.map((i) => (
                <li key={i.path || i.storage_path} className="border border-black/10">
                  <img
                    src={`${BACKEND}/api/files/${i.path || i.storage_path}`}
                    alt={i.original_filename}
                    className="h-20 w-full object-cover"
                  />
                  <div className="flex items-center justify-between gap-2 px-2 py-2">
                    <span className="truncate text-xs text-zinc-600">{i.original_filename}</span>
                    <button
                      data-testid={`copy-link-${i.original_filename}`}
                      onClick={() => copyLink(i)}
                      aria-label={`Copia link di ${i.original_filename}`}
                      className="flex shrink-0 items-center gap-1 text-[10px] uppercase tracking-[0.15em] text-[#8a6a33] transition-colors hover:text-black"
                    >
                      <Copy className="h-3.5 w-3.5" /> Link
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className={boxCls}>
        <div className="flex items-center gap-3">
          <FileSpreadsheet className="h-5 w-5 text-[#CBA365]" strokeWidth={1.5} />
          <p className="font-serif text-xl text-[#0A0A0A]">2 · Importa il CSV</p>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-zinc-500">
          Da Google Sheets: <span className="font-medium text-zinc-700">File → Scarica → CSV</span>. Colonne:{" "}
          <span className="font-medium text-zinc-700">Titolo, Artista, Stile, Prezzo</span> (obbligatorie) più
          Descrizione, Anno, Tecnica, Dimensioni, Immagine. Lo Stile deve essere: Mare, Monti, Città, Ritratti, Natura
          Morta, Astratti. In Immagine puoi mettere il nome del file caricato sopra oppure il suo link.
        </p>
        <button
          data-testid="import-example-download"
          onClick={downloadExample}
          className="mt-4 flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-[#8a6a33] transition-colors hover:text-black"
        >
          <Download className="h-4 w-4" /> Scarica CSV di esempio
        </button>
        <input
          ref={csvInputRef}
          data-testid="import-csv-input"
          type="file"
          accept=".csv,text/csv"
          onChange={(e) => setCsvFile(e.target.files?.[0] || null)}
          className="mt-6 block w-full text-sm text-zinc-600 file:mr-4 file:border-0 file:bg-[#0A0A0A] file:px-6 file:py-3 file:text-xs file:uppercase file:tracking-[0.2em] file:text-white hover:file:bg-[#CBA365] hover:file:text-black"
        />
        <button
          data-testid="import-run-button"
          onClick={runImport}
          disabled={!csvFile || importing}
          className="mt-6 w-full bg-[#0A0A0A] px-8 py-4 text-xs font-semibold uppercase tracking-[0.25em] text-white transition-colors hover:bg-[#CBA365] hover:text-black disabled:opacity-40"
        >
          {importing ? "Importazione in corso…" : csvFile ? `Importa "${csvFile.name}"` : "Seleziona un file CSV"}
        </button>

        {report && (
          <div data-testid="import-report" className="mt-6">
            {report.imported > 0 && (
              <p data-testid="import-success-message" className="border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                ✓ {report.imported} {report.imported === 1 ? "opera importata" : "opere importate"} con successo. Le trovi
                nel catalogo, già nella categoria giusta.
              </p>
            )}
            {report.errors.length > 0 && (
              <div data-testid="import-error-list" className="mt-4 border border-red-200 bg-red-50 px-4 py-3">
                <p className="text-xs uppercase tracking-[0.2em] text-red-600">
                  {report.errors.length} {report.errors.length === 1 ? "riga non importata" : "righe non importate"}
                </p>
                <ul className="mt-2 text-sm text-red-700">
                  {report.errors.map((e) => (
                    <li key={e.row} className="py-1">
                      Riga {e.row}: {e.message}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
