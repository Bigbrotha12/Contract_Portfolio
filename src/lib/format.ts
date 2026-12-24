import { formatUnits, parseUnits } from "viem";

export function short(value: string): string {
  return `${value.slice(0, 6)}…${value.slice(-4)}`;
}

export function amount(value: bigint | undefined, digits = 2): string {
  if (value === undefined) return "–";
  return Number(formatUnits(value, 18)).toLocaleString("en-US", { maximumFractionDigits: digits });
}

export function parseAmount(text: string): bigint | undefined {
  return /^\d{1,12}(\.\d{1,18})?$/.test(text.trim()) ? parseUnits(text.trim(), 18) : undefined;
}

export function timeAgo(timestamp: number): string {
  const seconds = Math.max(0, Math.floor(Date.now() / 1000) - timestamp);
  for (const [size, unit] of [[86400, "d"], [3600, "h"], [60, "m"]] as const) {
    if (seconds >= size) return `${Math.floor(seconds / size)}${unit} ago`;
  }
  return "just now";
}

export function duration(seconds: number): string {
  if (seconds >= 3600) return `${Math.floor(seconds / 3600)} h ${Math.floor((seconds % 3600) / 60)} min`;
  if (seconds >= 60) return `${Math.floor(seconds / 60)} min ${seconds % 60} s`;
  return `${seconds} s`;
}
