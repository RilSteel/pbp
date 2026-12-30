"use client";

import { useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ShoppingCart } from "lucide-react";
import { cldUrl } from "@/lib/cloudinary";
import { isSafeImageSrc } from "@/lib/format";
import type { CartResponse } from "@/lib/api-types";
import Button from "@/components/ui/Button";
import {
  AddressDestinationSearch,
  checkoutAddressSelection,
  checkoutAddressFieldsFromSaved,
  defaultCheckoutAddress,
  destinationFromAddress,
  type DestinationResult,
} from "@/components/profile/AddressForm";
import type { AddressDTO } from "@/lib/address-service";

type ShippingCostOption = {
  name: string;
  code: string;
  service: string;
  description: string;
  cost: number;
  etd: string;
};

const COURIERS = [
  { value: "jne", label: "JNE" },
  { value: "tiki", label: "TIKI" },
  { value: "pos", label: "POS" },
] as const;

type CourierValue = (typeof COURIERS)[number]["value"];

function isAddressDTO(value: unknown): value is AddressDTO {
  if (!value || typeof value !== "object") return false;
  const address = value as Record<string, unknown>;
  return ["id", "label", "recipientName", "recipientPhone", "detailAddress", "provinceCity", "provinceName", "cityName", "districtName", "postalCode", "createdAt", "updatedAt"]
    .every((key) => typeof address[key] === "string")
    && (address.destinationId === null || typeof address.destinationId === "string")
    && typeof address.isDefault === "boolean";
}


