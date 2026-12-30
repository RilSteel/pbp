"use client";

import { useEffect, useState, type FormEvent } from "react";
import Button from "@/components/ui/Button";
import type { AddressDTO } from "@/lib/address-service";

const fields = [
  { key: "label", label: "Label alamat", min: 1, max: 50, pattern: String.raw`\s*\S(?:[\s\S]{0,48}\S)?\s*`, example: "Rumah" },
  { key: "recipientName", label: "Nama penerima", min: 2, max: 100, pattern: String.raw`\s*\S[\s\S]{0,98}\S\s*`, example: "Nama penerima" },
  { key: "recipientPhone", label: "Nomor HP penerima", min: 0, max: 0, pattern: String.raw`\s*(?:\+62|62|0)8[1-9][0-9]{6,10}\s*`, example: "081234567890" },
  { key: "detailAddress", label: "Alamat lengkap", min: 10, max: 500, pattern: "", example: "Jalan, nomor rumah, RT/RW" },
  { key: "provinceName", label: "Provinsi", min: 2, max: 100, pattern: String.raw`\s*\S[\s\S]{0,98}\S\s*`, example: "Jawa Barat" },
  { key: "cityName", label: "Kota atau kabupaten", min: 2, max: 100, pattern: String.raw`\s*\S[\s\S]{0,98}\S\s*`, example: "Bandung" },
  { key: "districtName", label: "Kecamatan", min: 2, max: 100, pattern: String.raw`\s*\S[\s\S]{0,98}\S\s*`, example: "Coblong" },
  { key: "postalCode", label: "Kode pos", min: 0, max: 0, pattern: String.raw`\s*[0-9]{5}\s*`, example: "40132" },
] as const;

type FieldName = (typeof fields)[number]["key"];
type AddressValues = Record<FieldName, string>;
export type AddressCreateInput = AddressValues & { destinationId: string };
export type AddressUpdateInput = Partial<AddressValues> & { destinationId?: string | null };

export type DestinationResult = {
  id: number;
  label: string;
  province_name: string;
  city_name: string;
  district_name: string;
  subdistrict_name: string;
  zip_code: string;
};

const identityFields = ["label", "recipientName", "recipientPhone", "detailAddress"] as const;
const locationFields = ["provinceName", "cityName", "districtName", "postalCode"] as const;

export function destinationFromAddress(address: Pick<AddressDTO, "destinationId" | "provinceName" | "cityName" | "districtName" | "postalCode">): DestinationResult | null {
  if (!address.destinationId || !/^\d{1,15}$/.test(address.destinationId)) return null;
  const id = Number(address.destinationId);
  if (!Number.isSafeInteger(id) || id <= 0) return null;
  return {
    id,
    label: `${address.districtName}, ${address.cityName}, ${address.provinceName} ${address.postalCode}`,
    province_name: address.provinceName,
    city_name: address.cityName,
    district_name: address.districtName,
    subdistrict_name: "",
    zip_code: address.postalCode,
  };
}

export function checkoutAddressFieldsFromSaved(address: AddressDTO) {
  return {
    recipientName: address.recipientName,
    recipientPhone: address.recipientPhone,
    fullAddress: address.detailAddress,
    provinceName: address.provinceName,
    cityName: address.cityName,
    districtName: address.districtName,
    postalCode: address.postalCode,
    destinationId: address.destinationId,
    rajaOngkirCityId: address.destinationId,
  };
}

export function defaultCheckoutAddress(addresses: AddressDTO[]): AddressDTO | null {
  return addresses.find((address) => address.isDefault && destinationFromAddress(address))
    ?? addresses.find((address) => destinationFromAddress(address))
    ?? null;
}

export function checkoutAddressSelection(addresses: AddressDTO[], choice: string) {
  if (choice === "new") return { address: null, destination: null };
  const address = addresses.find((item) => item.id === choice) ?? null;
  const destination = address ? destinationFromAddress(address) : null;
  return destination ? { address, destination } : { address: null, destination: null };
}

type DestinationSearchProps = {
  id: string;
  selected: DestinationResult | null;
  onChange: (destination: DestinationResult | null) => void;
  onSearchStart?: () => void;
};

