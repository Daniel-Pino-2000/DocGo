import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

/**
 * Tiptap (ProseMirror) document JSON. Kept loose here on purpose: the editor's extension list
 * (#11) decides which node types are valid, and request bodies are checked with Zod (#9).
 */
export type DocumentContent = {
  type: string;
  content?: DocumentContent[];
  attrs?: Record<string, unknown>;
  marks?: { type: string; attrs?: Record<string, unknown> }[];
  text?: string;
};

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull().unique(),
    name: text("name").notNull(),
    createdAt: createdAt(),
  },
  // Emails are compared case-insensitively (sharing by email, #15), so the database refuses
  // anything that isn't lowercase instead of trusting every caller to normalize it.
  (table) => [check("users_email_lowercase", sql`${table.email} = lower(${table.email})`)],
);

export const documents = pgTable(
  "documents",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    content: jsonb("content").$type<DocumentContent>().notNull(),
    // Bumped on every save; a save that names an older version is rejected with 409 (#12).
    version: integer("version").notNull().default(1),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("documents_owner_id_idx").on(table.ownerId)],
);

export const documentShares = pgTable(
  "document_shares",
  {
    documentId: uuid("document_id")
      .notNull()
      .references(() => documents.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: text("role").$type<ShareRole>().notNull().default("editor"),
    createdAt: createdAt(),
  },
  (table) => [
    check("document_shares_role", sql`${table.role} in ('editor', 'viewer')`),
    primaryKey({ columns: [table.documentId, table.userId] }),
    // "Shared with me" lists documents by user_id; the primary key only covers document_id first.
    index("document_shares_user_id_idx").on(table.userId),
  ],
);

/** What a shared user may do: `editor` edits, `viewer` only reads (#26). */
export const SHARE_ROLES = ["editor", "viewer"] as const;
export type ShareRole = (typeof SHARE_ROLES)[number];

export type User = typeof users.$inferSelect;
export type Document = typeof documents.$inferSelect;
export type DocumentShare = typeof documentShares.$inferSelect;
