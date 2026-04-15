"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api-client";

type Me = {
  id: number;
  universityId: string;
  name: string;
  role: "STUDENT" | "PROFESSOR" | "ADMIN";
  vehicleNumber: string | null;
  paymentStatus: boolean;
  isBlocked: boolean;
};

export default function ProfilePage() {
  const router = useRouter();
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["me"],
    queryFn: () => api.get<{ user: Me | null }>("/api/auth/me"),
  });

  const [vehicle, setVehicle] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (data?.user?.vehicleNumber) setVehicle(data.user.vehicleNumber);
  }, [data?.user?.vehicleNumber]);

  const mut = useMutation({
    mutationFn: (vehicleNumber: string) =>
      api.patch("/api/me/vehicle", { vehicleNumber }),
    onSuccess: () => {
      setSaved(true);
      setError(null);
      qc.invalidateQueries({ queryKey: ["me"] });
    },
    onError: (err) => {
      if (err instanceof ApiError) setError(err.message);
      else setError("Update failed");
    },
  });

  async function onLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  if (isLoading) return <p className="text-slate-500">Loading…</p>;
  const user = data?.user;
  if (!user) return <p>Not signed in</p>;

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-semibold">Profile</h1>

      <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-1">
        <div className="text-sm text-slate-500">Name</div>
        <div className="text-lg font-semibold">{user.name}</div>
        <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
          <div>
            <div className="text-slate-500">University ID</div>
            <div className="font-medium">{user.universityId}</div>
          </div>
          <div>
            <div className="text-slate-500">Role</div>
            <div className="font-medium capitalize">
              {user.role.toLowerCase()}
            </div>
          </div>
          <div>
            <div className="text-slate-500">Payment</div>
            <div className="font-medium">
              {user.paymentStatus ? "✓ Confirmed" : "✗ Pending"}
            </div>
          </div>
          <div>
            <div className="text-slate-500">Status</div>
            <div className="font-medium">
              {user.isBlocked ? "Blocked" : "Active"}
            </div>
          </div>
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          setSaved(false);
          mut.mutate(vehicle);
        }}
        className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3"
      >
        <h2 className="font-semibold">Vehicle</h2>
        <p className="text-xs text-slate-500">
          You can register one vehicle. Locked while a reservation is active.
        </p>
        <input
          value={vehicle}
          onChange={(e) => setVehicle(e.target.value)}
          placeholder="e.g. 12가3456"
          required
          className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-slate-900"
        />
        {error && (
          <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">
            {error}
          </p>
        )}
        {saved && (
          <p className="text-sm text-emerald-700 bg-emerald-50 rounded-lg px-3 py-2">
            Vehicle number saved.
          </p>
        )}
        <button
          type="submit"
          disabled={mut.isPending}
          className="w-full rounded-xl bg-slate-900 text-white py-3 font-medium disabled:opacity-60 active:scale-[0.98] transition"
        >
          {mut.isPending ? "Saving…" : "Save vehicle"}
        </button>
      </form>

      <button
        onClick={onLogout}
        className="w-full rounded-xl border border-slate-300 bg-white py-3 font-medium"
      >
        Log out
      </button>
    </div>
  );
}