export function AddressDestinationSearch({ id, selected, onChange, onSearchStart }: DestinationSearchProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<DestinationResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchError, setSearchError] = useState("");

  useEffect(() => {
    const value = query.trim();
    if (selected && value === selected.label) return;
    if (value.length < 3) return;

    const controller = new AbortController();
    const timeout = setTimeout(async () => {
      setLoading(true);
      setSearchError("");
      try {
        const response = await fetch(`/api/shipping/search?q=${encodeURIComponent(value)}`, {
          signal: controller.signal,
        });
        const body: unknown = await response.json();
        const next = body && typeof body === "object" && "results" in body && Array.isArray(body.results)
          ? body.results as DestinationResult[] : [];
        if (!response.ok) throw new Error("Pencarian alamat belum berhasil. Coba lagi.");
        if (!controller.signal.aborted) setResults(next);
      } catch {
        if (!controller.signal.aborted) {
          setResults([]);
          setSearchError("Pencarian alamat belum berhasil. Coba lagi.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 400);

    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [query, selected]);

  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-text-main break-words">Kecamatan tujuan ongkir</label>
      <input
        id={id}
        type="text"
        value={selected ? selected.label : query}
        onChange={(event) => {
          const value = event.target.value;
          setQuery(value);
          setResults([]);
          setLoading(false);
          setSearchError("");
          onSearchStart?.();
          onChange(null);
        }}
        className="min-h-11 w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-text-main focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        placeholder="Ketik min. 3 huruf, mis. Cicendo"
        autoComplete="off"
        aria-describedby={`${id}-help`}
      />
      <p id={`${id}-help`} className="mt-1 break-words text-xs text-text-muted">Pilih hasil pencarian agar tujuan dan kode pos sesuai data kurir.</p>
      {loading && <p role="status" className="mt-1 break-words text-xs text-text-muted">Mencari alamat…</p>}
      {searchError && <p role="alert" className="mt-1 break-words text-xs text-danger">{searchError}</p>}
      {!selected && results.length > 0 && (
        <ul className="mt-1 min-w-0 max-h-48 overflow-y-auto rounded-xl border border-border bg-surface">
          {results.map((destination) => (
            <li key={destination.id} className="min-w-0">
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setQuery(destination.label);
                  setResults([]);
                  onChange(destination);
                }}
                className="min-h-11 w-full min-w-0 justify-start whitespace-normal break-words rounded-none border-0 bg-transparent px-4 py-2.5 text-left font-normal hover:bg-background"
              >
                {destination.label}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function buildAddressUpdate(values: AddressValues, original: AddressDTO, destinationId: string | null): AddressUpdateInput | null {
  const input: AddressUpdateInput = {};
  for (const key of identityFields) {
    if (values[key] !== original[key]) input[key] = values[key];
  }

  if (locationFields.some((key) => values[key] !== original[key]) || destinationId !== original.destinationId) {
    for (const key of locationFields) input[key] = values[key];
    input.destinationId = destinationId;
  }
  return Object.keys(input).length > 0 ? input : null;
}

const emptyValues: AddressValues = {
  label: "", recipientName: "", recipientPhone: "", detailAddress: "",
  provinceName: "", cityName: "", districtName: "", postalCode: "",
};

export function buildAddressCreate(values: AddressValues, destination: DestinationResult): AddressCreateInput {
  return {
    ...values,
    provinceName: destination.province_name,
    cityName: destination.city_name,
    districtName: destination.district_name,
    postalCode: destination.zip_code,
    destinationId: String(destination.id),
  };
}

const phonePattern = /^(\+62|62|0)8[1-9][0-9]{6,10}$/;
const postalPattern = /^[0-9]{5}$/;

type Props = {
  pending: boolean;
  blocked: boolean;
  onCancel: () => void;
} & (
  { mode: "create"; onSubmit: (input: AddressCreateInput) => Promise<void> }
  | { mode: "edit"; address: AddressDTO; onSubmit: (input: AddressUpdateInput) => Promise<void> }
);

export default function AddressForm(props: Props) {
  const { pending, blocked, onCancel } = props;
  const [values, setValues] = useState<AddressValues>(() => props.mode === "edit"
    ? Object.fromEntries(fields.map(({ key }) => [key, props.address[key]])) as AddressValues
    : emptyValues);
  const [errors, setErrors] = useState<Partial<Record<FieldName, string>>>({});
  const [selectedDestination, setSelectedDestination] = useState<DestinationResult | null>(null);
  const [locationTouched, setLocationTouched] = useState(false);
  const unchanged = props.mode === "edit"
    && fields.every(({ key }) => values[key].trim() === props.address[key])
    && (!locationTouched || selectedDestination?.id.toString() === props.address.destinationId);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || blocked) return;

    const trimmed = Object.fromEntries(
      fields.map(({ key }) => [key, values[key].trim()])
    ) as AddressValues;
    const nextErrors: Partial<Record<FieldName, string>> = {};

    for (const field of fields.filter(({ key }) => identityFields.includes(key as (typeof identityFields)[number]))) {
      const value = trimmed[field.key];
      if (!value) {
        nextErrors[field.key] = `${field.label} wajib diisi.`;
      } else if (field.key === "recipientPhone" && !phonePattern.test(value)) {
        nextErrors[field.key] = "Nomor HP harus diawali +62, 62, atau 08 dan sesuai format nomor Indonesia.";
      } else if (field.key === "postalCode" && !postalPattern.test(value)) {
        nextErrors[field.key] = "Kode pos harus tepat 5 digit angka.";
      } else if (field.min > 0 && (value.length < field.min || value.length > field.max)) {
        nextErrors[field.key] = `${field.label} harus ${field.min} sampai ${field.max} karakter setelah spasi tepi dihapus.`;
      }
    }

    const firstInvalid = fields.find(({ key }) => identityFields.includes(key as (typeof identityFields)[number]) && nextErrors[key]);
    if (firstInvalid) {
      setErrors(nextErrors);
      requestAnimationFrame(() => document.getElementById(`address-${firstInvalid.key}`)?.focus());
      return;
    }

    if ((props.mode === "create" || locationTouched) && !selectedDestination) {
      nextErrors.provinceName = "Pilih kecamatan dari hasil pencarian untuk melengkapi tujuan ongkir.";
      setErrors(nextErrors);
      requestAnimationFrame(() => document.getElementById("address-destination")?.focus());
      return;
    }
    setErrors(nextErrors);

    if (props.mode === "edit") {
      const destinationId = locationTouched
        ? selectedDestination ? String(selectedDestination.id) : null
        : props.address.destinationId;
      const update = buildAddressUpdate(trimmed, props.address, destinationId);
      if (update) void props.onSubmit(update);
    } else {
      if (selectedDestination) void props.onSubmit(buildAddressCreate(trimmed, selectedDestination));
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="mt-6 border-t border-border pt-6 space-y-5">
      <h3 id="address-form-heading" tabIndex={-1} className="font-cormorant text-2xl text-heading focus-visible:outline-2 focus-visible:outline-primary">
        {props.mode === "edit" ? `Edit alamat: ${props.address.label}` : "Tambah alamat"}
      </h3>
      <p className="text-sm text-text-muted">
        {props.mode === "edit"
          ? "Jika lokasi diubah, tujuan ongkir perlu dilengkapi lagi saat checkout."
          : "Tujuan ongkir bisa dilengkapi saat checkout."}
      </p>
      <div className="grid gap-5 sm:grid-cols-2">
        {fields.filter(({ key }) => identityFields.includes(key as (typeof identityFields)[number])).map((field) => {
          const id = `address-${field.key}`;
          const inputClass = "w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-text-main focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";
          return (
            <div key={field.key} className={field.key === "detailAddress" ? "sm:col-span-2" : ""}>
              <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-text-main">{field.label}</label>
              {field.key === "detailAddress" ? (
                <textarea
                  id={id} name={field.key} rows={3} required value={values[field.key]}
                  placeholder={field.example} aria-invalid={Boolean(errors[field.key])}
                  aria-describedby={errors[field.key] ? `${id}-error` : undefined}
                  onChange={(event) => {
                    setValues((current) => ({ ...current, [field.key]: event.target.value }));
                    setErrors((current) => ({ ...current, [field.key]: undefined }));
                  }}
                  className={inputClass}
                />
              ) : (
                <input
                  id={id} name={field.key} type={field.key === "recipientPhone" ? "tel" : "text"}
                  inputMode={field.key === "postalCode" ? "numeric" : field.key === "recipientPhone" ? "tel" : "text"}
                  required pattern={field.pattern} value={values[field.key]}
                  placeholder={field.example} aria-invalid={Boolean(errors[field.key])}
                  aria-describedby={errors[field.key] ? `${id}-error` : undefined}
                  onChange={(event) => {
                    setValues((current) => ({ ...current, [field.key]: event.target.value }));
                    setErrors((current) => ({ ...current, [field.key]: undefined }));
                  }}
                  className={inputClass}
                />
              )}
              {errors[field.key] && <p id={`${id}-error`} className="mt-1 text-sm text-danger">{errors[field.key]}</p>}
            </div>
          );
        })}
      </div>
      <div>
        <AddressDestinationSearch
          id="address-destination"
          selected={selectedDestination}
          onSearchStart={() => {
            setErrors((current) => ({ ...current, provinceName: undefined }));
          }}
          onChange={(destination) => {
            setSelectedDestination(destination);
            if (!destination) return;
            setLocationTouched(true);
            setValues((current) => ({
              ...current,
              provinceName: destination.province_name,
              cityName: destination.city_name,
              districtName: destination.district_name,
              postalCode: destination.zip_code,
            }));
            setErrors((current) => ({ ...current, provinceName: undefined }));
          }}
        />
        <p className="mt-2 text-sm text-text-muted" aria-live="polite">
          {selectedDestination
            ? `${selectedDestination.district_name}, ${selectedDestination.city_name}, ${selectedDestination.province_name} ${selectedDestination.zip_code}`
            : props.mode === "edit" && !locationTouched
              ? props.address.destinationId === null
                ? "Alamat lama ini belum memiliki tujuan ongkir; lengkapi saat checkout atau pilih lokasi di sini."
                : `Tujuan tersimpan (${props.address.districtName}, ${props.address.cityName}) dipertahankan. Pilih hasil pencarian jika ingin menggantinya.`
              : "Pilih hasil pencarian untuk mengisi provinsi, kota, kecamatan, kode pos, dan ID tujuan."}
        </p>
        {errors.provinceName && <p role="alert" className="mt-1 text-sm text-danger">{errors.provinceName}</p>}
      </div>
      {unchanged && <p role="status" className="text-sm text-text-muted">Belum ada perubahan untuk disimpan.</p>}
      <div className="flex flex-wrap gap-3 pt-1">
        <Button type="submit" isLoading={pending} disabled={blocked || unchanged}>
          {props.mode === "edit" ? "Simpan perubahan" : "Simpan alamat"}
        </Button>
        <Button type="button" variant="secondary" disabled={pending} onClick={onCancel}>Batal</Button>
      </div>
    </form>
  );
}
