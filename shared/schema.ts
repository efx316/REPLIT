import { sql } from 'drizzle-orm';
import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  text,
  decimal,
  integer,
  boolean,
  uuid,
  foreignKey,
  unique,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table for Replit Auth
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table for Replit Auth
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  isAdmin: boolean("is_admin").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const categories = pgTable("categories", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  slug: varchar("slug", { length: 255 }).notNull().unique(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const products = pgTable("products", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  extendedDescription: text("extended_description"), // Rich HTML content for detailed product pages
  sku: varchar("sku", { length: 100 }).unique(),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  categoryId: uuid("category_id").references(() => categories.id),
  imageUrl: varchar("image_url"), // Primary image for backwards compatibility
  images: jsonb("images"), // Array of image URLs for gallery
  specifications: jsonb("specifications"), // Structured technical specifications table
  downloads: jsonb("downloads"), // Array of downloadable files/PDFs
  relatedProducts: jsonb("related_products"), // Related accessories organized by category
  shippingInfo: text("shipping_info"), // Custom shipping information
  isActive: boolean("is_active").default(true),
  kind: varchar("kind", { length: 50 }).notNull().default("standard"), // "led_strip", "power_supply", "accessory", "standard"
  attributes: jsonb("attributes"), // Product-specific configuration data
  parentProductId: uuid("parent_product_id"), // For product variants
  variantType: varchar("variant_type", { length: 50 }), // "kelvin", "voltage", "size", etc.
  isVariant: boolean("is_variant").default(false), // True if this is a variant, false if master product
  sortOrder: integer("sort_order").default(0), // For ordering variants
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  parentFk: foreignKey({
    columns: [table.parentProductId],
    foreignColumns: [table.id],
    name: "products_parent_product_id_fkey",
  }).onUpdate("cascade").onDelete("set null"),
  idxParent: index("idx_products_parent").on(table.parentProductId),
  idxParentSort: index("idx_products_parent_sort").on(table.parentProductId, table.sortOrder),
}));

export const orders = pgTable("orders", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  orderNumber: varchar("order_number", { length: 50 }).notNull().unique(),
  userId: varchar("user_id").references(() => users.id),
  status: varchar("status", { length: 50 }).notNull().default("pending"),
  subtotal: decimal("subtotal", { precision: 10, scale: 2 }).notNull(),
  tax: decimal("tax", { precision: 10, scale: 2 }).default("0"),
  shipping: decimal("shipping", { precision: 10, scale: 2 }).default("0"),
  total: decimal("total", { precision: 10, scale: 2 }).notNull(),
  shippingAddress: jsonb("shipping_address"),
  billingAddress: jsonb("billing_address"),
  paymentId: varchar("payment_id"),
  squareOrderId: varchar("square_order_id"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const orderItems = pgTable("order_items", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  orderId: uuid("order_id").references(() => orders.id).notNull(),
  productId: uuid("product_id").references(() => products.id).notNull(),
  quantity: integer("quantity").notNull(),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  label: varchar("label", { length: 100 }), // Installation area label for builder reference
  config: jsonb("config"), // Product configuration details at time of order
  createdAt: timestamp("created_at").defaultNow(),
});

export const cartItems = pgTable("cart_items", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  productId: uuid("product_id").references(() => products.id).notNull(),
  quantity: integer("quantity").notNull(),
  label: varchar("label", { length: 100 }), // Installation area label (e.g., "Kitchen", "Bathroom")
  config: jsonb("config"), // Product-specific configuration (e.g., length, tail wire)
  unitPrice: decimal("unit_price", { precision: 10, scale: 2 }), // Locked price at add-to-cart time
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const newsletters = pgTable("newsletters", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email", { length: 255 }).notNull().unique(),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

export const wishlistItems = pgTable("wishlist_items", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  productId: uuid("product_id").references(() => products.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  idxWishlistUser: index("idx_wishlist_user").on(table.userId),
  uniqueUserProduct: unique("wishlist_user_product_unique").on(table.userId, table.productId),
}));

export const recentlyViewedProducts = pgTable("recently_viewed_products", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  productId: uuid("product_id").references(() => products.id).notNull(),
  viewedAt: timestamp("viewed_at").defaultNow().notNull(),
}, (table) => ({
  idxRecentlyViewedUser: index("idx_recently_viewed_user").on(table.userId),
  idxRecentlyViewedUserTime: index("idx_recently_viewed_user_time").on(table.userId, table.viewedAt),
  uniqueUserProduct: unique("recently_viewed_user_product_unique").on(table.userId, table.productId),
}));

// Relations
export const productsRelations = relations(products, ({ one, many }) => ({
  category: one(categories, {
    fields: [products.categoryId],
    references: [categories.id],
  }),
  parent: one(products, {
    fields: [products.parentProductId],
    references: [products.id],
    relationName: "variant_parent",
  }),
  variants: many(products, {
    relationName: "variant_parent",
  }),
  orderItems: many(orderItems),
  cartItems: many(cartItems),
  wishlistItems: many(wishlistItems),
  recentlyViewedProducts: many(recentlyViewedProducts),
}));

export const categoriesRelations = relations(categories, ({ many }) => ({
  products: many(products),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  user: one(users, {
    fields: [orders.userId],
    references: [users.id],
  }),
  orderItems: many(orderItems),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, {
    fields: [orderItems.orderId],
    references: [orders.id],
  }),
  product: one(products, {
    fields: [orderItems.productId],
    references: [products.id],
  }),
}));

