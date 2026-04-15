"use client";

import { useRouter, useSearchParams, useParams } from "next/navigation";
import { useMemo, useState } from "react";
import { api, ApiError } from "@/lib/api-client";
import { roundUpHalfHour, toLocalInputValue } from "@/lib/utils";

export default function ReservePage() {
  const router = useRouter();
  const params = useParams<{ spotId: string }>();
  const search = useSearchParams();
  const spotId = decodeURIComponent(params.spotId);

  const initialStart = search.get("start");
  const [startLocal, setStartLocal] = useState<string>(() => {
    if (initialStart) {
      const d = new Date(initialStart);
      if (!Number.isNaN(d.getTime())) return toLocalInputValue(d);
    }
    return toLocalInputValue(roundUpHalfHour(new Date()));
  });

  const endLocal = useMemo(() => {
    const d = new Date(startLocal);
    if (Number.isNaN(d.getTime())) return "";
    d.setHours(d.getHours() + 2);
    return toLocalInputValue(d);
  }, [startLocal]);

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const startIso = new Date(startLocal).toISOString();
      await api.post("/api/reservations", {
        parkingId: spotId,
        startTime: startIso,
      });
      router.push("/my-reservations");
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError) setError(err.message);
      else setError("Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-4">
      <button
        onClick={() => router.back()}
        className="text-sm text-slate-600 underline"
      >
        ← Back to map
      </button>

      <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
        <div className="text-center space-y-1">
          <div className="text-xs uppercase tracking-wide text-slate-500">
            Spot
          </div>
          <div className="text-4xl font-bold">{spotId}</div>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-slate-700">
              Start time
            </label>
            <input
              type="datetime-local"
              value={startLocal}
              onChange={(e) => setStartLocal(e.target.value)}
              required
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>

          <div className="rounded-xl bg-slate-100 px-4 py-3 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-600">End time</span>
              <span className="font-medium">
                {endLocal.replace("T", " ")}
              </span>
            </div>
            <div className="flex justify-between mt-1">
              <span className="text-slate-600">Duration</span>
              <span className="font-medium">2 hours</span>
            </div>
          </div>

          {error && (
            <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-slate-900 text-white py-3 font-medium disabled:opacity-60 active:scale-[0.98] transition"
          >
            {submitting ? "Reserving…" : "Confirm reservation"}
          </button>
        </form>
      </div>
    </div>
  );
}
