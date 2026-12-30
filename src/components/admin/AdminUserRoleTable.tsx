"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import RoleChangeDialog from "@/components/admin/RoleChangeDialog";
import { formatIndonesianDate } from "@/lib/format";

export type AdminUserListItem = {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
  reviewCount: number;
  createdAt: string;
};

type ManagedRole = "user" | "admin" | "owner";
type PendingChange = { user: AdminUserListItem; role: ManagedRole };

const roleLabel: Record<ManagedRole, string> = {
  user: "Pengguna",
  admin: "Admin",
  owner: "Pemilik",
};

export default function AdminUserRoleTable({
  users,
  currentUserId,
  query,
}: {
  users: AdminUserListItem[];
  currentUserId: string;
  query: string;
}) {
  const router = useRouter();
  const [pendingChange, setPendingChange] = useState<PendingChange | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  function cancelChange() {
    if (isSaving) return;
    setPendingChange(null);
    setError("");
  }

  async function confirmChange() {
    if (!pendingChange || isSaving) return;
    setSuccess("");
    setIsSaving(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/users/${encodeURIComponent(pendingChange.user.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: pendingChange.role }),
      });
      const result = await response.json().catch(() => ({})) as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Gagal mengubah role pengguna.");
      setSuccess(`Role ${pendingChange.user.name ?? pendingChange.user.email ?? "pengguna"} diubah menjadi ${roleLabel[pendingChange.role]}.`);
      setPendingChange(null);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal mengubah role pengguna.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <>
{success && (
  <p role="status" className="rounded-xl border border-success/40 bg-success/10 px-4 py-3 text-sm text-heading">{success}</p>
)}
<ul className="space-y-3 md:hidden">
  {users.length === 0 && (
    <li className="rounded-2xl border border-border bg-background p-4 text-sm text-text-muted">
      {query ? "Pengguna dengan nama atau email itu tidak ditemukan." : "Belum ada pengguna."}
    </li>
  )}
  {users.map((user) => {
    const isCurrentUser = user.id === currentUserId;
    const selectedRole = (["user", "admin", "owner"] as const).includes(user.role as ManagedRole)
      ? user.role as ManagedRole
      : "user";
    return (
      <li key={user.id} className="rounded-2xl border border-border bg-background p-4 space-y-3">
        <div className="min-w-0">
          <Link href={`/user/${user.id}`} className="font-medium text-heading break-words no-underline hover:text-primary">
            {user.name ?? "Tanpa nama"}
          </Link>
          {isCurrentUser && <span className="ml-2 text-xs text-text-muted">Akun Anda</span>}
          <p className="text-xs text-text-muted break-all">{user.email ?? "Tidak ada email"}</p>
          <p className="text-xs text-text-muted">{user.reviewCount} review · Bergabung {formatIndonesianDate(user.createdAt)}</p>
        </div>
        <div className="border-t border-border pt-3">
          <label className="block text-xs text-text-muted mb-1" htmlFor={`role-card-${user.id}`}>Role</label>
          <select
            id={`role-card-${user.id}`}
            value={selectedRole}
            disabled={isCurrentUser || isSaving}
            title={isCurrentUser ? "Role akun sendiri tidak dapat diubah." : undefined}
            onChange={(event) => {
              setError("");
              setPendingChange({ user, role: event.target.value as ManagedRole });
            }}
            className="w-full min-h-11 rounded-lg border border-border bg-background px-3 py-2 text-sm text-heading focus:outline-none focus:ring-2 focus:ring-primary"
          >
            {Object.entries(roleLabel).map(([role, label]) => (
              <option key={role} value={role}>{label}</option>
            ))}
          </select>
        </div>
      </li>
    );
  })}
</ul>
      <div className="hidden md:block overflow-x-auto rounded-2xl border border-border bg-background">
        <table className="w-full min-w-[760px] text-sm">
          <thead>
            <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-text-muted">
              <th className="px-5 py-3">Nama</th>
              <th className="px-5 py-3">Email</th>
              <th className="px-5 py-3">Role</th>
              <th className="px-5 py-3">Review</th>
              <th className="px-5 py-3">Bergabung</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => {
              const isCurrentUser = user.id === currentUserId;
              const selectedRole = (["user", "admin", "owner"] as const).includes(user.role as ManagedRole)
                ? user.role as ManagedRole
                : "user";
              return (
                <tr key={user.id} className="border-b border-border last:border-0">
                  <td className="px-5 py-3">
                    <Link href={`/user/${user.id}`} className="font-medium text-heading no-underline hover:text-primary">
                      {user.name ?? "Tanpa nama"}
                    </Link>
                    {isCurrentUser && <span className="ml-2 text-xs text-text-muted">Akun Anda</span>}
                  </td>
                  <td className="px-5 py-3 text-text-muted">{user.email ?? "Tidak ada email"}</td>
                  <td className="px-5 py-3">
                    <label className="sr-only" htmlFor={`role-${user.id}`}>Role {user.name ?? user.email ?? "pengguna"}</label>
                    <select
                      id={`role-${user.id}`}
                      value={selectedRole}
                      disabled={isCurrentUser || isSaving}
                      title={isCurrentUser ? "Role akun sendiri tidak dapat diubah." : undefined}
                      onChange={(event) => {
                        setError("");
                        setPendingChange({ user, role: event.target.value as ManagedRole });
                      }}
                      className="min-h-11 rounded-lg border border-border bg-background px-3 py-2 text-sm text-heading focus:outline-none focus:ring-2 focus:ring-primary"
                    >
                      {Object.entries(roleLabel).map(([role, label]) => (
                        <option key={role} value={role}>{label}</option>
                      ))}
                    </select>
                  </td>
                  <td className="px-5 py-3 text-text-muted">{user.reviewCount}</td>
                  <td className="px-5 py-3 text-xs text-text-muted">{formatIndonesianDate(user.createdAt)}</td>
                </tr>
              );
            })}
            {users.length === 0 && (
              <tr>
                <td colSpan={5} className="px-5 py-8 text-center text-text-muted">
                  {query ? "Pengguna dengan nama atau email itu tidak ditemukan." : "Belum ada pengguna."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <RoleChangeDialog
        open={pendingChange !== null}
        targetName={pendingChange?.user.name ?? "Tanpa nama"}
        targetEmail={pendingChange?.user.email ?? "Tidak ada email"}
        currentRole={pendingChange?.user.role ?? "user"}
        nextRole={pendingChange?.role ?? "user"}
        isLoading={isSaving}
        error={error}
        onCancel={cancelChange}
        onConfirm={confirmChange}
      />
    </>
  );
}
