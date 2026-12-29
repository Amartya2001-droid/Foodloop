import { ImagePlus, Trash2 } from "lucide-react";
import { useId, useState } from "react";
import { checkImageFile, resizeImage } from "@/lib/image";

export default function PhotoPicker({ value, onChange }: { value?: string; onChange: (dataUrl: string | undefined) => void }) {
  const id = useId();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const pick = async (file: File | undefined) => {
    if (!file) return;
    const problem = checkImageFile(file);
    setError(problem);
    if (problem) return;
    setBusy(true);
    try {
      onChange(await resizeImage(file));
    } catch {
      setError("Couldn't read that photo. Try another one.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <span className="label">Photo (optional)</span>
      {value ? (
        <div className="relative overflow-hidden rounded-xl">
          <img src={value} alt="Preview of the food photo" className="aspect-[16/10] w-full object-cover" />
          <button type="button" className="btn-secondary absolute right-3 top-3" onClick={() => onChange(undefined)}>
            <Trash2 className="h-4 w-4" /> Remove
          </button>
        </div>
      ) : (
        <label
          htmlFor={id}
          className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-stone-300 p-8 text-center text-sm text-stone-500 transition hover:border-brand-500 hover:text-brand-700 dark:border-stone-700"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            void pick(e.dataTransfer.files[0]);
          }}
        >
          <ImagePlus className="h-8 w-8" aria-hidden />
          {busy ? "Preparing photo…" : "Drop a photo here or click to choose one"}
          <span className="text-xs">It's resized in your browser before it's saved.</span>
        </label>
      )}
      <input id={id} type="file" accept="image/*" className="sr-only" aria-label="Upload a photo" onChange={(e) => void pick(e.target.files?.[0])} />
      {error && (
        <p role="alert" className="mt-1 text-xs font-medium text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
