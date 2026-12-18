import { useEffect, useRef, useState } from "react";
import {
  Camera,
  ImagePlus,
  LoaderCircle,
  RotateCcw,
  ScanSearch,
  Upload,
  X,
} from "lucide-react";
import Alert from "../components/Alert";
import Button from "../components/Button";
import PageHeader from "../components/PageHeader";
import ScanReview from "../components/ScanReview";
import { SurfaceCard } from "../components/SurfaceCard";
import { errorMessage } from "../services/api";
import { scanFoodImage } from "../services/scanner";

const MAX_SIZE = 8 * 1024 * 1024;
const ACCEPTED = ["image/jpeg", "image/png", "image/webp"];

export default function ScannerPage() {
  const inputRef = useRef(null);
  const cameraInputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [dragging, setDragging] = useState(false);
  const [result, setResult] = useState(null);
  const [scanId, setScanId] = useState(0);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!file) {
      setPreview("");
      return undefined;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function chooseFile(next) {
    setError("");
    setResult(null);
    if (!next) return;
    if (!ACCEPTED.includes(next.type)) {
      setError("Choose a JPG, PNG or WEBP image.");
      return;
    }
    if (next.size > MAX_SIZE) {
      setError("Image must be 8 MB or smaller.");
      return;
    }
    setFile(next);
  }

  function handleDrop(event) {
    event.preventDefault();
    setDragging(false);
    const dropped = event.dataTransfer?.files?.[0];
    if (dropped) chooseFile(dropped);
  }

  async function handleScan(event) {
    event.preventDefault();
    if (!file || loading) return;
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const data = await scanFoodImage(file);
      setResult(data);
      setScanId((id) => id + 1);
    } catch (err) {
      setError(errorMessage(err) || "The scan failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function reset() {
    setFile(null);
    setResult(null);
    setError("");
    setDragging(false);
    if (inputRef.current) inputRef.current.value = "";
  }

  const hasScan = Boolean(result);

  return (
    <div className="w-full min-w-0">
      <PageHeader
        className="mb-8"
        eyebrow="AI Vision + Review"
        title="AI food scanner"
        subtitle="Upload a meal photo to identify visible foods, adjust portions, and confirm nutrition before logging to your diary."
      />

      {!hasScan ? (
        <form
          onSubmit={handleScan}
          className="grid min-w-0 gap-6 lg:grid-cols-[1.08fr_.92fr]"
        >
          <SurfaceCard className="sm:p-7">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Camera className="h-5 w-5 text-brand" aria-hidden="true" />
                <h2 className="font-display text-lg font-bold text-deep">
                  Meal photo
                </h2>
              </div>
              <span className="rounded-full bg-sage/55 px-3 py-1 text-xs font-semibold text-deep">
                Step 1 · Capture
              </span>
            </div>

            {preview ? (
              <div className="relative overflow-hidden rounded-2xl border border-sage bg-ivory">
                <img
                  src={preview}
                  alt="Selected meal preview"
                  className="max-h-[420px] w-full object-contain"
                />
                <button
                  type="button"
                  onClick={reset}
                  aria-label="Remove image"
                  className="absolute right-3 top-3 inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-full border border-sage bg-white text-deep shadow-sm hover:bg-ivory"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={handleDrop}
                className={`relative flex min-h-72 w-full cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 text-center transition ${
                  dragging
                    ? "border-brand bg-sage/45"
                    : "border-sage bg-ivory/80 hover:border-brand hover:bg-sage/25"
                }`}
              >
                <span className="mb-4 rounded-2xl border border-sage bg-white p-4 text-brand shadow-xs">
                  <ImagePlus className="h-8 w-8" aria-hidden="true" />
                </span>
                <span className="font-display text-base font-bold text-deep">
                  Choose or drop a meal photo
                </span>
                <span className="mt-1 text-sm text-muted">
                  JPG, PNG or WEBP · up to 8 MB
                </span>
              </button>
            )}
            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => chooseFile(e.target.files?.[0])}
            />
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              capture="environment"
              className="hidden"
              onChange={(e) => {
                chooseFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              <Button
                type="button"
                variant="secondary"
                onClick={() => inputRef.current?.click()}
                className="min-h-[44px] w-full justify-center"
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                {file ? "Change photo" : "Browse files"}
              </Button>

              <Button
                type="button"
                variant="secondary"
                onClick={() => cameraInputRef.current?.click()}
                className="min-h-[44px] w-full justify-center"
              >
                <Camera className="h-4 w-4" aria-hidden="true" />
                Scan with Camera
              </Button>

              <Button
                type="submit"
                disabled={!file || loading}
                loading={loading}
                className="col-span-2 min-h-[44px] w-full justify-center sm:col-span-1"
              >
                {loading ? (
                  "Analyzing meal…"
                ) : (
                  <>
                    <ScanSearch className="h-4 w-4" aria-hidden="true" />
                    Scan meal
                  </>
                )}
              </Button>
              </div>
          </SurfaceCard>

          <SurfaceCard className="sm:p-7">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ScanSearch className="h-5 w-5 text-brand" aria-hidden="true" />
                <h2 className="font-display text-lg font-bold text-deep">
                  Meal review
                </h2>
              </div>
              <span className="rounded-full bg-sage/55 px-3 py-1 text-xs font-semibold text-deep">
                Step 2 · Confirm
              </span>
            </div>

            {error && (
              <div className="mb-4">
                <Alert>{error}</Alert>
              </div>
            )}

            {loading ? (
              <div
                role="status"
                aria-live="polite"
                className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-sage/75 bg-ivory/75 px-6 text-center"
              >
                <LoaderCircle
                  className="h-9 w-9 animate-spin text-brand"
                  aria-hidden="true"
                />
                <p className="mt-3 font-semibold text-deep">
                  Looking at your meal…
                </p>
                <p className="mt-1 text-sm text-muted">
                  Identifying visible foods and estimating portions.
                </p>
              </div>
            ) : (
              <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-sage/75 bg-ivory/75 px-6 text-center">
                <ScanSearch
                  className="h-9 w-9 text-brand"
                  aria-hidden="true"
                />
                <p className="mt-3 font-display text-base font-bold text-deep">
                  Ready to review your plate
                </p>
                <p className="mt-1 max-w-xs text-sm text-muted">
                  Upload a clear photo in good lighting from above. You will review matches and portions before anything is saved.
                </p>
              </div>
            )}
          </SurfaceCard>
        </form>
      ) : (
        <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
          <aside className="min-w-0 space-y-4 rounded-3xl border border-sage bg-white p-5 shadow-xs lg:sticky lg:top-8">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-deep">
                Scanned photo
              </h2>
              <Button
                variant="secondary"
                size="sm"
                onClick={reset}
                className="min-h-[44px]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                New scan
              </Button>
            </div>

            {preview && (
              <div className="overflow-hidden rounded-2xl border border-sage bg-ivory">
                <img
                  src={preview}
                  alt="Scanned meal preview"
                  className="max-h-72 w-full object-contain"
                />
              </div>
            )}

            {result.caveats?.length > 0 && (
              <Alert kind="warning">
                <span className="font-semibold">Notes: </span>
                {result.caveats.join(" ")}
              </Alert>
            )}

            {result.disclaimer && (
              <p className="text-xs leading-5 text-muted">{result.disclaimer}</p>
            )}
          </aside>

          <div className="min-w-0">
            <ScanReview
              key={scanId}
              result={result}
              onStartOver={reset}
            />
          </div>
        </div>
      )}

      <p className="mt-5 text-xs leading-5 text-muted">
        For best results, photograph the meal in good lighting from above. AI estimates can be imprecise; always verify food matches and portions before logging. Not medical advice.
      </p>
    </div>
  );
}
