import {
  users,
  categories,
  products,
  orders,
  orderItems,
  cartItems,
  newsletters,
  wishlistItems,
  recentlyViewedProducts,
  type User,
  type UpsertUser,
  type Category,
  type InsertCategory,
  type Product,
  type InsertProduct,
  type InsertProductWithAttributes,
  type Order,
  type InsertOrder,
  type OrderItem,
  type CartItem,
  type InsertCartItem,
  type InsertCartItemWithConfig,
  type Newsletter,
  type InsertNewsletter,
  type WishlistItem,
  type InsertWishlistItem,
  type RecentlyViewedProduct,
  type InsertRecentlyViewedProduct,
  type PowerSummary,
  type PowerSupplyRecommendation,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, like, or, inArray, sql } from "drizzle-orm";

export interface IStorage {
  // User operations (mandatory for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  updateUserAdminStatus(email: string, isAdmin: boolean): Promise<User | undefined>;
  
  // Category operations
  getCategories(): Promise<Category[]>;
  getCategoryBySlug(slug: string): Promise<Category | undefined>;
  createCategory(category: InsertCategory): Promise<Category>;
  updateCategory(id: string, category: Partial<InsertCategory>): Promise<Category | undefined>;
  deleteCategory(id: string): Promise<boolean>;
  
  // Product operations
  getProducts(categoryId?: string, search?: string, kind?: string): Promise<Product[]>;
  getProduct(id: string): Promise<Product | undefined>;
  getProductVariants(parentProductId: string): Promise<Product[]>;
  getProductWithVariants(id: string): Promise<{ product: Product | undefined; variants: Product[]; selectedVariantId?: string; selectedVariant?: Product }>;
  getProductBySku(sku: string): Promise<Product | undefined>;
  createProduct(product: InsertProduct | InsertProductWithAttributes): Promise<Product>;
  updateProduct(id: string, product: Partial<InsertProduct>): Promise<Product | undefined>;
  deleteProduct(id: string): Promise<boolean>;
  
  // Cart operations
  getCartItems(userId: string): Promise<(CartItem & { product: Product })[]>;
  addToCart(cartItem: InsertCartItem | InsertCartItemWithConfig): Promise<CartItem>;
  updateCartItem(id: string, quantity: number): Promise<CartItem | undefined>;
  removeFromCart(id: string): Promise<boolean>;
  clearCart(userId: string): Promise<boolean>;
  
  // Power calculation operations
  getCartPowerSummary(userId: string): Promise<PowerSummary[]>;
  getPowerSupplyRecommendations(powerSummary: PowerSummary[]): Promise<PowerSupplyRecommendation[]>;
  
  // Order operations
  getOrders(userId?: string): Promise<(Order & { orderItems: (OrderItem & { product: Product })[] })[]>;
  getOrder(id: string): Promise<(Order & { orderItems: (OrderItem & { product: Product })[] }) | undefined>;
  getOrderByNumber(orderNumber: string): Promise<(Order & { orderItems: (OrderItem & { product: Product })[] }) | undefined>;
  createOrder(order: InsertOrder): Promise<Order>;
  updateOrderStatus(id: string, status: string, paymentId?: string, squareOrderId?: string): Promise<Order | undefined>;
  
  // Newsletter operations
  subscribeNewsletter(newsletter: InsertNewsletter): Promise<Newsletter>;
  getNewsletterSubscriptions(): Promise<Newsletter[]>;
  
  // Wishlist operations
  getWishlistItems(userId: string): Promise<(WishlistItem & { product: Product })[]>;
  addToWishlist(wishlistItem: InsertWishlistItem): Promise<WishlistItem>;
  removeFromWishlist(userId: string, productId: string): Promise<boolean>;
  isInWishlist(userId: string, productId: string): Promise<boolean>;
  
