import { useEffect, useRef, useState } from "react";
import { AlertCircle, Camera, CheckCircle2, ImagePlus, LoaderCircle, ScanSearch, Sparkles, Upload, X } from "lucide-react";
import { scanFoodImage } from "../services/scanner";
import { errorMessage } from "../services/api";
import ScanReview from "../components/ScanReview";

const MAX_SIZE = 8 * 1024 * 1024;
const ACCEPTED = ["image/jpeg", "image/png", "image/webp"];

export default function ScannerPage() {
  const inputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!file) { setPreview(""); return undefined; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function chooseFile(next) {
    setError(""); setResult(null);
    if (!next) return;
    if (!ACCEPTED.includes(next.type)) { setError("Choose a JPG, PNG or WEBP image."); return; }
    if (next.size > MAX_SIZE) { setError("Image must be 8 MB or smaller."); return; }
    setFile(next);
  }

  async function handleScan(event) {
    event.preventDefault();
    if (!file || loading) return;
    setLoading(true); setError(""); setResult(null);
    try { setResult(await scanFoodImage(file)); }
    catch (err) { setError(errorMessage(err) || "The scan failed. Please try again."); }
    finally { setLoading(false); }
  }

  function reset() { setFile(null); setResult(null); setError(""); if (inputRef.current) inputRef.current.value = ""; }

  return (
    <div className="w-full min-w-0">
      <div className="mb-8">
        <p className="text-xs font-bold uppercase tracking-[.18em] text-brand">BiteWise · Phase 5</p>
        <h1 className="mt-2 font-display text-3xl font-bold text-deep sm:text-4xl">AI food scanner</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-forest/75">Take or upload a photo of your meal. BiteWise will identify visible foods and provide a cautious portion-size estimate.</p>
      </div>

      <form onSubmit={handleScan} className="grid min-w-0 gap-6 lg:grid-cols-[1.05fr_.95fr]">
        <section className="min-w-0 rounded-3xl border border-forest/15 bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-4 flex items-center gap-2"><Camera className="h-5 w-5 text-brand"/><h2 className="font-display text-lg font-bold text-deep">Meal photo</h2></div>
          {preview ? (
            <div className="relative overflow-hidden rounded-2xl bg-ivory">
              <img src={preview} alt="Selected meal preview" className="max-h-[420px] w-full object-contain" />
              <button type="button" onClick={reset} aria-label="Remove image" className="absolute right-3 top-3 inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-full bg-white text-deep shadow hover:bg-ivory"><X className="h-4 w-4"/></button>
            </div>
          ) : (
            <button type="button" onClick={() => inputRef.current?.click()} className="flex min-h-72 w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-brand/35 bg-ivory px-6 text-center transition hover:border-brand hover:bg-brand/5">
              <span className="mb-4 rounded-2xl bg-white p-4 text-brand shadow-sm"><ImagePlus className="h-8 w-8"/></span>
              <span className="font-semibold text-deep">Choose a meal photo</span>
              <span className="mt-1 text-sm text-forest/65">JPG, PNG or WEBP · up to 8 MB</span>
            </button>
          )}
          <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" capture="environment" className="hidden" onChange={(e) => chooseFile(e.target.files?.[0])}/>
          <div className="mt-4 flex flex-wrap gap-3">
            <button type="button" onClick={() => inputRef.current?.click()} className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-forest/20 px-4 py-2.5 text-sm font-semibold text-deep hover:bg-ivory"><Upload className="h-4 w-4"/>{file ? "Change photo" : "Browse files"}</button>
            <button type="submit" disabled={!file || loading} className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-deep px-5 py-2.5 text-sm font-bold text-white hover:bg-forest disabled:cursor-not-allowed disabled:opacity-45">
              {loading ? <><LoaderCircle className="h-4 w-4 animate-spin"/>Analyzing…</> : <><ScanSearch className="h-4 w-4"/>Scan meal</>}
            </button>
          </div>
        </section>

        <section className="min-w-0 rounded-3xl border border-forest/15 bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-4 flex items-center gap-2"><Sparkles className="h-5 w-5 text-accent"/><h2 className="font-display text-lg font-bold text-deep">Scan results</h2></div>
          {error && <div role="alert" className="mb-4 flex gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0"/>{error}</div>}
          {!result && !loading && !error && <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl bg-ivory px-6 text-center"><ScanSearch className="h-9 w-9 text-forest/35"/><p className="mt-3 font-semibold text-deep">Your results will appear here</p><p className="mt-1 text-sm text-forest/65">Upload a clear photo with the food visible.</p></div>}
          {loading && <div className="flex min-h-64 flex-col items-center justify-center text-center"><LoaderCircle className="h-9 w-9 animate-spin text-brand"/><p className="mt-3 font-semibold text-deep">Looking at your meal…</p><p className="mt-1 text-sm text-forest/65">This may take a few moments.</p></div>}
          {result && <div aria-live="polite" className="space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-brand"><CheckCircle2 className="h-4 w-4"/>Scan complete</div>
            {result.meal_description && <p className="text-sm leading-6 text-forest/80">{result.meal_description}</p>}
            {result.items.length ? result.items.map((item, index) => (
              <article key={`${item.name}-${index}`} className="rounded-2xl border border-forest/10 p-4">
                <div className="flex items-start justify-between gap-3"><h3 className="min-w-0 flex-1 break-words font-semibold capitalize text-deep">{item.name}</h3><span className="shrink-0 rounded-full bg-brand/10 px-2.5 py-1 text-xs font-bold text-forest">{Math.round(item.confidence * 100)}% match</span></div>
                {item.description && <p className="mt-1 text-sm text-forest/70">{item.description}</p>}
                <p className="mt-2 text-sm font-semibold text-deep">{item.portion_g > 0 ? `~${item.portion_g} g estimated portion` : "Portion size unavailable"}</p>
              </article>
            )) : <p className="rounded-xl bg-ivory p-4 text-sm text-forest/75">No identifiable food was found. Try a brighter, closer photo.</p>}
            {result.caveats?.length > 0 && <div className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900"><strong>Notes:</strong><ul className="mt-1 list-disc pl-5">{result.caveats.map((note, i) => <li key={i}>{note}</li>)}</ul></div>}
            <p className="text-xs leading-5 text-forest/60">{result.disclaimer}</p>
            <button type="button" onClick={reset} className="inline-flex min-h-[44px] cursor-pointer items-center rounded-xl px-3 py-2 text-sm font-bold text-deep underline underline-offset-4 hover:bg-forest/5">Scan another photo</button>
          </div>}
        </section>
      </form>
      {result?.items?.length > 0 && <div className="mt-7 min-w-0"><ScanReview result={result} onStartOver={reset}/></div>}
      <p className="mt-5 text-xs leading-5 text-forest/60">For best results, photograph the meal in good lighting from above. The AI can make mistakes; always review the identification and portion estimate. This scanner does not diagnose health conditions or calculate nutrition values.</p>
    </div>
  );
}
