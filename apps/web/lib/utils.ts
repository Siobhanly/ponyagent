import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function fmtBps(value: number): string {
  return `${(value / 100).toFixed(2)}%`;
}

export function fmtToken(value: string | number | bigint): string {
  const asNumber = Number(value);
  if (Number.isNaN(asNumber)) {
    return String(value);
  }
  return asNumber.toLocaleString();
}

export function fmtUtcShort(input: string | Date): string {
  const date = typeof input === "string" ? new Date(input) : input;
  const iso = date.toISOString();
  return `${iso.slice(0, 10)} ${iso.slice(11, 16)} UTC`;
}

export function clampPercent(value: number): number {
  if (value < 0) return 0;
  if (value > 100) return 100;
  return value;
}