export const cartItemsRelations = relations(cartItems, ({ one }) => ({
  user: one(users, {
    fields: [cartItems.userId],
    references: [users.id],
  }),
  product: one(products, {
    fields: [cartItems.productId],
    references: [products.id],
  }),
}));

export const wishlistItemsRelations = relations(wishlistItems, ({ one }) => ({
  user: one(users, {
    fields: [wishlistItems.userId],
    references: [users.id],
  }),
  product: one(products, {
    fields: [wishlistItems.productId],
    references: [products.id],
  }),
}));

export const recentlyViewedProductsRelations = relations(recentlyViewedProducts, ({ one }) => ({
  user: one(users, {
    fields: [recentlyViewedProducts.userId],
    references: [users.id],
  }),
  product: one(products, {
    fields: [recentlyViewedProducts.productId],
    references: [products.id],
  }),
}));

export const usersRelations = relations(users, ({ many }) => ({
  orders: many(orders),
  cartItems: many(cartItems),
  wishlistItems: many(wishlistItems),
  recentlyViewedProducts: many(recentlyViewedProducts),
}));

// Zod schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCategorySchema = createInsertSchema(categories).omit({
  id: true,
  createdAt: true,
});

export const insertProductSchema = createInsertSchema(products).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Product specifications schema for structured technical data
export const productSpecificationsSchema = z.record(z.string(), z.union([
  z.string(),
  z.number(),
  z.array(z.string()),
]));

// Product downloads schema
export const productDownloadSchema = z.object({
  title: z.string(),
  url: z.string().url(),
  type: z.enum(["datasheet", "installation_guide", "warranty", "manual", "other"]),
});

// Related products schema organized by category
export const relatedProductsSchema = z.record(z.string(), z.array(z.object({
  productId: z.string().uuid(),
  title: z.string(),
  url: z.string().optional(),
})));

