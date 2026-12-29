import { LocateFixed } from "lucide-react";
import clsx from "clsx";
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import Field from "@/components/Field";
import PageHeader from "@/components/PageHeader";
import PhotoPicker from "@/components/PhotoPicker";
import { useStore } from "@/data/store";
import { emptyForm, validateListingForm, type FormErrors, type ListingFormState } from "@/domain/listingForm";
import { CATEGORY_LABELS, DIETARY_TAGS, FOOD_CATEGORIES, STORAGE_LABELS, type StorageType } from "@/domain/types";

export default function PostFoodPage() {
  const { postListing, organizations } = useStore();
  const navigate = useNavigate();
  const [form, setForm] = useState<ListingFormState>(() => emptyForm());
  const [errors, setErrors] = useState<FormErrors>({});
  const [locating, setLocating] = useState(false);

  const set = <K extends keyof ListingFormState>(key: K, value: ListingFormState[K]) => setForm((f) => ({ ...f, [key]: value }));

  const chooseOrganization = (id: string) => {
    const org = organizations.find((o) => o.id === id);
    setForm((f) =>
      org
        ? { ...f, organizationId: id, address: org.address, lat: String(org.lat), lng: String(org.lng) }
        : { ...f, organizationId: "" },
    );
  };

  const useMyLocation = () => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((f) => ({ ...f, lat: pos.coords.latitude.toFixed(5), lng: pos.coords.longitude.toFixed(5) }));
        setLocating(false);
      },
      () => setLocating(false),
      { timeout: 8000 },
    );
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const result = validateListingForm(form);
    setErrors(result.errors);
    if (!result.value) return;
    const listing = postListing(result.value);
    navigate(`/food/${listing.id}`, { state: { posted: true } });
  };

  const input = (key: keyof ListingFormState) => ({
    id: key,
    "aria-invalid": errors[key] ? true : undefined,
    "aria-describedby": errors[key] ? `${key}-error` : undefined,
    className: clsx("input", errors[key] && "border-red-500"),
  });

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <PageHeader title="Post surplus food" subtitle="List what you have and when it can be collected. It appears on the map straight away." />

      <form onSubmit={submit} noValidate className="space-y-8">
        <section className="card space-y-4 p-6">
          <h2 className="font-semibold">What is it?</h2>
          <PhotoPicker value={form.imageUrl} onChange={(url) => set("imageUrl", url)} />
          <Field label="Title" htmlFor="title" error={errors.title}>
            <input {...input("title")} value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. Day-old bagels" />
          </Field>
          <Field label="Description" htmlFor="description" error={errors.description} hint="Ingredients, allergens, how it was stored.">
            <textarea {...input("description")} rows={3} value={form.description} onChange={(e) => set("description", e.target.value)} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Category" htmlFor="category" error={errors.category}>
              <select {...input("category")} value={form.category} onChange={(e) => set("category", e.target.value as ListingFormState["category"])}>
                <option value="">Choose…</option>
                {FOOD_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {CATEGORY_LABELS[c]}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Quantity" htmlFor="quantity" error={errors.quantity}>
              <input {...input("quantity")} value={form.quantity} onChange={(e) => set("quantity", e.target.value)} placeholder="e.g. 3 boxes" />
            </Field>
            <Field label="Approx. weight (kg)" htmlFor="weightKg" error={errors.weightKg}>
              <input {...input("weightKg")} inputMode="decimal" value={form.weightKg} onChange={(e) => set("weightKg", e.target.value)} />
            </Field>
          </div>
          <fieldset>
            <legend className="label">Storage</legend>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(STORAGE_LABELS) as StorageType[]).map((s) => (
                <label key={s} className={clsx("chip cursor-pointer border px-3 py-1.5", form.storage === s ? "border-brand-600 bg-brand-50 text-brand-800 dark:bg-brand-900/40 dark:text-brand-100" : "border-stone-300 dark:border-stone-700")}>
                  <input type="radio" name="storage" className="sr-only" checked={form.storage === s} onChange={() => set("storage", s)} />
                  {STORAGE_LABELS[s]}
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="label">Dietary</legend>
            <div className="flex flex-wrap gap-2">
              {DIETARY_TAGS.map((tag) => (
                <label key={tag} className="chip cursor-pointer border border-stone-300 px-3 py-1.5 capitalize dark:border-stone-700">
                  <input
                    type="checkbox"
                    className="accent-brand-600"
                    checked={form.dietaryTags.includes(tag)}
                    onChange={(e) => set("dietaryTags", e.target.checked ? [...form.dietaryTags, tag] : form.dietaryTags.filter((t) => t !== tag))}
                  />
                  {tag}
                </label>
              ))}
            </div>
          </fieldset>
        </section>

        <section className="card space-y-4 p-6">
          <h2 className="font-semibold">Who and where?</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Donor name" htmlFor="donorName" error={errors.donorName}>
              <input {...input("donorName")} value={form.donorName} onChange={(e) => set("donorName", e.target.value)} placeholder="Business or your first name" />
            </Field>
            <Field label="Drop-off partner (optional)" htmlFor="organizationId">
              <select {...input("organizationId")} value={form.organizationId} onChange={(e) => chooseOrganization(e.target.value)}>
                <option value="">None, pick up from me</option>
                {organizations.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="Pickup address" htmlFor="address" error={errors.address}>
            <input {...input("address")} value={form.address} onChange={(e) => set("address", e.target.value)} />
          </Field>
          <div className="grid items-end gap-4 sm:grid-cols-[1fr_1fr_auto]">
            <Field label="Latitude" htmlFor="lat" error={errors.lat}>
              <input {...input("lat")} inputMode="decimal" value={form.lat} onChange={(e) => set("lat", e.target.value)} />
            </Field>
            <Field label="Longitude" htmlFor="lng">
              <input {...input("lng")} inputMode="decimal" value={form.lng} onChange={(e) => set("lng", e.target.value)} />
            </Field>
            <button type="button" className="btn-secondary" onClick={useMyLocation} disabled={locating}>
              <LocateFixed className="h-4 w-4" /> {locating ? "Locating…" : "Use my location"}
            </button>
          </div>
        </section>

        <section className="card space-y-4 p-6">
          <h2 className="font-semibold">When?</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Pickup from" htmlFor="pickupStart" error={errors.pickupStart}>
              <input {...input("pickupStart")} type="datetime-local" value={form.pickupStart} onChange={(e) => set("pickupStart", e.target.value)} />
            </Field>
            <Field label="Pickup until" htmlFor="pickupEnd" error={errors.pickupEnd}>
              <input {...input("pickupEnd")} type="datetime-local" value={form.pickupEnd} onChange={(e) => set("pickupEnd", e.target.value)} />
            </Field>
            <Field label="Best before" htmlFor="bestBefore" error={errors.bestBefore}>
              <input {...input("bestBefore")} type="datetime-local" value={form.bestBefore} onChange={(e) => set("bestBefore", e.target.value)} />
            </Field>
          </div>
        </section>

        {Object.keys(errors).length > 0 && (
          <p role="status" className="text-sm font-medium text-red-600">
            Please fix the highlighted fields.
          </p>
        )}
        <div className="flex justify-end gap-3">
          <button type="button" className="btn-secondary" onClick={() => navigate(-1)}>
            Cancel
          </button>
          <button type="submit" className="btn-primary">
            Post listing
          </button>
        </div>
      </form>
    </div>
  );
}
