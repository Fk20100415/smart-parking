"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import { Legend, ParkingGrid, type Spot } from "@/components/ParkingGrid";
import { roundUpHalfHour, toLocalInputValue } from "@/lib/utils";

export default function MapPage() {
  const [at, setAt] = useState<string>(() =>
    toLocalInputValue(roundUpHalfHour(new Date())),
  );

  const atIso = useMemo(() => new Date(at).toISOString(), [at]);

  const { data, isLoading, isError, refetch, isFetching } = useQuery({
    queryKey: ["spaces", atIso],
    queryFn: () =>
      api.get<{ at: string; spaces: Spot[] }>(
        `/api/parking/spaces?at=${encodeURIComponent(atIso)}`,
      ),
    refetchInterval: 15_000,
  });

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
        <div>
          <h1 className="text-lg font-semibold">Find a spot</h1>
          <p className="text-sm text-slate-600">
            Tap a green spot to reserve it for 2 hours.
          </p>
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-slate-500">
            Start time
          </label>
          <input
            type="datetime-local"
            value={at}
            onChange={(e) => setAt(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-slate-900"
          />
        </div>
        <Legend />
      </div>

      {isLoading ? (
        <div className="py-12 text-center text-slate-500">Loading map…</div>
      ) : isError ? (
        <div className="py-6 text-center space-y-3">
          <p className="text-red-600">Failed to load parking spaces.</p>
          <button
            onClick={() => refetch()}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm"
          >
            Retry
          </button>
        </div>
      ) : (
        <>
          <ParkingGrid spaces={data!.spaces} startTimeIso={atIso} />
          {isFetching && (
            <p className="text-center text-xs text-slate-400">
              Updating live…
            </p>
          )}
        </>
      )}
    </div>
  );
}