export const insertOrderSchema = createInsertSchema(orders).omit({
  id: true,
  orderNumber: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCartItemSchema = createInsertSchema(cartItems).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertWishlistItemSchema = createInsertSchema(wishlistItems).omit({
  id: true,
  createdAt: true,
});

export const insertRecentlyViewedProductSchema = createInsertSchema(recentlyViewedProducts).omit({
  id: true,
  viewedAt: true,
});

// LED Strip product attributes schema
export const ledStripAttributesSchema = z.object({
  voltage: z.enum(["12", "24"]),
  wattPerMeter: z.number().positive(),
  maxRunMeters: z.number().positive(),
  cutIncrementMm: z.number().positive().default(50), // How often it can be cut (e.g., every 50mm)
  pricePerMeter: z.number().positive(),
  ledType: z.string().optional(), // e.g., "RGB", "Warm White", "Cool White"
  waterproofRating: z.string().optional(), // e.g., "IP65", "IP67"
});

// Power Supply product attributes schema
export const powerSupplyAttributesSchema = z.object({
  voltage: z.enum(["12", "24"]),
  capacityWatts: z.number().positive(),
  efficiency: z.number().min(0).max(1).optional(), // e.g., 0.85 for 85% efficiency
  formFactor: z.string().optional(), // e.g., "Desktop", "DIN Rail", "Enclosed"
});

// Cart item configuration schema for LED strips
export const ledStripConfigSchema = z.object({
  lengthMm: z.number().positive(),
  tailWireMm: z.number().min(0).default(0),
});

// Extended product insert schema with validation for kind and attributes
export const insertProductWithAttributesSchema = insertProductSchema.extend({
  kind: z.enum(["led_strip", "power_supply", "accessory", "standard"]),
  attributes: z.union([
    ledStripAttributesSchema,
    powerSupplyAttributesSchema,
    z.record(z.any()), // For other product types
  ]).optional(),
  variantType: z.enum(["kelvin", "voltage", "size"]).optional(),
  isVariant: z.boolean().default(false),
  parentProductId: z.string().uuid().optional(),
  sortOrder: z.number().int().min(0).default(0),
  images: z.array(z.string().url()).optional(),
  specifications: productSpecificationsSchema.optional(),
  downloads: z.array(productDownloadSchema).optional(),
  relatedProducts: relatedProductsSchema.optional(),
  extendedDescription: z.string().optional(),
  shippingInfo: z.string().optional(),
}).refine(
  (data) => !data.isVariant || (data.parentProductId && data.variantType),
  {
    message: "Variants require parentProductId and variantType",
    path: ["isVariant"],
  }
);

// Extended cart item schema with configuration validation
export const insertCartItemWithConfigSchema = insertCartItemSchema.extend({
  label: z.string().min(1).max(100).optional(),
  config: z.union([
    ledStripConfigSchema,
    z.record(z.any()), // For other product types
  ]).optional(),
  unitPrice: z.string().optional(), // Will be calculated server-side
});

export const insertNewsletterSchema = createInsertSchema(newsletters).omit({
  id: true,
  createdAt: true,
});

// Types
export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;
export type Category = typeof categories.$inferSelect;
export type InsertCategory = z.infer<typeof insertCategorySchema>;
export type Product = typeof products.$inferSelect;
export type InsertProduct = z.infer<typeof insertProductSchema>;
export type InsertProductWithAttributes = z.infer<typeof insertProductWithAttributesSchema>;
export type Order = typeof orders.$inferSelect;
export type InsertOrder = z.infer<typeof insertOrderSchema>;
export type OrderItem = typeof orderItems.$inferSelect;
export type CartItem = typeof cartItems.$inferSelect;
export type InsertCartItem = z.infer<typeof insertCartItemSchema>;
export type InsertCartItemWithConfig = z.infer<typeof insertCartItemWithConfigSchema>;
export type Newsletter = typeof newsletters.$inferSelect;
export type InsertNewsletter = z.infer<typeof insertNewsletterSchema>;
export type WishlistItem = typeof wishlistItems.$inferSelect;
export type InsertWishlistItem = z.infer<typeof insertWishlistItemSchema>;
export type RecentlyViewedProduct = typeof recentlyViewedProducts.$inferSelect;
export type InsertRecentlyViewedProduct = z.infer<typeof insertRecentlyViewedProductSchema>;

// Product-specific attribute types
export type LedStripAttributes = z.infer<typeof ledStripAttributesSchema>;
export type PowerSupplyAttributes = z.infer<typeof powerSupplyAttributesSchema>;
export type LedStripConfig = z.infer<typeof ledStripConfigSchema>;
export type ProductSpecifications = z.infer<typeof productSpecificationsSchema>;
export type ProductDownload = z.infer<typeof productDownloadSchema>;
export type RelatedProducts = z.infer<typeof relatedProductsSchema>;

// Power calculation types
export type PowerSummary = {
  voltage: "12" | "24";
  totalWatts: number;
  requiredWattsWithHeadroom: number;
};

export type PowerSupplyRecommendation = {
  voltage: "12" | "24";
  powerSupply: Product;
  isAdequate: boolean;
  utilizationPercent: number;
};