export default function CheckoutPage() {
  const { status } = useSession();
  const router = useRouter();
  const [cart, setCart] = useState<CartResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [recipientName, setRecipientName] = useState("");
  const [recipientPhone, setRecipientPhone] = useState("");
  const [fullAddress, setFullAddress] = useState("");
  const [provinceName, setProvinceName] = useState("");
  const [cityName, setCityName] = useState("");
  const [districtName, setDistrictName] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [savedAddresses, setSavedAddresses] = useState<AddressDTO[]>([]);
  const [addressBookStatus, setAddressBookStatus] = useState<"loading" | "ready" | "error">("loading");
  const [addressBookError, setAddressBookError] = useState("");
  const [addressChoice, setAddressChoice] = useState("");

  const [selectedDest, setSelectedDest] = useState<DestinationResult | null>(null);
  const [courier, setCourier] = useState<CourierValue>("jne");
  const [costOptions, setCostOptions] = useState<ShippingCostOption[]>([]);
  const [costLoading, setCostLoading] = useState(false);
  const [selectedService, setSelectedService] = useState<string>("");
  const paymentMethod = "midtrans" as const;

  const idempotencyKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
      return;
    }
    if (status !== "authenticated") return;

    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current = crypto.randomUUID();
    }

    fetch("/api/cart")
      .then((res) => res.json())
      .then((data) => {
        setCart(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [status, router]);

  useEffect(() => {
    if (status !== "authenticated") return;
    const controller = new AbortController();
    void (async () => {
      setAddressBookStatus("loading");
      setAddressBookError("");
      try {
        const response = await fetch("/api/profile/addresses", {
          cache: "no-store",
          credentials: "same-origin",
          signal: controller.signal,
        });
        const body: unknown = await response.json().catch(() => null);
        if (controller.signal.aborted) return;
        if (!response.ok) {
          const message = body && typeof body === "object" && "error" in body && typeof body.error === "string"
            ? body.error : "Alamat tersimpan belum dapat dimuat. Kamu tetap bisa mengisi alamat baru.";
          throw new Error(message);
        }
        const rawAddresses = body && typeof body === "object" && "addresses" in body && Array.isArray(body.addresses)
          ? body.addresses : null;
        if (!rawAddresses || !rawAddresses.every(isAddressDTO)) {
          throw new Error("Daftar alamat tersimpan tidak valid. Kamu tetap bisa mengisi alamat baru.");
        }
        const next = rawAddresses;
        setSavedAddresses(next);
        const preferred = defaultCheckoutAddress(next);
        if (preferred) {
          setAddressChoice(preferred.id);
          setSelectedDest(destinationFromAddress(preferred));
        } else {
          setAddressChoice("new");
        }
        setAddressBookStatus("ready");
      } catch (error) {
        if (controller.signal.aborted) return;
        setAddressBookError(error instanceof Error ? error.message : "Alamat tersimpan belum dapat dimuat.");
        setAddressBookStatus("error");
        setAddressChoice("new");
      }
    })();
    return () => controller.abort();
  }, [status]);

  const selectedSavedAddress = checkoutAddressSelection(savedAddresses, addressChoice).address;

  function resetShippingSelection() {
    setCostOptions([]);
    setSelectedService("");
    setCostLoading(false);
  }

  function chooseShippingAddress(value: string) {
    setAddressBookError("");
    setAddressChoice(value);
    resetShippingSelection();
    if (value === "new") {
      setSelectedDest(null);
      setRecipientName("");
      setRecipientPhone("");
      setFullAddress("");
      setProvinceName("");
      setCityName("");
      setDistrictName("");
      setPostalCode("");
      return;
    }
    const selection = checkoutAddressSelection(savedAddresses, value);
    if (!selection.address) {
      setAddressChoice("new");
      setSelectedDest(null);
      return;
    }
    setSelectedDest(selection.destination);
  }

  const totalWeightGram =
    cart?.totalWeightGram ??
    (cart?.items.reduce((s, i) => s + (i.parfumWeightGram ?? 1000) * i.quantity, 0) || 1000);

  useEffect(() => {
    if (!selectedDest || !cart || cart.items.length === 0) return;
    let cancelled = false;
    const destId = String(selectedDest.id);
    void (async () => {
      setCostLoading(true);
      try {
        const res = await fetch("/api/shipping/cost", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            destinationId: destId,
            weightGrams: totalWeightGram,
            courier,
          }),
        });
        const data = await res.json();
        if (cancelled) return;
        const opts: ShippingCostOption[] = Array.isArray(data.results) ? data.results : [];
        const etdNum = (etd: string) => {
          const m = /^\d+/.exec(etd.trim());
          return m ? Number(m[0]) : Number.MAX_SAFE_INTEGER;
        };
        const sorted = [...opts].sort(
          (a, b) =>
            Number(a.cost) - Number(b.cost) ||
            etdNum(a.etd) - etdNum(b.etd) ||
            (a.service < b.service ? -1 : a.service > b.service ? 1 : 0)
        );
        setCostOptions(sorted);
        setSelectedService(sorted.length > 0 ? sorted[0].service : "");
      } catch {
        if (cancelled) return;
        setCostOptions([]);
        setSelectedService("");
      } finally {
        if (!cancelled) setCostLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [selectedDest, courier, cart, totalWeightGram]);

  const selectedOption = costOptions.find((o) => o.service === selectedService) ?? null;
  const shippingCost = selectedOption ? Number(selectedOption.cost) : 0;
  const grandTotal = (cart?.subtotal ?? 0) + shippingCost;

  const OVERWEIGHT_LIMIT_GRAMS = 50000;
  const isOverweight = totalWeightGram > OVERWEIGHT_LIMIT_GRAMS;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!cart || cart.items.length === 0) {
      setError("Keranjang kosong.");
      return;
    }

    if (isOverweight) {
      setError(
        `Berat paket ${totalWeightGram.toLocaleString("id-ID")} gram melebihi batas 50 kg. Bagi menjadi beberapa pesanan ya!`
      );
      return;
    }

    if (paymentMethod === "midtrans" && (!selectedDest || !selectedOption)) {
      setError("Pilih alamat tujuan dan layanan kurir dulu sebelum bayar via Midtrans.");
      return;
    }

    setSubmitting(true);
    try {
      const savedAddressPayload = selectedSavedAddress
        ? checkoutAddressFieldsFromSaved(selectedSavedAddress)
        : null;
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": idempotencyKeyRef.current ?? "",
        },
        body: JSON.stringify({
          ...(savedAddressPayload ?? {
            recipientName: recipientName.trim(),
            recipientPhone: recipientPhone.trim(),
            fullAddress: fullAddress.trim(),
            provinceName: provinceName.trim(),
            cityName: cityName.trim(),
            districtName: districtName.trim(),
            postalCode: postalCode.trim(),
            rajaOngkirCityId: selectedDest ? String(selectedDest.id) : undefined,
            destinationId: selectedDest ? String(selectedDest.id) : undefined,
          }),
          paymentMethod,
          shippingCost,
          courier,
          service: selectedOption ? selectedOption.service : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 409) {
          idempotencyKeyRef.current = crypto.randomUUID();
        }
        throw new Error(data?.error ?? "Gagal membuat pesanan.");
      }
      if (paymentMethod === "midtrans") {
        const payRes = await fetch("/api/payment/midtrans/checkout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ orderId: data.id }),
        });
        const payData = await payRes.json();
        if (!payRes.ok) {
          router.push(`/orders/${data.id}`);
          return;
        }
        window.location.href = payData.redirectUrl;
        return;
      }
      router.push(`/orders/${data.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal membuat pesanan.");
    } finally {
      setSubmitting(false);
    }
  }

  if (status === "loading" || loading) {
    return (
      <>
        <main role="status" aria-live="polite" aria-busy="true" className="pt-20 min-h-screen">
          <span className="sr-only">Memuat checkout…</span>
          <div aria-hidden="true" className="px-4 sm:px-8 md:px-12 py-10 sm:py-16 max-w-4xl mx-auto">
            <div className="h-8 w-40 sm:w-48 bg-surface animate-pulse rounded mb-6 sm:mb-8" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
              <div className="space-y-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="h-12 bg-surface animate-pulse rounded-xl" />
                ))}
              </div>
              <div className="h-52 sm:h-64 bg-surface animate-pulse rounded-2xl" />
            </div>
          </div>
        </main>
      </>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <>
        <main className="pt-20 min-h-screen">
          <div className="px-4 sm:px-8 md:px-12 py-12 sm:py-16 max-w-md mx-auto text-center">
            <ShoppingCart size={48} className="mx-auto text-border mb-4" />
            <h1 className="font-cormorant text-3xl font-light text-heading mb-2">
              Keranjangmu Kosong
            </h1>
            <p className="break-words text-sm leading-relaxed text-text-muted mb-6">
              Tambahkan parfum dulu sebelum checkout.
            </p>
            <Link
              href="/cart"
              className="inline-flex min-h-11 items-center gap-2 text-sm text-primary no-underline hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <ArrowLeft size={14} /> Kembali ke Keranjang
            </Link>
          </div>
        </main>
      </>
    );
  }

  return (
    <>
      <main className="pt-20 min-h-screen">
        <div className="px-4 sm:px-8 md:px-12 py-16 max-w-4xl mx-auto">
          <Link
            href="/cart"
            className="inline-flex items-center gap-2 text-xs text-text-muted no-underline hover:text-primary transition-colors mb-8"
          >
            <ArrowLeft size={14} /> Kembali ke Keranjang
          </Link>

          <h1 className="font-cormorant text-4xl font-light text-heading mb-8">
            Checkout
          </h1>

          <form id="checkout-form" onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-4">
                <h2 className="font-cormorant text-xl font-light text-heading mb-4">
                  Alamat Pengiriman
                </h2>

                {status === "authenticated" && addressBookStatus === "loading" ? (
                  <p role="status" className="break-words text-sm text-text-muted">Memuat alamat tersimpan…</p>
                ) : (
                  <>
                    {addressBookError && <p role="alert" className="break-words text-sm text-danger">{addressBookError}</p>}
                    {status === "authenticated" && addressBookStatus === "ready" && savedAddresses.length > 0 && (
                      <div className="min-w-0">
                        <label htmlFor="saved-address" className="mb-1.5 block text-sm font-medium text-text-main">Pilih alamat</label>
                        <select
                          id="saved-address"
                          value={addressChoice}
                          onChange={(event) => chooseShippingAddress(event.target.value)}
                          className="min-h-11 w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-text-main focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                        >
                          <option value="new">Alamat baru</option>
                          {savedAddresses.map((address) => (
                            <option key={address.id} value={address.id} disabled={!destinationFromAddress(address)}>
                              {address.label}{address.isDefault ? " · Utama" : ""}{destinationFromAddress(address) ? "" : " · Lengkapi tujuan di profil"}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {selectedSavedAddress ? (
                      <div className="min-w-0 space-y-1 rounded-xl border border-border bg-surface px-4 py-3 text-sm">
                        <p className="break-words font-medium text-heading">{selectedSavedAddress.recipientName} · {selectedSavedAddress.recipientPhone}</p>
                        <p className="whitespace-pre-wrap break-words text-text-main">{selectedSavedAddress.detailAddress}</p>
                        <p className="break-words text-text-muted">{selectedSavedAddress.districtName}, {selectedSavedAddress.cityName}, {selectedSavedAddress.provinceName} {selectedSavedAddress.postalCode}</p>
                      </div>
                    ) : (
                      <>
                        {addressBookStatus === "ready" && savedAddresses.length === 0 && (
                          <p className="break-words text-sm text-text-muted">Belum ada alamat tersimpan. Isi alamat baru untuk pesanan ini.</p>
                        )}
                        <div className="min-w-0">
                          <label htmlFor="recipient-name" className="mb-1.5 block text-sm font-medium text-text-main">Nama penerima</label>
                          <input id="recipient-name" type="text" value={recipientName} onChange={(event) => setRecipientName(event.target.value)} required className="min-h-11 w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-text-main focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary" placeholder="Nama lengkap" />
                        </div>
                        <div className="min-w-0">
                          <label htmlFor="recipient-phone" className="mb-1.5 block text-sm font-medium text-text-main">No. telepon / HP</label>
                          <input id="recipient-phone" type="tel" value={recipientPhone} onChange={(event) => setRecipientPhone(event.target.value)} required pattern="^(\+62|62|0)8[1-9][0-9]{6,10}$" title="Format nomor: 08xxxxxxxxxx atau +628xxxxxxxxxx" className="min-h-11 w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-text-main focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary" placeholder="08xxxxxxxxxx" />
                        </div>
                        <div className="min-w-0">
                          <label htmlFor="full-address" className="mb-1.5 block text-sm font-medium text-text-main">Alamat lengkap</label>
                          <textarea id="full-address" value={fullAddress} onChange={(event) => setFullAddress(event.target.value)} required rows={3} className="min-h-11 w-full min-w-0 resize-none rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-text-main focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary" placeholder="Nama jalan, nomor, gedung, patokan, dsb." />
                        </div>
                        <AddressDestinationSearch
                          id="dest-search"
                          selected={selectedDest}
                          onSearchStart={() => {
                            resetShippingSelection();
                            setSelectedDest(null);
                          }}
                          onChange={(destination) => {
                            setSelectedDest(destination);
                            if (destination) {
                              setProvinceName(destination.province_name);
                              setCityName(destination.city_name);
                              setDistrictName(destination.district_name);
                              setPostalCode(destination.zip_code);
                            }
                          }}
                        />
                        {selectedDest && <p className="break-words text-xs text-text-muted">Tujuan: {selectedDest.label} · {totalWeightGram.toLocaleString("id-ID")} g</p>}
                      </>
                    )}
                  </>
                )}

                <div>
                  <span className="block text-[0.7rem] tracking-[0.12em] uppercase text-text-muted mb-1.5">
                    Kurir
                  </span>
                  <div className="flex gap-2">
                    {COURIERS.map((c) => (
                      <Button
                        key={c.value}
                        variant={courier === c.value ? "primary" : "secondary"}
                        size="sm"
                        type="button"
                        onClick={() => setCourier(c.value)}
                        aria-pressed={courier === c.value}
                        className="flex-1 rounded-xl"
                      >
                        {c.label}
                      </Button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block text-[0.7rem] tracking-[0.12em] uppercase text-text-muted mb-1.5">
                    Layanan
                  </span>
                  {!selectedDest ? (
                    <p className="text-xs text-text-muted italic">Pilih alamat tujuan dulu</p>
                  ) : costLoading ? (
                    <p className="text-xs text-text-muted italic">Menghitung ongkir…</p>
                  ) : costOptions.length === 0 ? (
                    <p className="text-xs text-text-muted italic">Layanan tidak tersedia</p>
                  ) : (
                    <div role="radiogroup" aria-label="Layanan kurir" className="space-y-2">
                      {costOptions.map((o) => (
                        <label
                          key={`${o.service}-${o.cost}-${o.etd}`}
                          className={`grid min-h-11 grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 gap-y-1 rounded-xl border px-4 py-3 text-sm cursor-pointer transition-colors ${
                            selectedService === o.service
                              ? "border-primary text-heading bg-background"
                              : "border-border text-text-muted bg-surface"
                          }`}
                        >
                          <input
                            type="radio"
                            name="shipping-service"
                            value={o.service}
                            checked={selectedService === o.service}
                            onChange={() => setSelectedService(o.service)}
                            className="mt-1 accent-current shrink-0"
                          />
                          <span className="grid min-w-0 gap-1 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-baseline sm:gap-4">
                            <span className="min-w-0 break-words text-heading font-medium">
                              {o.service}
                            </span>
                            <span className="min-w-0 break-words sm:text-right">
                              Rp {Number(o.cost).toLocaleString("id-ID")}
                              <span className="block text-xs text-text-muted sm:inline"> ({o.etd})</span>
                            </span>
                          </span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="min-w-0">
                <h2 className="font-cormorant text-xl font-light text-heading mb-4">
                  Ringkasan Pesanan
                </h2>

                <div className="min-w-0 bg-background border border-border rounded-2xl p-5 space-y-4 mb-6">
                  {cart.items.map((item) => (
                    <div key={item.id} className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 gap-y-2">
                      <div className="w-12 h-12 rounded-lg bg-surface flex items-center justify-center overflow-hidden shrink-0">
                        {isSafeImageSrc(item.parfumImage) ? (
                          <Image src={cldUrl(item.parfumImage, 80)} alt={item.parfumName} width={48} height={48} className="w-full h-full object-cover" />
                        ) : (
                          <span className="text-xl opacity-60">{item.parfumEmoji}</span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="break-words text-sm font-medium leading-snug text-heading">{item.parfumName}</p>
                        <div className="mt-1 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                          <p className="text-xs text-text-muted">{item.quantity}x</p>
                          <p className="shrink-0 break-words text-right text-sm font-medium text-heading">
                            {item.parfumPrice
                              ? `Rp ${(item.parfumPrice * item.quantity).toLocaleString("id-ID")}`
                              : "-"}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="min-w-0 bg-background border border-border rounded-2xl p-5 space-y-3">
                  <div className="grid gap-1 text-sm sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start sm:gap-x-4">
                    <span className="min-w-0 break-words text-text-muted">Subtotal (belum termasuk ongkir)</span>
                    <span className="break-words font-medium text-heading sm:text-right">
                      Rp {cart.subtotal.toLocaleString("id-ID")}
                    </span>
                  </div>
                  <div className="grid gap-1 text-sm sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start sm:gap-x-4">
                    <span className="min-w-0 break-words text-text-muted">Ongkos Kirim</span>
                    {selectedOption ? (
                      <span className="break-words font-medium text-heading sm:text-right">
                        Rp {shippingCost.toLocaleString("id-ID")}
                      </span>
                    ) : (
                      <span className="min-w-0 break-words leading-relaxed text-text-muted italic sm:max-w-56 sm:text-right">
                        Ongkos kirim dihitung otomatis setelah alamat dipilih
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3 border-t border-border pt-3">
                    <span className="min-w-0 break-words text-sm font-medium text-heading">
                      {selectedOption ? "Total" : "Total Sementara"}
                    </span>
                    <span className="break-words text-right font-cormorant text-xl font-semibold text-heading">
                      Rp {grandTotal.toLocaleString("id-ID")}
                    </span>
                  </div>
                </div>

                <div className="min-w-0 bg-background border border-border rounded-2xl p-5 mt-6">
                  <span className="block text-[0.7rem] tracking-[0.12em] uppercase text-text-muted mb-3">
                    Metode Pembayaran
                  </span>
                  <p className="text-sm text-heading">Midtrans (otomatis)</p>
                  <p className="mt-1 break-words text-xs leading-relaxed text-text-muted">
                    Dibayar via Midtrans setelah pesanan dibuat.
                  </p>
                </div>

                {isOverweight && (
                  <p role="alert" className="mt-4 break-words text-sm leading-relaxed text-danger">
                    Berat paket {totalWeightGram.toLocaleString("id-ID")} gram melebihi batas
                    50 kg — bagi menjadi beberapa pesanan dari keranjang (tanpa auto-split).
                  </p>
                )}

                {error && (
                  <p role="alert" className="mt-4 break-words text-sm leading-relaxed text-danger">{error}</p>
                )}

                <Button
                  variant="primary"
                  size="lg"
                  type="submit"
                  form="checkout-form"
                  disabled={submitting || isOverweight || (paymentMethod === "midtrans" && !selectedOption)}
                  isLoading={submitting}
                  aria-label={submitting ? "Memproses pesanan" : undefined}
                  className="hidden md:block w-full text-sm disabled:opacity-50"
                >
                  Buat Pesanan
                </Button>
              </div>
            </div>
          </form>

          <div className="md:hidden sticky bottom-[var(--bottom-chrome-offset)] z-40 -mx-4 sm:-mx-8 px-4 sm:px-8 pt-3 pb-3 bg-background/95 backdrop-blur border-t border-border">
            <div className="flex items-center gap-4">
              <div className="min-w-0">
                <p className="text-[0.7rem] tracking-[0.12em] uppercase text-text-muted">
                  {selectedOption ? "Total" : "Total Sementara"}
                </p>
                <p className="break-words font-cormorant text-xl font-semibold text-heading">
                  Rp {grandTotal.toLocaleString("id-ID")}
                </p>
              </div>
              <Button
                variant="primary"
                size="lg"
                type="submit"
                form="checkout-form"
                disabled={submitting || isOverweight || (paymentMethod === "midtrans" && !selectedOption)}
                isLoading={submitting}
                aria-label={submitting ? "Memproses pesanan" : undefined}
                className="flex-1 text-sm disabled:opacity-50"
              >
                Buat Pesanan
              </Button>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
