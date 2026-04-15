"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, ApiError } from "@/lib/api-client";
import { cn } from "@/lib/utils";

type Reservation = {
  id: number;
  parkingId: string;
  startTime: string;
  endTime: string;
  status: "PENDING" | "ACTIVE" | "COMPLETED" | "CANCELLED";
  isExtended: boolean;
  parking: { id: string; locationZone: string };
};

const STATUS_BADGE: Record<Reservation["status"], string> = {
  ACTIVE: "bg-blue-100 text-blue-700",
  PENDING: "bg-amber-100 text-amber-700",
  COMPLETED: "bg-slate-100 text-slate-600",
  CANCELLED: "bg-red-100 text-red-700",
};

function formatRange(start: string, end: string) {
  const s = new Date(start);
  const e = new Date(end);
  const date = s.toLocaleDateString([], {
    month: "short",
    day: "numeric",
  });
  const startT = s.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
  const endT = e.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
  return `${date} · ${startT} – ${endT}`;
}

export default function MyReservationsPage() {
  const qc = useQueryClient();

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["my-reservations"],
    queryFn: () =>
      api.get<{ reservations: Reservation[] }>(
        "/api/reservations?mine=1",
      ),
  });

  const cancelMut = useMutation({
    mutationFn: (id: number) => api.del(`/api/reservations/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["my-reservations"] });
      qc.invalidateQueries({ queryKey: ["spaces"] });
    },
  });

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">My reservations</h1>

      {isLoading ? (
        <p className="text-slate-500">Loading…</p>
      ) : isError ? (
        <div className="space-y-3">
          <p className="text-red-600">Failed to load reservations.</p>
          <button
            onClick={() => refetch()}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm"
          >
            Retry
          </button>
        </div>
      ) : data!.reservations.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-6 text-center text-slate-600">
          <div className="text-3xl mb-2">🅿️</div>
          <p>You don&apos;t have any reservations yet.</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {data!.reservations.map((r) => {
            const canCancel =
              r.status === "ACTIVE" || r.status === "PENDING";
            return (
              <li
                key={r.id}
                className={cn(
                  "rounded-2xl border p-4 space-y-3",
                  r.status === "ACTIVE"
                    ? "bg-blue-50 border-blue-200"
                    : "bg-white border-slate-200",
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-2xl font-bold">{r.parkingId}</div>
                    <div className="text-xs text-slate-500">
                      Zone {r.parking.locationZone}
                    </div>
                  </div>
                  <span
                    className={cn(
                      "text-xs font-medium px-2 py-1 rounded-full",
                      STATUS_BADGE[r.status],
                    )}
                  >
                    {r.status.toLowerCase()}
                  </span>
                </div>
                <div className="text-sm text-slate-700">
                  {formatRange(r.startTime, r.endTime)}
                </div>
                {canCancel && (
                  <button
                    onClick={() => cancelMut.mutate(r.id)}
                    disabled={cancelMut.isPending}
                    className="w-full rounded-lg border border-red-200 bg-red-50 text-red-700 py-2 text-sm font-medium disabled:opacity-60"
                  >
                    {cancelMut.isPending &&
                    cancelMut.variables === r.id
                      ? "Cancelling…"
                      : "Cancel reservation"}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {cancelMut.isError && (
        <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">
          {(cancelMut.error as ApiError)?.message ?? "Cancel failed"}
        </p>
      )}
    </div>
  );
}
