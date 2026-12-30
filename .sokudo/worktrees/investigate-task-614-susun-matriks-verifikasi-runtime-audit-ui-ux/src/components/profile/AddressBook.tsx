"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Button from "@/components/ui/Button";
import AddressForm, { type AddressCreateInput, type AddressUpdateInput } from "@/components/profile/AddressForm";
import type { AddressDTO } from "@/lib/address-service";

type Status = "loading" | "ready" | "error" | "unauthorized";
type FormMode = { kind: "create" } | { kind: "edit"; address: AddressDTO } | null;

function isAddress(value: unknown): value is AddressDTO {
  if (!value || typeof value !== "object") return false;
  const item = value as Record<string, unknown>;
  return ["id", "label", "recipientName", "recipientPhone", "detailAddress", "provinceCity", "provinceName", "cityName", "districtName", "postalCode", "createdAt", "updatedAt"].every((key) => typeof item[key] === "string")
    && (item.destinationId === null || typeof item.destinationId === "string")
    && typeof item.isDefault === "boolean";
}

async function readResponse(response: Response): Promise<AddressDTO[]> {
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const error = body && typeof body === "object" && "error" in body && typeof body.error === "string"
      ? body.error : "Gagal memproses alamat. Coba lagi.";
    throw new Error(error);
  }
  if (!body || typeof body !== "object" || !("addresses" in body) || !Array.isArray(body.addresses) || !body.addresses.every(isAddress)) {
    throw new Error("Respons alamat tidak valid. Coba lagi.");
  }
  return body.addresses;
}

class AddressDeleteError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = "AddressDeleteError";
  }
}

export async function deleteAddressAfterConfirmation(
  addressId: string,
  confirmDeletion: () => boolean,
  fetcher: typeof fetch = fetch,
  signal?: AbortSignal,
): Promise<AddressDTO[] | null> {
  if (!confirmDeletion()) return null;
  const response = await fetcher(`/api/profile/addresses/${encodeURIComponent(addressId)}`, {
    method: "DELETE",
    cache: "no-store",
    credentials: "same-origin",
    signal,
  });
  if (response.status === 401) {
    const body: unknown = await response.json().catch(() => null);
    const message = body && typeof body === "object" && "error" in body && typeof body.error === "string"
      ? body.error : "Sesi berakhir. Masuk lagi untuk mengelola alamat.";
    throw new AddressDeleteError(message, 401);
  }
  const next = await readResponse(response);
  if (response.status !== 200) throw new Error("Respons penghapusan alamat tidak valid. Muat ulang daftar.");
  return next;
}

