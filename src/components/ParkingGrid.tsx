"use client";

import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";

export type SpotStatus = "free" | "reserved" | "mine" | "inactive";

export interface Spot {
  id: string;
  zone: string;
  isActive: boolean;
  status: SpotStatus;
}

const STATUS_STYLES: Record<SpotStatus, string> = {
  free: "bg-emerald-500 text-white active:bg-emerald-600",
  reserved: "bg-slate-300 text-slate-600",
  mine: "bg-blue-600 text-white ring-2 ring-blue-300",
  inactive: "bg-slate-100 text-slate-400 border border-dashed border-slate-300",
};

export function ParkingGrid({
  spaces,
  startTimeIso,
}: {
  spaces: Spot[];
  startTimeIso: string;
}) {
  const router = useRouter();

  // Group by zone for clearer layout.
  const zones = Array.from(new Set(spaces.map((s) => s.zone))).sort();

  function onSpotClick(spot: Spot) {
    if (spot.status === "free") {
      router.push(
        `/reserve/${encodeURIComponent(spot.id)}?start=${encodeURIComponent(
          startTimeIso,
        )}`,
      );
    }
  }

  return (
    <div className="space-y-5">
      {zones.map((zone) => (
        <section key={zone} className="space-y-2">
          <h2 className="text-sm font-semibold text-slate-600">
            Zone {zone}
          </h2>
          <div className="grid grid-cols-5 sm:grid-cols-8 gap-2">
            {spaces
              .filter((s) => s.zone === zone)
              .map((spot) => (
                <button
                  key={spot.id}
                  type="button"
                  disabled={spot.status !== "free"}
                  onClick={() => onSpotClick(spot)}
                  aria-label={`Spot ${spot.id} — ${spot.status}`}
                  className={cn(
                    "aspect-square rounded-lg text-sm font-semibold flex items-center justify-center select-none transition",
                    STATUS_STYLES[spot.status],
                    spot.status === "free" && "cursor-pointer",
                    spot.status !== "free" && "cursor-not-allowed",
                  )}
                >
                  {spot.id.replace("P", "")}
                </button>
              ))}
          </div>
        </section>
      ))}
    </div>
  );
}

export function Legend() {
  const items: Array<[SpotStatus, string]> = [
    ["free", "Free"],
    ["reserved", "Taken"],
    ["mine", "Yours"],
    ["inactive", "Closed"],
  ];
  return (
    <div className="flex flex-wrap gap-3 text-xs text-slate-600">
      {items.map(([s, label]) => (
        <span key={s} className="flex items-center gap-1.5">
          <span
            className={cn("inline-block w-3 h-3 rounded", STATUS_STYLES[s])}
          />
          {label}
        </span>
      ))}
    </div>
  );
}
