"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { api, ApiError } from "@/lib/api-client";
import { cn } from "@/lib/utils";

type AdminUser = {
  id: number;
  universityId: string;
  name: string;
  role: "STUDENT" | "PROFESSOR" | "ADMIN";
  vehicleNumber: string | null;
  paymentStatus: boolean;
  isBlocked: boolean;
};

type AdminReservation = {
  id: number;
  parkingId: string;
  startTime: string;
  endTime: string;
  status: "PENDING" | "ACTIVE" | "COMPLETED" | "CANCELLED";
  user: { id: number; universityId: string; name: string; role: string };
};

type Tab = "reservations" | "users";

export default function AdminPage() {
  const [tab, setTab] = useState<Tab>("reservations");

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Admin</h1>

      <div className="flex rounded-xl bg-slate-100 p-1 text-sm">
        {(["reservations", "users"] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cn(
              "flex-1 py-2 rounded-lg font-medium capitalize",
              tab === t ? "bg-white shadow-sm" : "text-slate-600",
            )}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "reservations" ? <ReservationsTab /> : <UsersTab />}
    </div>
  );
}

function ReservationsTab() {
  const { data, isLoading } = useQuery({
    queryKey: ["admin-reservations"],
    queryFn: () =>
      api.get<{ reservations: AdminReservation[] }>(
        "/api/admin/reservations",
      ),
  });

  if (isLoading) return <p className="text-slate-500">Loading…</p>;

  return (
    <ul className="space-y-3">
      {data!.reservations.map((r) => (
        <li
          key={r.id}
          className="rounded-2xl bg-white border border-slate-200 p-4 space-y-1"
        >
          <div className="flex items-center justify-between">
            <div className="font-semibold text-lg">{r.parkingId}</div>
            <span className="text-xs uppercase text-slate-500">
              {r.status.toLowerCase()}
            </span>
          </div>
          <div className="text-sm text-slate-700">
            {r.user.name}{" "}
            <span className="text-slate-500">({r.user.universityId})</span>
          </div>
          <div className="text-xs text-slate-500">
            {new Date(r.startTime).toLocaleString()} →{" "}
            {new Date(r.endTime).toLocaleString()}
          </div>
        </li>
      ))}
      {data!.reservations.length === 0 && (
        <p className="text-slate-500 text-sm">No reservations yet.</p>
      )}
    </ul>
  );
}

function UsersTab() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["admin-users"],
    queryFn: () => api.get<{ users: AdminUser[] }>("/api/admin/users"),
  });

  const patchMut = useMutation({
    mutationFn: (args: {
      id: number;
      body: { paymentStatus?: boolean; isBlocked?: boolean };
    }) => api.patch(`/api/admin/users/${args.id}`, args.body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-users"] });
    },
  });

  if (isLoading) return <p className="text-slate-500">Loading…</p>;

  return (
    <ul className="space-y-3">
      {data!.users.map((u) => (
        <li
          key={u.id}
          className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="font-semibold">{u.name}</div>
              <div className="text-xs text-slate-500">
                {u.universityId} · {u.role.toLowerCase()}
              </div>
              <div className="text-xs text-slate-500">
                Vehicle: {u.vehicleNumber ?? "—"}
              </div>
            </div>
            {u.role === "ADMIN" && (
              <span className="text-xs rounded-full bg-slate-900 text-white px-2 py-1">
                admin
              </span>
            )}
          </div>
          <div className="flex gap-2 pt-1">
            <button
              disabled={patchMut.isPending || u.role === "ADMIN"}
              onClick={() =>
                patchMut.mutate({
                  id: u.id,
                  body: { paymentStatus: !u.paymentStatus },
                })
              }
              className={cn(
                "flex-1 rounded-lg border py-2 text-sm font-medium disabled:opacity-60",
                u.paymentStatus
                  ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                  : "border-slate-300 bg-white text-slate-700",
              )}
            >
              {u.paymentStatus ? "✓ Paid" : "Mark paid"}
            </button>
            <button
              disabled={patchMut.isPending || u.role === "ADMIN"}
              onClick={() =>
                patchMut.mutate({
                  id: u.id,
                  body: { isBlocked: !u.isBlocked },
                })
              }
              className={cn(
                "flex-1 rounded-lg border py-2 text-sm font-medium disabled:opacity-60",
                u.isBlocked
                  ? "border-red-300 bg-red-50 text-red-700"
                  : "border-slate-300 bg-white text-slate-700",
              )}
            >
              {u.isBlocked ? "Blocked" : "Block"}
            </button>
          </div>
        </li>
      ))}
      {patchMut.isError && (
        <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">
          {(patchMut.error as ApiError)?.message ?? "Update failed"}
        </p>
      )}
    </ul>
  );
}