export default function AddressBook() {
  const [status, setStatus] = useState<Status>("loading");
  const [addresses, setAddresses] = useState<AddressDTO[]>([]);
  const [formMode, setFormMode] = useState<FormMode>(null);
  const [pending, setPending] = useState(false);
  const [pendingDefaultId, setPendingDefaultId] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [getError, setGetError] = useState("");
  const [mutationError, setMutationError] = useState("");
  const [notice, setNotice] = useState("");
  const requestVersion = useRef(0);
  const getController = useRef<AbortController | null>(null);
  const mutationController = useRef<AbortController | null>(null);
  const pendingRef = useRef(false);
  const addButton = useRef<HTMLButtonElement>(null);
  const feedback = useRef<HTMLParagraphElement>(null);

  const loadAddresses = useCallback(async () => {
    if (pendingRef.current) return;
    const version = ++requestVersion.current;
    getController.current?.abort();
    const controller = new AbortController();
    getController.current = controller;
    setStatus("loading");
    setGetError("");
    try {
      const response = await fetch("/api/profile/addresses", {
        cache: "no-store", credentials: "same-origin", signal: controller.signal,
      });
      if (controller.signal.aborted || version !== requestVersion.current) return;
      if (response.status === 401) {
        setAddresses([]);
        setFormMode(null);
        setMutationError("");
        setNotice("");
        setStatus("unauthorized");
        return;
      }
      const next = await readResponse(response);
      if (controller.signal.aborted || version !== requestVersion.current) return;
      setAddresses(next);
      setStatus("ready");
    } catch (error) {
      if (controller.signal.aborted || version !== requestVersion.current) return;
      setGetError(error instanceof Error ? error.message : "Gagal memuat alamat. Coba lagi.");
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    queueMicrotask(() => { if (mounted) void loadAddresses(); });
    return () => {
      mounted = false;
      getController.current?.abort();
      mutationController.current?.abort();
    };
  }, [loadAddresses]);

  useEffect(() => {
    if (notice) feedback.current?.focus();
  }, [notice]);

  async function createAddress(input: AddressCreateInput) {
    if (pendingRef.current || status !== "ready" || addresses.length >= 3 || formMode?.kind !== "create") return;
    pendingRef.current = true;
    ++requestVersion.current;
    getController.current?.abort();
    const controller = new AbortController();
    mutationController.current = controller;
    setPending(true);
    setMutationError("");
    setNotice("");
    try {
      const response = await fetch("/api/profile/addresses", {
        method: "POST", cache: "no-store", credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input), signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      if (response.status === 401) {
        setAddresses([]);
        setFormMode(null);
        setMutationError("");
        setStatus("unauthorized");
        return;
      }
      const next = await readResponse(response);
      if (controller.signal.aborted) return;
      if (response.status !== 201) throw new Error("Respons penyimpanan alamat tidak valid. Coba muat ulang.");
      setAddresses(next);
      setStatus("ready");
      setFormMode(null);
      setNotice("Alamat berhasil disimpan.");
    } catch (error) {
      if (controller.signal.aborted) return;
      setMutationError(error instanceof Error ? error.message : "Gagal menyimpan alamat. Coba lagi.");
    } finally {
      pendingRef.current = false;
      setPending(false);
    }
  }

  async function updateAddress(input: AddressUpdateInput, address: AddressDTO) {
    if (pendingRef.current || status !== "ready" || formMode?.kind !== "edit" || formMode.address.id !== address.id) return;
    pendingRef.current = true;
    ++requestVersion.current;
    getController.current?.abort();
    const controller = new AbortController();
    mutationController.current = controller;
    setPending(true);
    setMutationError("");
    setNotice("");
    try {
      const response = await fetch(`/api/profile/addresses/${encodeURIComponent(address.id)}`, {
        method: "PATCH", cache: "no-store", credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input), signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      if (response.status === 401) {
        setAddresses([]);
        setFormMode(null);
        setMutationError("");
        setStatus("unauthorized");
        return;
      }
      const next = await readResponse(response);
      if (controller.signal.aborted) return;
      if (response.status !== 200) throw new Error("Respons pembaruan alamat tidak valid. Coba muat ulang daftar.");
      setAddresses(next);
      setStatus("ready");
      setFormMode(null);
      setNotice("Perubahan alamat berhasil disimpan.");
    } catch (error) {
      if (controller.signal.aborted) return;
      setMutationError(error instanceof Error ? error.message : "Gagal memperbarui alamat. Coba lagi.");
    } finally {
      pendingRef.current = false;
      setPending(false);
    }
  }

  async function setDefaultAddress(address: AddressDTO) {
    if (pendingRef.current || status !== "ready" || formMode || address.isDefault) return;
    pendingRef.current = true;
    ++requestVersion.current;
    getController.current?.abort();
    const controller = new AbortController();
    mutationController.current = controller;
    setPending(true);
    setPendingDefaultId(address.id);
    setMutationError("");
    setNotice("");
    try {
      const response = await fetch(`/api/profile/addresses/${encodeURIComponent(address.id)}/default`, {
        method: "PATCH", cache: "no-store", credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}), signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      if (response.status === 401) {
        setAddresses([]);
        setFormMode(null);
        setMutationError("");
        setNotice("");
        setStatus("unauthorized");
        return;
      }
      const next = await readResponse(response);
      if (controller.signal.aborted) return;
      if (response.status !== 200) throw new Error("Respons pemilihan alamat tidak valid. Muat ulang daftar.");
      setAddresses(next);
      setNotice(`${address.label} sekarang menjadi alamat utama.`);
    } catch (error) {
      if (controller.signal.aborted) return;
      setMutationError(error instanceof Error ? error.message : "Gagal memilih alamat utama. Coba lagi.");
    } finally {
      pendingRef.current = false;
      setPending(false);
      setPendingDefaultId(null);
    }
  }

  async function deleteAddress(address: AddressDTO) {
    if (pendingRef.current || status !== "ready" || formMode) return;
    pendingRef.current = true;
    ++requestVersion.current;
    getController.current?.abort();
    const controller = new AbortController();
    mutationController.current = controller;
    setPending(true);
    setPendingDeleteId(address.id);
    setMutationError("");
    setNotice("");
    try {
      const next = await deleteAddressAfterConfirmation(
        address.id,
        () => window.confirm(`Hapus alamat “${address.label}” beserta datanya?`),
        fetch,
        controller.signal,
      );
      if (controller.signal.aborted || next === null) return;
      setAddresses(next);
      setStatus("ready");
      setNotice(`Alamat ${address.label} berhasil dihapus.`);
    } catch (error) {
      if (controller.signal.aborted) return;
      if (error instanceof AddressDeleteError && error.status === 401) {
        setAddresses([]);
        setFormMode(null);
        setMutationError("");
        setNotice("");
        setStatus("unauthorized");
        return;
      }
      setMutationError(error instanceof Error ? error.message : "Gagal menghapus alamat. Coba lagi.");
    } finally {
      pendingRef.current = false;
      setPending(false);
      setPendingDeleteId(null);
    }
  }

  function cancelForm() {
    if (pendingRef.current) return;
    const targetId = formMode?.kind === "edit" ? `edit-address-${formMode.address.id}` : null;
    setFormMode(null);
    setMutationError("");
    requestAnimationFrame(() => {
      const target = targetId ? document.getElementById(targetId) : addButton.current;
      if (target instanceof HTMLElement && !target.hasAttribute("disabled")) target.focus();
      else document.getElementById("address-book-heading")?.focus();
    });
  }

  const atLimit = addresses.length >= 3;

  return (
    <section aria-labelledby="address-book-heading" className="mt-12 border-t border-border pt-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="address-book-heading" tabIndex={-1} className="font-cormorant text-3xl font-light text-heading focus-visible:outline-2 focus-visible:outline-primary">Alamat tersimpan</h2>
          <p className="mt-1 text-sm text-text-muted">Simpan hingga tiga alamat untuk pesanan berikutnya.</p>
        </div>
        {status === "ready" && formMode?.kind !== "create" && (
          <Button ref={addButton} type="button" disabled={atLimit || pending} onClick={() => {
            setNotice(""); setMutationError(""); setFormMode({ kind: "create" });
            requestAnimationFrame(() => document.getElementById("address-form-heading")?.focus());
          }}>
            Tambah alamat
          </Button>
        )}
      </div>

      {status === "loading" && <p role="status" className="mt-6 text-sm text-text-muted">Memuat alamat...</p>}
      {status === "unauthorized" && (
        <div className="mt-6 space-y-4 rounded-2xl border border-border bg-surface p-5">
          <p role="alert" className="text-sm text-text-main">Sesi berakhir. Masuk lagi untuk melihat alamat.</p>
          <Button asChild><Link href="/login?callbackUrl=/profile">Masuk lagi</Link></Button>
        </div>
      )}
      {status === "error" && (
        <div className="mt-6 space-y-4 rounded-2xl border border-border bg-surface p-5">
          <p role="alert" className="text-sm text-danger">{getError}</p>
          <Button type="button" variant="secondary" onClick={() => void loadAddresses()}>Coba lagi</Button>
        </div>
      )}
      {status === "ready" && (
        <>
          {notice && <p ref={feedback} tabIndex={-1} role="status" className="mt-5 rounded-lg border border-border bg-surface-soft p-3 text-sm text-text-main focus-visible:outline-2 focus-visible:outline-primary">{notice}</p>}
          {mutationError && !formMode && (
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <p role="alert" className="text-sm text-danger">{mutationError} Daftar terakhir tetap ditampilkan.</p>
              <Button type="button" variant="secondary" disabled={pending} onClick={() => {
                setMutationError("");
                void loadAddresses();
              }}>Muat ulang daftar</Button>
            </div>
          )}
          {formMode && addresses.some((address) => !address.isDefault) && (
            <p className="mt-5 text-sm text-text-muted">Simpan atau batalkan formulir sebelum mengganti alamat utama.</p>
          )}
          {pendingDefaultId && <p role="status" className="mt-5 text-sm text-text-muted">Memilih alamat utama...</p>}
          {addresses.length === 0 ? (
            <p className="mt-6 rounded-2xl border border-border bg-surface p-5 text-sm text-text-muted">Belum ada alamat tersimpan. Tambahkan alamat pertama kamu.</p>
          ) : (
            <ol className="mt-6 divide-y divide-border rounded-2xl border border-border bg-surface">
              {addresses.map((address, index) => (
                <li key={address.id} className="min-w-0 p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-medium text-heading break-words">{address.label}</h3>
                    {address.isDefault && <span className="rounded-full border border-primary px-2.5 py-0.5 text-xs font-medium text-primary">Utama</span>}
                  </div>
                  <p className="mt-3 text-sm font-medium text-text-main break-words">{address.recipientName} · {address.recipientPhone}</p>
                  <p className="mt-1 text-sm text-text-main whitespace-pre-wrap break-words">{address.detailAddress}</p>
                  <p className="mt-1 text-sm text-text-muted break-words">{address.districtName}, {address.cityName}, {address.provinceName} {address.postalCode}</p>
                  {address.destinationId === null && <p className="mt-2 text-xs text-text-muted">Tujuan ongkir dilengkapi saat checkout.</p>}
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button
                      id={`edit-address-${address.id}`} type="button" variant="secondary" size="sm"
                      className="min-h-11" disabled={pending}
                      onClick={() => {
                        setNotice(""); setMutationError(""); setFormMode({ kind: "edit", address });
                        requestAnimationFrame(() => document.getElementById("address-form-heading")?.focus());
                      }}
                    >
                      Edit alamat {address.label}
                    </Button>
                    {!address.isDefault && (
                      <Button type="button" variant="secondary" size="sm" className="min-h-11"
                        aria-label={`Jadikan utama alamat ${index + 1}: ${address.label}, penerima ${address.recipientName}`}
                        disabled={pending || formMode !== null}
                        isLoading={pendingDefaultId === address.id}
                        onClick={() => void setDefaultAddress(address)}>
                        Jadikan utama
                      </Button>
                    )}
                    <Button
                      type="button" variant="danger" size="sm" className="min-h-11"
                      aria-label={`Hapus alamat ${index + 1}: ${address.label}, penerima ${address.recipientName}`}
                      disabled={pending || formMode !== null}
                      isLoading={pendingDeleteId === address.id}
                      onClick={() => void deleteAddress(address)}
                    >
                      Hapus alamat
                    </Button>
                  </div>
                </li>
              ))}
            </ol>
          )}
          {atLimit && <p className="mt-3 text-sm text-text-muted">Batas tiga alamat tercapai. Alamat baru belum bisa ditambahkan.</p>}
        </>
      )}

      {formMode && status !== "unauthorized" && (
        <div className="mt-6 rounded-2xl border border-border bg-surface px-5 pb-5">
          {mutationError && (
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <p role="alert" className="text-sm text-danger">{mutationError} Isian tetap tersimpan. Muat ulang daftar atau coba simpan lagi.</p>
              <Button type="button" variant="secondary" disabled={pending} onClick={() => void loadAddresses()}>Muat ulang daftar</Button>
            </div>
          )}
          {formMode.kind === "create" && atLimit && <p role="status" className="mt-5 text-sm text-text-muted">Batas tiga alamat tercapai. Isian kamu tetap ada sampai kamu membatalkan.</p>}
          {formMode.kind === "create" ? (
            <AddressForm key="create" mode="create" pending={pending} blocked={status !== "ready" || atLimit}
              onSubmit={createAddress} onCancel={cancelForm} />
          ) : (
            <AddressForm key={`edit-${formMode.address.id}`} mode="edit" address={formMode.address}
              pending={pending} blocked={status !== "ready"}
              onSubmit={(input) => updateAddress(input, formMode.address)} onCancel={cancelForm} />
          )}
        </div>
      )}
    </section>
  );
}
