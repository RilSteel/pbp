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

type DestinationResult = {
  id: number;
  label: string;
  province_name: string;
  city_name: string;
  district_name: string;
  subdistrict_name: string;
  zip_code: string;
};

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

  const [destQuery, setDestQuery] = useState("");
  const [destResults, setDestResults] = useState<DestinationResult[]>([]);
  const [destLoading, setDestLoading] = useState(false);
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
    const q = destQuery.trim();
    if (selectedDest && q === selectedDest.label) return;
    if (q.length < 3) return;
    const t = setTimeout(async () => {
      setDestLoading(true);
      try {
        const res = await fetch(`/api/shipping/search?q=${encodeURIComponent(q)}`);
        const data = await res.json();
        setDestResults(Array.isArray(data.results) ? data.results : []);
      } catch {
        setDestResults([]);
      } finally {
        setDestLoading(false);
      }
    }, 400);
    return () => clearTimeout(t);
  }, [destQuery, selectedDest]);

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
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": idempotencyKeyRef.current ?? "",
        },
        body: JSON.stringify({
          recipientName: recipientName.trim(),
          recipientPhone: recipientPhone.trim(),
          fullAddress: fullAddress.trim(),
          provinceName: provinceName.trim(),
          cityName: cityName.trim(),
          districtName: districtName.trim(),
          postalCode: postalCode.trim(),
          paymentMethod,
          shippingCost,
          rajaOngkirCityId: selectedDest ? String(selectedDest.id) : undefined,
          destinationId: selectedDest ? String(selectedDest.id) : undefined,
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
        <main className="pt-20 min-h-screen">
          <div className="px-4 sm:px-8 md:px-12 py-16 max-w-4xl mx-auto">
            <div className="h-8 w-48 bg-surface animate-pulse rounded mb-8" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="h-12 bg-surface animate-pulse rounded-xl" />
                ))}
              </div>
              <div className="h-64 bg-surface animate-pulse rounded-2xl" />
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
          <div className="px-4 sm:px-8 md:px-12 py-16 max-w-4xl mx-auto text-center">
            <ShoppingCart size={48} className="mx-auto text-border mb-4" />
            <h1 className="font-cormorant text-3xl font-light text-heading mb-2">
              Keranjangmu Kosong
            </h1>
            <p className="text-sm text-text-muted mb-6">
              Tambahkan parfum dulu sebelum checkout.
            </p>
            <Link
              href="/cart"
              className="inline-flex items-center gap-2 text-sm text-primary no-underline hover:underline"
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

                <div>
                  <label
                    htmlFor="recipient-name"
                    className="block text-[0.7rem] tracking-[0.12em] uppercase text-text-muted mb-1.5"
                  >
                    Nama Penerima
                  </label>
                  <input
                    id="recipient-name"
                    type="text"
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    required
                    className="w-full text-sm text-heading border border-border rounded-xl px-4 py-3 bg-surface focus:outline-none focus:border-primary transition-colors"
                    placeholder="Nama lengkap"
                  />
                </div>

                <div>
                  <label
                    htmlFor="recipient-phone"
                    className="block text-[0.7rem] tracking-[0.12em] uppercase text-text-muted mb-1.5"
                  >
                    No. Telepon / HP
                  </label>
                  <input
                    id="recipient-phone"
                    type="tel"
                    value={recipientPhone}
                    onChange={(e) => setRecipientPhone(e.target.value)}
                    required
                    pattern="^(\+62|62|0)8[1-9][0-9]{6,10}$"
                    title="Format nomor: 08xxxxxxxxxx atau +628xxxxxxxxxx"
                    className="w-full text-sm text-heading border border-border rounded-xl px-4 py-3 bg-surface focus:outline-none focus:border-primary transition-colors"
                    placeholder="08xxxxxxxxxx"
                  />
                </div>

                <div>
                  <label
                    htmlFor="full-address"
                    className="block text-[0.7rem] tracking-[0.12em] uppercase text-text-muted mb-1.5"
                  >
                    Alamat Lengkap
                  </label>
                  <textarea
                    id="full-address"
                    value={fullAddress}
                    onChange={(e) => setFullAddress(e.target.value)}
                    required
                    rows={3}
                    className="w-full text-sm text-heading border border-border rounded-xl px-4 py-3 bg-surface focus:outline-none focus:border-primary transition-colors resize-none"
                    placeholder="Nama jalan, nomor, gedung, patokan, dsb."
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="province-name"
                      className="block text-[0.7rem] tracking-[0.12em] uppercase text-text-muted mb-1.5"
                    >
                      Provinsi
                    </label>
                    <input
                      id="province-name"
                      type="text"
                      value={provinceName}
                      onChange={(e) => setProvinceName(e.target.value)}
                      required
                      className="w-full text-sm text-heading border border-border rounded-xl px-4 py-3 bg-surface focus:outline-none focus:border-primary transition-colors"
                      placeholder="Jawa Barat"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="city-name"
                      className="block text-[0.7rem] tracking-[0.12em] uppercase text-text-muted mb-1.5"
                    >
                      Kota
                    </label>
                    <input
                      id="city-name"
                      type="text"
                      value={cityName}
                      onChange={(e) => setCityName(e.target.value)}
                      required
                      className="w-full text-sm text-heading border border-border rounded-xl px-4 py-3 bg-surface focus:outline-none focus:border-primary transition-colors"
                      placeholder="Bandung"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="district-name"
                      className="block text-[0.7rem] tracking-[0.12em] uppercase text-text-muted mb-1.5"
                    >
                      Kecamatan
                    </label>
                    <input
                      id="district-name"
                      type="text"
                      value={districtName}
                      onChange={(e) => setDistrictName(e.target.value)}
                      required
                      className="w-full text-sm text-heading border border-border rounded-xl px-4 py-3 bg-surface focus:outline-none focus:border-primary transition-colors"
                      placeholder="Cicendo"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="postal-code"
                      className="block text-[0.7rem] tracking-[0.12em] uppercase text-text-muted mb-1.5"
                    >
                      Kode Pos
                    </label>
                    <input
                      id="postal-code"
                      type="text"
                      value={postalCode}
                      onChange={(e) => setPostalCode(e.target.value)}
                      required
                      pattern="^[0-9]{5}$"
                      title="Kode pos 5 digit angka"
                      className="w-full text-sm text-heading border border-border rounded-xl px-4 py-3 bg-surface focus:outline-none focus:border-primary transition-colors"
                      placeholder="40171"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="dest-search"
                    className="block text-[0.7rem] tracking-[0.12em] uppercase text-text-muted mb-1.5"
                  >
                    Cari Kecamatan Tujuan
                  </label>
                  <input
                    id="dest-search"
                    type="text"
                    value={selectedDest ? selectedDest.label : destQuery}
                    onChange={(e) => {
                      const v = e.target.value;
                      setSelectedDest(null);
                      setDestQuery(v);
                      if (v.trim().length < 3) setDestResults([]);
                      setCostOptions([]);
                      setSelectedService("");
                    }}
                    className="w-full text-sm text-heading border border-border rounded-xl px-4 py-3 bg-surface focus:outline-none focus:border-primary transition-colors"
                    placeholder="Ketik min. 3 huruf, mis. Cicendo"
                    autoComplete="off"
                  />
                  {destLoading && (
                    <p className="text-xs text-text-muted mt-1">Mencari alamat…</p>
                  )}
                  {!selectedDest && destResults.length > 0 && (
                    <ul className="mt-1 border border-border rounded-xl overflow-hidden bg-surface max-h-48 overflow-y-auto">
                      {destResults.map((d) => (
                        <li key={d.id}>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedDest(d);
                              setDestQuery(d.label);
                              setDestResults([]);
                            }}
                            className="w-full text-left text-sm px-4 py-2.5 hover:bg-background transition-colors"
                          >
                            {d.label}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                  {selectedDest && (
                    <p className="text-xs text-text-muted mt-1">
                      Tujuan: {selectedDest.label} · {totalWeightGram.toLocaleString("id-ID")} g
                    </p>
                  )}
                </div>

                <div>
                  <span className="block text-[0.7rem] tracking-[0.12em] uppercase text-text-muted mb-1.5">
                    Kurir
                  </span>
                  <div className="flex gap-2">
                    {COURIERS.map((c) => (
                      <button
                        key={c.value}
                        type="button"
                        onClick={() => setCourier(c.value)}
                        aria-pressed={courier === c.value}
                        className={`flex-1 text-sm border rounded-xl px-4 py-2.5 transition-colors ${
                          courier === c.value
                            ? "border-primary text-heading bg-background"
                            : "border-border text-text-muted bg-surface"
                        }`}
                      >
                        {c.label}
                      </button>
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
                          className={`flex items-center gap-3 text-sm border rounded-xl px-4 py-2.5 cursor-pointer transition-colors ${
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
                            className="accent-current shrink-0"
                          />
                          <span className="text-heading font-medium">{o.service}</span>
                          <span className="ml-auto">
                            Rp {Number(o.cost).toLocaleString("id-ID")} ({o.etd})
                          </span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div>
                <h2 className="font-cormorant text-xl font-light text-heading mb-4">
                  Ringkasan Pesanan
                </h2>

                <div className="bg-background border border-border rounded-2xl p-5 space-y-4 mb-6">
                  {cart.items.map((item) => (
                    <div key={item.id} className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-lg bg-surface flex items-center justify-center overflow-hidden shrink-0">
                        {isSafeImageSrc(item.parfumImage) ? (
                          <Image src={cldUrl(item.parfumImage, 80)} alt={item.parfumName} width={48} height={48} className="w-full h-full object-cover" />
                        ) : (
                          <span className="text-xl opacity-60">{item.parfumEmoji}</span>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-heading truncate">{item.parfumName}</p>
                        <p className="text-xs text-text-muted">{item.quantity}x</p>
                      </div>
                      <p className="text-sm font-medium text-heading">
                        {item.parfumPrice
                          ? `Rp ${(item.parfumPrice * item.quantity).toLocaleString("id-ID")}`
                          : "-"}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="bg-background border border-border rounded-2xl p-5 space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-text-muted">Subtotal (belum termasuk ongkir)</span>
                    <span className="font-medium text-heading">
                      Rp {cart.subtotal.toLocaleString("id-ID")}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-text-muted">Ongkos Kirim</span>
                    {selectedOption ? (
                      <span className="font-medium text-heading">
                        Rp {shippingCost.toLocaleString("id-ID")}
                      </span>
                    ) : (
                      <span className="text-text-muted italic">
                        Ongkos kirim dihitung otomatis setelah alamat dipilih
                      </span>
                    )}
                  </div>
                  <div className="border-t border-border pt-3 flex justify-between">
                    <span className="text-sm font-medium text-heading">
                      {selectedOption ? "Total" : "Total Sementara"}
                    </span>
                    <span className="font-cormorant text-xl font-semibold text-heading">
                      Rp {grandTotal.toLocaleString("id-ID")}
                    </span>
                  </div>
                </div>

                <div className="bg-background border border-border rounded-2xl p-5 mt-6">
                  <span className="block text-[0.7rem] tracking-[0.12em] uppercase text-text-muted mb-3">
                    Metode Pembayaran
                  </span>
                  <p className="text-sm text-heading">Midtrans (otomatis)</p>
                  <p className="text-xs text-text-muted mt-1">
                    Dibayar via Midtrans setelah pesanan dibuat.
                  </p>
                </div>

                {isOverweight && (
                  <p role="alert" className="text-sm text-danger mt-4">
                    Berat paket {totalWeightGram.toLocaleString("id-ID")} gram melebihi batas
                    50 kg — bagi menjadi beberapa pesanan dari keranjang (tanpa auto-split).
                  </p>
                )}

                {error && (
                  <p role="alert" className="text-sm text-danger mt-4">{error}</p>
                )}

                <Button
                  variant="primary"
                  size="lg"
                  type="submit"
                  form="checkout-form"
                  disabled={submitting || isOverweight || (paymentMethod === "midtrans" && !selectedOption)}
                  className="hidden md:block w-full text-sm disabled:opacity-50"
                >
                  {submitting ? "Memproses..." : "Buat Pesanan"}
                </Button>
              </div>
            </div>
          </form>

          <div className="md:hidden sticky bottom-[60px] z-40 -mx-4 sm:-mx-8 px-4 sm:px-8 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] bg-background/95 backdrop-blur border-t border-border">
            <div className="flex items-center gap-4">
              <div className="shrink-0">
                <p className="text-[0.7rem] tracking-[0.12em] uppercase text-text-muted">
                  {selectedOption ? "Total" : "Total Sementara"}
                </p>
                <p className="font-cormorant text-xl font-semibold text-heading">
                  Rp {grandTotal.toLocaleString("id-ID")}
                </p>
              </div>
              <Button
                variant="primary"
                size="lg"
                type="submit"
                form="checkout-form"
                disabled={submitting || isOverweight || (paymentMethod === "midtrans" && !selectedOption)}
                className="flex-1 text-sm disabled:opacity-50"
              >
                {submitting ? "Memproses..." : "Buat Pesanan"}
              </Button>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
