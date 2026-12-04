export const APP_NAME = "DocGo";

/** Browser tab title: "Q1 plan · DocGo", or just "DocGo" when there's no page title. */
export function pageTitle(title?: string): string {
  const trimmed = title?.trim();
  return trimmed ? `${trimmed} · ${APP_NAME}` : APP_NAME;
}
