import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Rounds a Date up to the next 30-minute boundary (default behaviour for the UI). */
export function roundUpHalfHour(d: Date): Date {
  const copy = new Date(d);
  copy.setSeconds(0, 0);
  const m = copy.getMinutes();
  const add = m === 0 || m === 30 ? 0 : m < 30 ? 30 - m : 60 - m;
  copy.setMinutes(m + add);
  return copy;
}

/** Format a date for a <input type="datetime-local"> value (no timezone suffix). */
export function toLocalInputValue(d: Date): string {
  const pad = (n: number) => n.toString().padStart(2, "0");
  return (
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` +
    `T${pad(d.getHours())}:${pad(d.getMinutes())}`
  );
}
