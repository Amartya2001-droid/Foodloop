import { Thermometer } from "lucide-react";
import { useState, type FormEvent } from "react";
import type { Listing } from "@/domain/types";
import { formatRelative } from "@/lib/format";
import Field from "./Field";

/** Lets a donor log a thermometer reading; the safety check uses it straight away. */
export default function ReadingsPanel({ listing, onRecord }: { listing: Listing; onRecord: (temperatureC: number, humidity: number) => void }) {
  const [temp, setTemp] = useState("");
  const [humidity, setHumidity] = useState("60");
  const [error, setError] = useState<string>();
  const readings = [...listing.readings].sort((a, b) => b.recordedAt.localeCompare(a.recordedAt));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (temp.trim() === "") return setError("Enter a temperature.");
    try {
      onRecord(Number(temp), Number(humidity));
      setTemp("");
      setError(undefined);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save that reading.");
    }
  };

  return (
    <section className="card p-5" aria-labelledby="readings-heading">
      <h2 id="readings-heading" className="mb-3 flex items-center gap-2 font-semibold">
        <Thermometer className="h-4 w-4" aria-hidden /> Temperature log
      </h2>
      {readings.length === 0 ? (
        <p className="text-sm text-stone-500">No readings yet.</p>
      ) : (
        <ul className="mb-4 divide-y divide-stone-100 text-sm dark:divide-stone-800">
          {readings.slice(0, 5).map((r) => (
            <li key={r.id} className="flex justify-between py-1.5">
              <span className="font-mono">
                {r.temperatureC.toFixed(1)} °C · {r.humidity}%
              </span>
              <span className="text-stone-500">{formatRelative(r.recordedAt)}</span>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={submit} noValidate className="grid grid-cols-[1fr_1fr_auto] items-end gap-2">
        <Field label="Temp (°C)" htmlFor="reading-temp">
          <input id="reading-temp" className="input" inputMode="decimal" value={temp} onChange={(e) => setTemp(e.target.value)} />
        </Field>
        <Field label="Humidity (%)" htmlFor="reading-humidity">
          <input id="reading-humidity" className="input" inputMode="numeric" value={humidity} onChange={(e) => setHumidity(e.target.value)} />
        </Field>
        <button type="submit" className="btn-secondary">
          Log
        </button>
      </form>
      {error && (
        <p role="alert" className="mt-2 text-xs font-medium text-red-600">
          {error}
        </p>
      )}
    </section>
  );
}
