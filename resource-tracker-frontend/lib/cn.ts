export type ClassValue = string | number | bigint | false | null | undefined;

/** Tiny className joiner (no dependency). */
export function cn(...classes: ClassValue[]): string {
  return classes.filter((value) => value !== false && value !== null && value !== undefined && value !== "").join(" ");
}
