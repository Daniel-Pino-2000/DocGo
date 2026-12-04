const UNITS: { unit: Intl.RelativeTimeFormatUnit; seconds: number }[] = [
  { unit: "day", seconds: 86_400 },
  { unit: "hour", seconds: 3_600 },
  { unit: "minute", seconds: 60 },
];

const formatter = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

/** "just now", "5 minutes ago", "2 hours ago", "yesterday", or a date once it's over a week old. */
export function formatRelative(date: Date, now: Date = new Date()): string {
  const seconds = Math.max(0, Math.round((now.getTime() - date.getTime()) / 1000));
  if (seconds < 45) return "just now";
  for (const { unit, seconds: size } of UNITS) {
    if (seconds >= size) {
      const value = Math.floor(seconds / size);
      if (unit === "day" && value > 7) break;
      return formatter.format(-value, unit);
    }
  }
  if (seconds < 3_600) return formatter.format(-1, "minute");
  return date.toLocaleDateString("en", { year: "numeric", month: "short", day: "numeric" });
}