  // Recently Viewed Products operations
  getRecentlyViewedProducts(userId: string, limit?: number): Promise<(RecentlyViewedProduct & { product: Product })[]>;
  trackRecentlyViewedProduct(recentlyViewed: InsertRecentlyViewedProduct): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          email: userData.email,
          firstName: userData.firstName,
          lastName: userData.lastName,
          profileImageUrl: userData.profileImageUrl,
          updatedAt: new Date(),
          // Preserve isAdmin - don't overwrite it
        },
      })
      .returning();
    return user;
  }

  async updateUserAdminStatus(email: string, isAdmin: boolean): Promise<User | undefined> {
    const [updatedUser] = await db
      .update(users)
      .set({ isAdmin, updatedAt: new Date() })
      .where(eq(users.email, email))
      .returning();
    return updatedUser;
  }

  // Category operations
  async getCategories(): Promise<Category[]> {
    return await db.select().from(categories).orderBy(categories.name);
  }

  async getCategoryBySlug(slug: string): Promise<Category | undefined> {
    const [category] = await db.select().from(categories).where(eq(categories.slug, slug));
    return category;
  }

  async createCategory(category: InsertCategory): Promise<Category> {
    const [newCategory] = await db.insert(categories).values(category).returning();
    return newCategory;
  }

  async updateCategory(id: string, category: Partial<InsertCategory>): Promise<Category | undefined> {
    const [updatedCategory] = await db
      .update(categories)
      .set(category)
      .where(eq(categories.id, id))
      .returning();
    return updatedCategory;
  }

  async deleteCategory(id: string): Promise<boolean> {
    const result = await db.delete(categories).where(eq(categories.id, id));
    return Boolean(result.rowCount);
  }

  // Product operations
  async getProducts(categoryId?: string, search?: string, kind?: string): Promise<Product[]> {
    const conditions = [eq(products.isActive, true), eq(products.isVariant, false)];
    
    if (categoryId && categoryId !== "all") {
      // Special case: LED Strips as umbrella category
      if (categoryId === "b949b52b-f57c-4129-b0a7-e5dca86ddc02") {
        // Include only pure LED strip categories (excluding mixed controller categories)
        const ledStripCategoryIds = [
          "b949b52b-f57c-4129-b0a7-e5dca86ddc02", // LED Strips
          "97256b3e-84b3-4581-bf1e-d230d30f29f2", // LED Strip Lighting INDOOR Rated
          "ce4b15ee-40b5-4592-8100-341a1b7c652e", // LED Strip Lighting OUTDOOR Rated
          "19fb0649-15d8-441d-9a4b-161d4c0ad755", // LED Strip COB/DOT FREE INDOOR Rated
          "b9cbc027-207c-4397-89d9-447cd64feba4", // LED Strip COB/DOT FREE OUTDOOR Rated
          "c50cb89a-ad75-4ed4-8354-0241a974d68a", // LED Strip Long Length Single Feed
          "e8fe28ca-db7d-4dd7-860d-59d9712d4b78"  // LED Strip Digital/Pixel
          // Removed mixed categories that include controllers:
          // "16d65c88-9b83-4cd1-b5bb-145f1912e9fa" - LED Strip Digital/Pixel, LED Controllers
          // "bb34405e-02ab-4f4d-8394-a1fc7b7c3cb4" - LED Controllers, LED Strip Digital/Pixel
        ];
        conditions.push(inArray(products.categoryId, ledStripCategoryIds));
      } else {
        conditions.push(eq(products.categoryId, categoryId));
      }
    }
    
    if (kind) {
      conditions.push(eq(products.kind, kind));
    }
    
    if (search) {
      const searchTerm = search.toLowerCase();
      const searchCondition = or(
        like(sql`lower(${products.name})`, `%${searchTerm}%`),
        like(sql`lower(${products.description})`, `%${searchTerm}%`),
        like(sql`lower(${products.sku})`, `%${searchTerm}%`)
      );
      if (searchCondition) {
        conditions.push(searchCondition);
      }
    }
    
    return await db
      .select()
      .from(products)
      .where(and(...conditions))
      .orderBy(products.name);
  }

  async getProduct(id: string): Promise<Product | undefined> {
    const [product] = await db.select().from(products).where(eq(products.id, id));
    return product;
  }

  async getProductVariants(parentProductId: string): Promise<Product[]> {
    const variants = await db
      .select()
      .from(products)
      .where(and(
        eq(products.parentProductId, parentProductId),
        eq(products.isVariant, true),
        eq(products.isActive, true)
      ))
      .orderBy(products.sortOrder, products.name);
    
    return variants;
  }

  async getProductWithVariants(id: string): Promise<{ product: Product | undefined; variants: Product[]; selectedVariantId?: string; selectedVariant?: Product }> {
    const product = await this.getProduct(id);
    if (!product) {
      return { product: undefined, variants: [] };
    }
    
    // Helper function to extract kelvin/voltage values from attributes
    const extractVariantAttributes = (variant: Product) => {
      const attributes = variant.attributes as any;
      const result = { ...variant } as any;
      
      if (attributes?.kelvinValue) {
        // Extract numeric part from "3000K" -> 3000
        const kelvinMatch = attributes.kelvinValue.match(/(\d+)/);
        if (kelvinMatch) {
          result.kelvin = parseInt(kelvinMatch[1]);
        }
      }
      
      if (attributes?.voltageValue) {
        // Extract numeric part from "12V" -> 12
        const voltageMatch = attributes.voltageValue.match(/(\d+)/);
        if (voltageMatch) {
          result.voltage = parseInt(voltageMatch[1]);
        }
      }
      
      return result;
    };
    
    // If this is a variant, get the master product and its variants
    if (product.isVariant && product.parentProductId) {
      const masterProduct = await this.getProduct(product.parentProductId);
      const rawVariants = await this.getProductVariants(product.parentProductId);
      const variants = rawVariants.map(extractVariantAttributes);
      const selectedVariant = extractVariantAttributes(product);
      
      return { 
        product: masterProduct, 
        variants, 
        selectedVariantId: id,
        selectedVariant
      };
    }
    
    // If this is a master product, get its variants
    const rawVariants = await this.getProductVariants(id);
    const variants = rawVariants.map(extractVariantAttributes);
    return { product, variants };
  }

  async getProductBySku(sku: string): Promise<Product | undefined> {
    const [product] = await db.select().from(products).where(eq(products.sku, sku));
    return product;
  }

  async createProduct(product: InsertProduct | InsertProductWithAttributes): Promise<Product> {
    const [newProduct] = await db.insert(products).values(product).returning();
    return newProduct;
  }

  async updateProduct(id: string, product: Partial<InsertProduct>): Promise<Product | undefined> {
    const [updatedProduct] = await db
      .update(products)
      .set({ ...product, updatedAt: new Date() })
      .where(eq(products.id, id))
      .returning();
    return updatedProduct;
  }

  async deleteProduct(id: string): Promise<boolean> {
    const result = await db.delete(products).where(eq(products.id, id));
    return Boolean(result.rowCount);
  }


  // Cart operations
  async getCartItems(userId: string): Promise<(CartItem & { product: Product })[]> {
    const rows = await db
      .select()
      .from(cartItems)
      .innerJoin(products, eq(cartItems.productId, products.id))
      .where(eq(cartItems.userId, userId))
      .orderBy(cartItems.createdAt);
    
    // Transform Drizzle join result into expected shape
    return rows.map(r => ({ ...r.cart_items, product: r.products }));
  }

  async addToCart(cartItem: InsertCartItem | InsertCartItemWithConfig): Promise<CartItem> {
    // For configured items (like LED strips), always create new entries
    // even if the same product exists with different configurations
    if ('config' in cartItem && cartItem.config) {
      const [newItem] = await db.insert(cartItems).values(cartItem).returning();
      return newItem;
    }

    // For standard products, check if item already exists in cart
    const [existingItem] = await db
      .select()
      .from(cartItems)
      .where(and(
        eq(cartItems.userId, cartItem.userId),
        eq(cartItems.productId, cartItem.productId)
      ));

    if (existingItem) {
      // Update quantity
      const [updatedItem] = await db
        .update(cartItems)
        .set({ 
          quantity: existingItem.quantity + cartItem.quantity,
          updatedAt: new Date()
        })
        .where(eq(cartItems.id, existingItem.id))
        .returning();
      return updatedItem;
    } else {
      // Create new cart item
      const [newItem] = await db.insert(cartItems).values(cartItem).returning();
      return newItem;
    }
  }

  async updateCartItem(id: string, quantity: number): Promise<CartItem | undefined> {
    const [updatedItem] = await db
      .update(cartItems)
      .set({ quantity, updatedAt: new Date() })
      .where(eq(cartItems.id, id))
      .returning();
    return updatedItem;
  }

  async removeFromCart(id: string): Promise<boolean> {
    const result = await db.delete(cartItems).where(eq(cartItems.id, id));
    return Boolean(result.rowCount && result.rowCount > 0);
  }

  async clearCart(userId: string): Promise<boolean> {
    const result = await db.delete(cartItems).where(eq(cartItems.userId, userId));
    return Boolean(result.rowCount !== null && result.rowCount >= 0);
  }

  // Power calculation operations
  async getCartPowerSummary(userId: string): Promise<PowerSummary[]> {
    const cartItemsData = await db
      .select()
      .from(cartItems)
      .innerJoin(products, eq(cartItems.productId, products.id))
      .where(eq(cartItems.userId, userId));

    // Group by voltage and calculate total watts
    const voltageGroups: { [voltage: string]: number } = {};

    for (const item of cartItemsData) {
      const product = item.products;
      const cartItem = item.cart_items;

      // Only process LED strips for power calculation
      if (product.kind === 'led_strip' && product.attributes) {
        const attributes = product.attributes as any;
        const config = cartItem.config as any;
        
        if (attributes.voltage && attributes.wattPerMeter && config?.lengthMm) {
          const lengthMeters = config.lengthMm / 1000;
          const wattsPerItem = lengthMeters * attributes.wattPerMeter;
          const totalWatts = wattsPerItem * cartItem.quantity;
          
          const voltage = attributes.voltage.toString();
          voltageGroups[voltage] = (voltageGroups[voltage] || 0) + totalWatts;
        }
      }
    }

    return Object.entries(voltageGroups).map(([voltage, totalWatts]) => ({
      voltage: voltage as "12" | "24",
      totalWatts,
      requiredWattsWithHeadroom: Math.ceil(totalWatts * 1.3), // 30% headroom
    }));
  }

  async getPowerSupplyRecommendations(powerSummary: PowerSummary[]): Promise<PowerSupplyRecommendation[]> {
    const recommendations: PowerSupplyRecommendation[] = [];

    for (const summary of powerSummary) {
      // Find power supplies for this voltage
      const powerSupplies = await db
        .select()
        .from(products)
        .where(and(
          eq(products.kind, 'power_supply'),
          eq(products.isActive, true)
        ));

      // Filter by voltage and find best match
      const matchingPSUs = powerSupplies.filter(psu => {
        const attributes = psu.attributes as any;
        return attributes?.voltage === summary.voltage;
      });

      // Sort by capacity and find the smallest adequate PSU
      const sortedPSUs = matchingPSUs
        .map(psu => {
          const attributes = psu.attributes as any;
          return {
            psu,
            capacity: attributes.capacityWatts || 0,
          };
        })
        .filter(item => item.capacity >= summary.requiredWattsWithHeadroom)
        .sort((a, b) => a.capacity - b.capacity);

      if (sortedPSUs.length > 0) {
        const bestPSU = sortedPSUs[0];
        recommendations.push({
          voltage: summary.voltage,
          powerSupply: bestPSU.psu,
          isAdequate: true,
          utilizationPercent: Math.round((summary.totalWatts / bestPSU.capacity) * 100),
        });
      } else {
        // Find the largest available PSU for this voltage
        const largestPSU = matchingPSUs
          .map(psu => {
            const attributes = psu.attributes as any;
            return {
              psu,
              capacity: attributes.capacityWatts || 0,
            };
          })
          .sort((a, b) => b.capacity - a.capacity)[0];

        if (largestPSU) {
          recommendations.push({
            voltage: summary.voltage,
            powerSupply: largestPSU.psu,
            isAdequate: false,
            utilizationPercent: Math.round((summary.totalWatts / largestPSU.capacity) * 100),
          });
        }
      }
    }

    return recommendations;
  }

  // Order operations
  async getOrders(userId?: string): Promise<(Order & { orderItems: (OrderItem & { product: Product })[] })[]> {
    const ordersList = userId 
      ? await db.select().from(orders).where(eq(orders.userId, userId)).orderBy(desc(orders.createdAt))
      : await db.select().from(orders).orderBy(desc(orders.createdAt));
    
    // Get order items for each order
    const ordersWithItems = await Promise.all(
      ordersList.map(async (order) => {
        const items = await db
          .select()
          .from(orderItems)
          .innerJoin(products, eq(orderItems.productId, products.id))
          .where(eq(orderItems.orderId, order.id));
        
        return {
          ...order,
          orderItems: items.map(item => ({
            ...item.order_items,
            product: item.products
          }))
        };
      })
    );
    
    return ordersWithItems;
  }

  async getOrder(id: string): Promise<(Order & { orderItems: (OrderItem & { product: Product })[] }) | undefined> {
    const [order] = await db.select().from(orders).where(eq(orders.id, id));
    
    if (!order) return undefined;
    
    const items = await db
      .select()
      .from(orderItems)
      .innerJoin(products, eq(orderItems.productId, products.id))
      .where(eq(orderItems.orderId, order.id));
    
    return {
      ...order,
      orderItems: items.map(item => ({
        ...item.order_items,
        product: item.products
      }))
    };
  }

  async getOrderByNumber(orderNumber: string): Promise<(Order & { orderItems: (OrderItem & { product: Product })[] }) | undefined> {
    const [order] = await db.select().from(orders).where(eq(orders.orderNumber, orderNumber));
    
    if (!order) return undefined;
    
    const items = await db
      .select()
      .from(orderItems)
      .innerJoin(products, eq(orderItems.productId, products.id))
      .where(eq(orderItems.orderId, order.id));
    
    return {
      ...order,
      orderItems: items.map(item => ({
        ...item.order_items,
        product: item.products
      }))
    };
  }

  async createOrder(order: InsertOrder): Promise<Order> {
    // Generate order number
    const orderNumber = `EFX-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`;
    
    const [newOrder] = await db
      .insert(orders)
      .values({ ...order, orderNumber })
      .returning();
    return newOrder;
  }

  async updateOrderStatus(id: string, status: string, paymentId?: string, squareOrderId?: string): Promise<Order | undefined> {
    const updateData: any = { status, updatedAt: new Date() };
    if (paymentId) updateData.paymentId = paymentId;
    if (squareOrderId) updateData.squareOrderId = squareOrderId;
    
    const [updatedOrder] = await db
      .update(orders)
      .set(updateData)
      .where(eq(orders.id, id))
      .returning();
    return updatedOrder;
  }

  // Newsletter operations
  async subscribeNewsletter(newsletter: InsertNewsletter): Promise<Newsletter> {
    const [newSubscription] = await db
      .insert(newsletters)
      .values(newsletter)
      .onConflictDoUpdate({
        target: newsletters.email,
        set: { isActive: true }
      })
      .returning();
    return newSubscription;
  }

  async getNewsletterSubscriptions(): Promise<Newsletter[]> {
    return await db
      .select()
      .from(newsletters)
      .where(eq(newsletters.isActive, true))
      .orderBy(desc(newsletters.createdAt));
  }

  // Wishlist operations
  async getWishlistItems(userId: string): Promise<(WishlistItem & { product: Product })[]> {
    const items = await db
      .select()
      .from(wishlistItems)
      .innerJoin(products, eq(wishlistItems.productId, products.id))
      .where(eq(wishlistItems.userId, userId))
      .orderBy(desc(wishlistItems.createdAt));
    
    return items.map(item => ({
      ...item.wishlist_items,
      product: item.products
    }));
  }

  async addToWishlist(wishlistItem: InsertWishlistItem): Promise<WishlistItem> {
    const [newItem] = await db
      .insert(wishlistItems)
      .values(wishlistItem)
      .onConflictDoNothing({
        target: [wishlistItems.userId, wishlistItems.productId]
      })
      .returning();
    
    // If no item was returned (conflict occurred), fetch the existing one
    if (!newItem) {
      const [existing] = await db
        .select()
        .from(wishlistItems)
        .where(
          and(
            eq(wishlistItems.userId, wishlistItem.userId),
            eq(wishlistItems.productId, wishlistItem.productId)
          )
        )
        .limit(1);
      return existing;
    }
    
    return newItem;
  }

  async removeFromWishlist(userId: string, productId: string): Promise<boolean> {
    const result = await db
      .delete(wishlistItems)
      .where(
        and(
          eq(wishlistItems.userId, userId),
          eq(wishlistItems.productId, productId)
        )
      )
      .returning();
    return result.length > 0;
  }

  async isInWishlist(userId: string, productId: string): Promise<boolean> {
    const result = await db
      .select()
      .from(wishlistItems)
      .where(
        and(
          eq(wishlistItems.userId, userId),
          eq(wishlistItems.productId, productId)
        )
      )
      .limit(1);
    return result.length > 0;
  }

  // Recently Viewed Products operations
  async getRecentlyViewedProducts(userId: string, limit: number = 10): Promise<(RecentlyViewedProduct & { product: Product })[]> {
    const items = await db
      .select()
      .from(recentlyViewedProducts)
      .innerJoin(products, eq(recentlyViewedProducts.productId, products.id))
      .where(eq(recentlyViewedProducts.userId, userId))
      .orderBy(desc(recentlyViewedProducts.viewedAt))
      .limit(limit);
    
    return items.map(item => ({
      ...item.recently_viewed_products,
      product: item.products
    }));
  }

  async trackRecentlyViewedProduct(recentlyViewed: InsertRecentlyViewedProduct): Promise<void> {
    // Use ON CONFLICT to update the viewedAt timestamp if the user-product pair already exists
    await db
      .insert(recentlyViewedProducts)
      .values(recentlyViewed)
      .onConflictDoUpdate({
        target: [recentlyViewedProducts.userId, recentlyViewedProducts.productId],
        set: {
          viewedAt: new Date()
        }
      });
  }
}

export const storage = new DatabaseStorage();
