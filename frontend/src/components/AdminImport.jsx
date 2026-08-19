import { useRef, useState } from "react";
import { toast } from "sonner";
import { Download, FileSpreadsheet, ImagePlus, X } from "lucide-react";
import api, { apiErrorMessage } from "@/lib/api";

const EXAMPLE_CSV = `Titolo,Artista,Stile,Descrizione,Anno,Prezzo,Immagine
Alba sul Mare,Ettore Maggi,Mare,"Olio su tela, luce del mattino",1987,4800,alba.jpg
Cime Innevate,Bruno Valsesia,Monti,"Paesaggio alpino",1983,4100,cime.jpg
La Dama,Livia Sartori,Ritratti,"Ritratto classico",1998,5400,dama.jpg
`;

export function AdminImport({ onImported }) {
  const [images, setImages] = useState([]);
  const [imgErrors, setImgErrors] = useState([]);
  const [csvFile, setCsvFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [report, setReport] = useState(null);
  const imgInputRef = useRef(null);
  const csvInputRef = useRef(null);

  const uploadImages = async (fileList) => {
    if (!fileList.length) return;
    const fd = new FormData();
    [...fileList].forEach((f) => fd.append("files", f));
    setUploading(true);
    setImgErrors([]);
    try {
      const { data } = await api.post("/images/upload", fd);
      setImages((prev) => [...prev, ...data.uploaded]);
      setImgErrors(data.errors);
      if (data.uploaded.length) toast.success(`${data.uploaded.length} immagini caricate`);
      data.errors.forEach((e) => toast.error(`${e.filename}: ${e.message}`));
    } catch (err) {
      toast.error(apiErrorMessage(err, "Caricamento immagini fallito"));
    } finally {
      setUploading(false);
      if (imgInputRef.current) imgInputRef.current.value = "";
    }
  };

  const runImport = async () => {
    if (!csvFile) return;
    const BACKEND = process.env.REACT_APP_BACKEND_URL;
    const map = {};
    images.forEach((i) => {
      map[i.filename] = `${BACKEND}/api/files/${i.path}`;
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
  const labelCls = "text-xs uppercase tracking-[0.25em] text-zinc-500";

  return (
    <div data-testid="admin-import-section" className="mt-8 grid gap-6 lg:grid-cols-2">
      <div className={boxCls}>
        <div className="flex items-center gap-3">
          <ImagePlus className="h-5 w-5 text-[#CBA365]" strokeWidth={1.5} />
          <p className="font-serif text-xl text-[#0A0A0A]">1 · Carica le immagini</p>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-zinc-500">
          Seleziona tutte le foto dei quadri insieme. I nomi dei file devono corrispondere alla colonna{" "}
          <span className="font-medium text-zinc-700">Immagine</span> del CSV (es. alba.jpg).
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
        {images.length > 0 && (
          <div className="mt-6">
            <p className={labelCls}>Caricate ({images.length})</p>
            <ul data-testid="import-images-list" className="mt-3 max-h-48 overflow-y-auto text-sm text-zinc-700">
              {images.map((i) => (
                <li key={i.path} className="flex items-center justify-between gap-3 border-b border-black/5 py-2">
                  <span className="truncate">{i.filename}</span>
                  <button
                    data-testid={`import-image-remove-${i.filename}`}
                    onClick={() => setImages((prev) => prev.filter((x) => x.path !== i.path))}
                    aria-label={`Rimuovi ${i.filename}`}
                    className="text-zinc-400 transition-colors hover:text-red-500"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        {imgErrors.length > 0 && (
          <ul className="mt-4 text-sm text-red-600">
            {imgErrors.map((e) => (
              <li key={e.filename} className="py-1">
                {e.filename}: {e.message}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className={boxCls}>
        <div className="flex items-center gap-3">
          <FileSpreadsheet className="h-5 w-5 text-[#CBA365]" strokeWidth={1.5} />
          <p className="font-serif text-xl text-[#0A0A0A]">2 · Importa il CSV</p>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-zinc-500">
          Da Google Sheets: <span className="font-medium text-zinc-700">File → Scarica → CSV</span>. Colonne richieste:
          Titolo, Artista, Stile, Descrizione, Anno, Prezzo, Immagine. Lo Stile deve essere uno tra: Mare, Monti, Città,
          Ritratti, Natura Morta, Astratti.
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
