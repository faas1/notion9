import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, jsonb, integer, boolean, uuid, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// ============ USERS & WORKSPACES ============

export const users = pgTable("users", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull().unique(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  avatar: text("avatar"),
  fullName: text("full_name"),
  preferences: jsonb("preferences").$type<{
    theme: 'light' | 'dark' | 'system';
    language: string;
    timezone: string;
  }>(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const workspaces = pgTable("workspaces", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  icon: text("icon"),
  domain: text("domain"),
  ownerId: uuid("owner_id").notNull().references(() => users.id),
  settings: jsonb("settings").$type<{
    publicAccess: boolean;
    allowComments: boolean;
    allowEditing: boolean;
  }>(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const workspaceMembers = pgTable("workspace_members", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id),
  userId: uuid("user_id").notNull().references(() => users.id),
  role: text("role").notNull().default("member"), // owner, admin, member, viewer
  invitedAt: timestamp("invited_at").notNull().defaultNow(),
  joinedAt: timestamp("joined_at"),
});

// ============ PAGES ============

export const pageTypeEnum = pgEnum("page_type", ["page", "database"]);

export const pages = pgTable("pages", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull().default("Untitled"),
  emoji: text("emoji"),
  cover: text("cover"),
  slug: text("slug"),
  type: pageTypeEnum("type").notNull().default("page"),
  parentId: uuid("parent_id"),
  workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id),
  createdBy: uuid("created_by").notNull().references(() => users.id),
  lastEditedBy: uuid("last_edited_by").notNull().references(() => users.id),
  isArchived: boolean("is_archived").notNull().default(false),
  isPublished: boolean("is_published").notNull().default(false),
  isFavorite: boolean("is_favorite").notNull().default(false),
  order: integer("order").notNull().default(0),
  properties: jsonb("properties").$type<Record<string, any>>(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// ============ BLOCKS ============

export const blockTypeEnum = pgEnum("block_type", [
  "text", "heading_1", "heading_2", "heading_3", "bulleted_list", "numbered_list",
  "quote", "code", "divider", "image", "video", "audio", "file", "bookmark",
  "equation", "callout", "toggle", "table", "column_list", "column",
  "to_do", "breadcrumb", "table_of_contents", "embed", "pdf",
  "child_page", "child_database", "template", "synced_block"
]);

export const blocks = pgTable("blocks", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  pageId: uuid("page_id").notNull().references(() => pages.id),
  parentId: uuid("parent_id"),
  type: blockTypeEnum("type").notNull(),
  content: jsonb("content").$type<{
    text?: { content: string; annotations: any }[];
    checked?: boolean;
    language?: string;
    url?: string;
    caption?: string;
    color?: string;
    backgroundColor?: string;
    [key: string]: any;
  }>(),
  order: integer("order").notNull().default(0),
  createdBy: uuid("created_by").notNull().references(() => users.id),
  lastEditedBy: uuid("last_edited_by").notNull().references(() => users.id),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// ============ DATABASES ============

export const databases = pgTable("databases", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  pageId: uuid("page_id").notNull().references(() => pages.id).unique(),
  title: text("title").notNull().default("Untitled Database"),
  description: text("description"),
  icon: text("icon"),
  cover: text("cover"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const propertyTypeEnum = pgEnum("property_type", [
  "title", "rich_text", "number", "select", "multi_select", "date", "person",
  "file", "checkbox", "url", "email", "phone_number", "formula", "relation",
  "rollup", "created_time", "created_by", "last_edited_time", "last_edited_by", "status"
]);

export const databaseProperties = pgTable("database_properties", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  databaseId: uuid("database_id").notNull().references(() => databases.id),
  name: text("name").notNull(),
  type: propertyTypeEnum("type").notNull(),
  options: jsonb("options").$type<{
    // For select/multi_select
    selectOptions?: { id: string; name: string; color: string }[];
    // For number
    format?: string;
    // For formula
    expression?: string;
    // For relation
    relationDatabaseId?: string;
    relationPropertyName?: string;
    // For rollup
    rollupPropertyName?: string;
    rollupFunction?: string;
    [key: string]: any;
  }>(),
  order: integer("order").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const viewTypeEnum = pgEnum("view_type", ["table", "board", "calendar", "gallery", "list", "timeline"]);

export const databaseViews = pgTable("database_views", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  databaseId: uuid("database_id").notNull().references(() => databases.id),
  name: text("name").notNull(),
  type: viewTypeEnum("type").notNull().default("table"),
  query: jsonb("query").$type<{
    filter?: any;
    sort?: any[];
    groupBy?: string;
    properties?: string[];
    [key: string]: any;
  }>(),
  format: jsonb("format").$type<{
    // For board view
    board_columns?: { property_id: string; value: any }[];
    // For calendar view
    calendar_by?: string;
    // For gallery view
    gallery_properties?: string[];
    card_preview?: string;
    card_size?: string;
    [key: string]: any;
  }>(),
  order: integer("order").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const databaseRows = pgTable("database_rows", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  databaseId: uuid("database_id").notNull().references(() => databases.id),
  pageId: uuid("page_id").references(() => pages.id),
  order: integer("order").notNull().default(0),
  createdBy: uuid("created_by").notNull().references(() => users.id),
  lastEditedBy: uuid("last_edited_by").notNull().references(() => users.id),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const databaseRowValues = pgTable("database_row_values", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  rowId: uuid("row_id").notNull().references(() => databaseRows.id),
  propertyId: uuid("property_id").notNull().references(() => databaseProperties.id),
  value: jsonb("value").$type<any>(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// ============ COMMENTS ============

export const comments = pgTable("comments", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  pageId: uuid("page_id").references(() => pages.id),
  blockId: uuid("block_id").references(() => blocks.id),
  parentId: uuid("parent_id"),
  content: jsonb("content").notNull(),
  createdBy: uuid("created_by").notNull().references(() => users.id),
  resolvedBy: uuid("resolved_by").references(() => users.id),
  resolvedAt: timestamp("resolved_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// ============ FILES ============

export const files = pgTable("files", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  size: integer("size").notNull(),
  type: text("type").notNull(),
  url: text("url").notNull(),
  uploadedBy: uuid("uploaded_by").notNull().references(() => users.id),
  workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ============ TEMPLATES ============

export const templates = pgTable("templates", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  description: text("description"),
  icon: text("icon"),
  category: text("category").notNull(),
  pageId: uuid("page_id").references(() => pages.id),
  databaseId: uuid("database_id").references(() => databases.id),
  content: jsonb("content").notNull(),
  isPublic: boolean("is_public").notNull().default(false),
  createdBy: uuid("created_by").notNull().references(() => users.id),
  workspaceId: uuid("workspace_id").references(() => workspaces.id),
  usageCount: integer("usage_count").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// ============ PERMISSIONS ============

export const permissions = pgTable("permissions", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  pageId: uuid("page_id").references(() => pages.id),
  userId: uuid("user_id").references(() => users.id),
  role: text("role").notNull(), // read, comment, edit, full_access
  type: text("type").notNull(), // user, public_link, workspace
  publicId: text("public_id"), // For public links
  createdBy: uuid("created_by").notNull().references(() => users.id),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ============ SCHEMAS ============

export const insertUserSchema = createInsertSchema(users).pick({
  email: true,
  username: true,
  password: true,
  fullName: true,
});

export const insertWorkspaceSchema = createInsertSchema(workspaces).pick({
  name: true,
  slug: true,
  icon: true,
});

export const insertPageSchema = createInsertSchema(pages).pick({
  title: true,
  emoji: true,
  cover: true,
  type: true,
  parentId: true,
});

export const insertBlockSchema = createInsertSchema(blocks).pick({
  pageId: true,
  parentId: true,
  type: true,
  content: true,
  order: true,
});

export const insertDatabaseSchema = createInsertSchema(databases).pick({
  pageId: true,
  title: true,
  description: true,
  icon: true,
});

// ============ TYPES ============

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

export type Workspace = typeof workspaces.$inferSelect;
export type InsertWorkspace = z.infer<typeof insertWorkspaceSchema>;

export type Page = typeof pages.$inferSelect;
export type InsertPage = z.infer<typeof insertPageSchema>;

export type Block = typeof blocks.$inferSelect;
export type InsertBlock = z.infer<typeof insertBlockSchema>;

export type Database = typeof databases.$inferSelect;
export type InsertDatabase = z.infer<typeof insertDatabaseSchema>;

export type DatabaseProperty = typeof databaseProperties.$inferSelect;
export type DatabaseView = typeof databaseViews.$inferSelect;
export type DatabaseRow = typeof databaseRows.$inferSelect;
export type DatabaseRowValue = typeof databaseRowValues.$inferSelect;

export type Comment = typeof comments.$inferSelect;
export type File = typeof files.$inferSelect;
export type Template = typeof templates.$inferSelect;
export type Permission = typeof permissions.$inferSelect;
