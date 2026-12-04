/**
 * The demo accounts reviewers sign in with (no passwords, no sign-up). The seed creates them
 * (#5) and the sign-in page lists them (#6), so both read this one list.
 *
 * Plain data with no server imports, so client components can use it too.
 */
export const DEMO_USERS = [
  { email: "alice@example.com", name: "Alice Rivera" },
  { email: "bob@example.com", name: "Bob Chen" },
  { email: "carol@example.com", name: "Carol Diaz" },
] as const;

export type DemoUser = (typeof DEMO_USERS)[number];
export type DemoUserEmail = DemoUser["email"];
