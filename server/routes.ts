import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { 
  insertProductSchema, 
  insertProductWithAttributesSchema,
  insertCategorySchema, 
  insertCartItemSchema,
  insertCartItemWithConfigSchema,
  insertNewsletterSchema,
  insertWishlistItemSchema,
  insertRecentlyViewedProductSchema,
  ledStripConfigSchema,
  products,
  orderItems
} from "@shared/schema";
import { db } from "./db";
import { eq } from "drizzle-orm";
import { z } from "zod";
import {
  ObjectStorageService,
  ObjectNotFoundError,
} from "./objectStorage";
import { ObjectPermission } from "./objectAcl";

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Categories
  app.get('/api/categories', async (req, res) => {
    try {
      const categories = await storage.getCategories();
      res.json(categories);
    } catch (error) {
      console.error("Error fetching categories:", error);
      res.status(500).json({ message: "Failed to fetch categories" });
    }
  });

  app.post('/api/categories', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const categoryData = insertCategorySchema.parse(req.body);
      const category = await storage.createCategory(categoryData);
      res.json(category);
    } catch (error) {
      console.error("Error creating category:", error);
      res.status(500).json({ message: "Failed to create category" });
    }
  });

  // Products
  app.get('/api/products', async (req: any, res) => {
    try {
      const { categoryId, search, kind } = req.query;
      const products = await storage.getProducts(
        categoryId as string,
        search as string,
        kind as string
      );
      
      // Hide prices for non-authenticated users
      const isUserAuthenticated = req.user?.claims?.sub;
      const productsWithPricing = isUserAuthenticated 
        ? products 
        : products.map(p => ({ ...p, price: "0" }));
      
      res.json(productsWithPricing);
    } catch (error) {
      console.error("Error fetching products:", error);
      res.status(500).json({ message: "Failed to fetch products" });
    }
  });

  app.get('/api/products/:id', async (req: any, res) => {
    try {
      const { product, variants, selectedVariantId, selectedVariant } = await storage.getProductWithVariants(req.params.id);
      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }
      
      // Hide prices for non-authenticated users
      const isUserAuthenticated = req.user?.claims?.sub;
      const productWithPricing = isUserAuthenticated ? product : { ...product, price: "0" };
      const variantsWithPricing = isUserAuthenticated 
        ? variants 
        : variants.map(v => ({ ...v, price: "0" }));
      const selectedVariantWithPricing = selectedVariant && !isUserAuthenticated 
        ? { ...selectedVariant, price: "0" } 
        : selectedVariant;
      
      // Return denormalized ProductWithDetails structure expected by frontend
      res.json({ 
        ...productWithPricing,
        // Ensure arrays and objects are properly formatted
        images: productWithPricing.images || (productWithPricing.imageUrl ? [productWithPricing.imageUrl] : []),
        specifications: productWithPricing.specifications || {},
        downloads: productWithPricing.downloads || [],
        relatedProducts: productWithPricing.relatedProducts || {},
        variants: variantsWithPricing,
        selectedVariantId,
        selectedVariant: selectedVariantWithPricing
      });
    } catch (error) {
      console.error("Error fetching product:", error);
      res.status(500).json({ message: "Failed to fetch product" });
    }
  });

  app.post('/api/products', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const productData = insertProductSchema.parse(req.body);
      const product = await storage.createProduct(productData);
      res.json(product);
    } catch (error) {
      console.error("Error creating product:", error);
      res.status(500).json({ message: "Failed to create product" });
    }
  });

  app.put('/api/products/:id', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const productData = insertProductSchema.partial().parse(req.body);
      const product = await storage.updateProduct(req.params.id, productData);
      
      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }
      
      res.json(product);
    } catch (error) {
      console.error("Error updating product:", error);
      res.status(500).json({ message: "Failed to update product" });
    }
  });

  // Bulk update products
  app.post('/api/products/bulk-update', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { productIds, updates } = req.body;
      
      if (!productIds || !Array.isArray(productIds) || productIds.length === 0) {
        return res.status(400).json({ message: "Invalid product IDs" });
      }

      if (!updates || typeof updates !== 'object') {
        return res.status(400).json({ message: "Invalid updates data" });
      }

      let successCount = 0;
      const errors: string[] = [];

      for (const productId of productIds) {
        try {
          const product = await storage.getProduct(productId);
          if (!product) {
            errors.push(`Product ${productId} not found`);
            continue;
          }

          const updateData: any = {};

          // Handle category update
          if (updates.categoryId) {
            updateData.categoryId = updates.categoryId;
          }

          // Handle active status update
          if (typeof updates.isActive === 'boolean') {
            updateData.isActive = updates.isActive;
          }

          // Handle price adjustment
          if (updates.priceAdjustment) {
            const currentPrice = parseFloat(product.price);
            const { value, type } = updates.priceAdjustment;
            
            // Ensure value is a valid number
            const adjustmentValue = Number(value);
            if (!Number.isFinite(adjustmentValue)) {
              errors.push(`Invalid price adjustment value for product ${productId}`);
              continue;
            }
            
            let newPrice = currentPrice;
            if (type === 'percentage') {
              newPrice = currentPrice * (1 + adjustmentValue / 100);
            } else if (type === 'fixed') {
              newPrice = currentPrice + adjustmentValue;
            }
            
            // Ensure price doesn't go negative
            if (newPrice < 0) {
              errors.push(`Price adjustment for product ${productId} would result in negative price`);
              continue;
            }
            
            updateData.price = newPrice.toFixed(2);
          }

          await storage.updateProduct(productId, updateData);
          successCount++;
        } catch (error) {
          console.error(`Error updating product ${productId}:`, error);
          errors.push(`Failed to update product ${productId}`);
        }
      }

      res.json({
        success: true,
        updated: successCount,
        failed: errors.length,
        errors: errors.slice(0, 10) // Limit errors to first 10
      });
    } catch (error) {
      console.error("Error bulk updating products:", error);
      res.status(500).json({ message: "Failed to bulk update products" });
    }
  });

  // Products Import from CSV
  app.post('/api/products/import', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { products } = req.body;
      if (!products || !Array.isArray(products)) {
        return res.status(400).json({ message: "Invalid products data" });
      }

      let processed = 0;
      let created = 0;
      let updated = 0;
      let categoriesCreated = 0;
      const errors: string[] = [];
      const createdCategories = new Map<string, string>(); // slug -> id

      for (let rowIndex = 0; rowIndex < products.length; rowIndex++) {
        const row = products[rowIndex];
        try {
          // Extract and clean product data from CSV row
          const itemName = row["Item Name"]?.trim();
          const variationName = row["Variation Name"]?.trim();
          const sku = row["SKU"]?.trim();
          const description = row["Description"]?.trim();
          const categories = row["Categories"]?.trim();
          const price = parseFloat(row["Price"] || "0");
          // Default to active unless explicitly marked as not sellable
          const sellableValue = row["Sellable"]?.toLowerCase();
          const isActive = sellableValue !== "n" && sellableValue !== "no";

          // Skip if no name or invalid price
          if (!itemName || price <= 0) {
            errors.push(`Skipped row ${rowIndex + 1}: Missing name or invalid price`);
            continue;
          }

          // Count as processed only after validation passes
          processed++;

          // Build product name (combine item name + variation if exists)
          let productName = itemName;
          if (variationName && variationName !== "Regular") {
            productName = `${itemName} - ${variationName}`;
          }

          // Handle category creation/lookup
          let categoryId = null;
          if (categories) {
            const categorySlug = categories.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
            
            // Check if we already created this category
            if (createdCategories.has(categorySlug)) {
              categoryId = createdCategories.get(categorySlug);
            } else {
              // Check if category exists in database
              let category = await storage.getCategoryBySlug(categorySlug);
              
              if (!category) {
                // Create new category
                try {
                  category = await storage.createCategory({
                    name: categories,
                    slug: categorySlug,
                    description: `Category for ${categories} products`
                  });
                  categoriesCreated++;
                  createdCategories.set(categorySlug, category.id);
                } catch (error) {
                  console.error("Error creating category:", error);
                  errors.push(`Failed to create category: ${categories} (row ${rowIndex + 1})`);
                  continue;
                }
              } else {
                createdCategories.set(categorySlug, category.id);
              }
              
              categoryId = category.id;
            }
          }

          // Prepare product data
          const productData = {
            name: productName,
            description: description || `${productName} - Professional LED component`,
            sku: sku || undefined,
            price: price.toString(),
            categoryId,
            isActive
          };

          // Check if product exists by SKU
          let existingProduct = null;
          if (sku) {
            existingProduct = await storage.getProductBySku(sku);
          }

          if (existingProduct) {
            // Update existing product
            await storage.updateProduct(existingProduct.id, productData);
            updated++;
          } else {
            // Create new product
            await storage.createProduct(productData);
            created++;
          }

        } catch (error) {
          console.error(`Error processing row ${rowIndex + 1}:`, error);
          errors.push(`Row ${rowIndex + 1}: ${error instanceof Error ? error.message : "Unknown error"}`);
        }
      }

      res.json({
        processed,
        created,
        updated,
        categoriesCreated,
        errors: errors.slice(0, 10) // Limit errors to first 10
      });

    } catch (error) {
      console.error("Error importing products:", error);
      res.status(500).json({ message: "Failed to import products" });
    }
  });

  // Cart
  app.get('/api/cart', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const cartItems = await storage.getCartItems(userId);
      res.json(cartItems);
    } catch (error) {
      console.error("Error fetching cart:", error);
      res.status(500).json({ message: "Failed to fetch cart" });
    }
  });

  app.post('/api/cart', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      // Check if this is a configured item (LED strip with custom length)
      const hasConfig = req.body.config || req.body.label;
      
      if (hasConfig) {
        // Calculate unit price based on configuration
        let unitPrice = req.body.unitPrice;
        
        if (req.body.config?.lengthMm && req.body.productId) {
          const product = await storage.getProduct(req.body.productId);
          if (product?.attributes && product.kind === 'led_strip') {
            const attributes = product.attributes as any;
            if (attributes.pricePerMeter) {
              const lengthMeters = req.body.config.lengthMm / 1000;
              // Round to cut increment if specified
              const cutIncrement = attributes.cutIncrementMm || 50;
              const roundedLengthMm = Math.ceil(req.body.config.lengthMm / cutIncrement) * cutIncrement;
              const roundedLengthMeters = roundedLengthMm / 1000;
              unitPrice = (roundedLengthMeters * attributes.pricePerMeter).toFixed(2);
            }
          }
        }
        
        const cartItemData = insertCartItemWithConfigSchema.parse({
          ...req.body,
          userId,
          unitPrice
        });
        
        const cartItem = await storage.addToCart(cartItemData);
        res.json(cartItem);
      } else {
        // Standard cart item
        const cartItemData = insertCartItemSchema.parse({
          ...req.body,
          userId
        });
        
        const cartItem = await storage.addToCart(cartItemData);
        res.json(cartItem);
      }
    } catch (error) {
      console.error("Error adding to cart:", error);
      res.status(500).json({ message: "Failed to add to cart" });
    }
  });

  app.put('/api/cart/:id', isAuthenticated, async (req: any, res) => {
    try {
      const { quantity } = req.body;
      const cartItem = await storage.updateCartItem(req.params.id, quantity);
      
      if (!cartItem) {
        return res.status(404).json({ message: "Cart item not found" });
      }
      
      res.json(cartItem);
    } catch (error) {
      console.error("Error updating cart item:", error);
      res.status(500).json({ message: "Failed to update cart item" });
    }
  });

  app.delete('/api/cart/:id', isAuthenticated, async (req: any, res) => {
    try {
      const success = await storage.removeFromCart(req.params.id);
      if (!success) {
        return res.status(404).json({ message: "Cart item not found" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Error removing from cart:", error);
      res.status(500).json({ message: "Failed to remove from cart" });
    }
  });

  app.delete('/api/cart', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      await storage.clearCart(userId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error clearing cart:", error);
      res.status(500).json({ message: "Failed to clear cart" });
    }
  });

  // Power calculation endpoints
  app.get('/api/cart/power-summary', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const powerSummary = await storage.getCartPowerSummary(userId);
      res.json(powerSummary);
    } catch (error) {
      console.error("Error calculating power summary:", error);
      res.status(500).json({ message: "Failed to calculate power summary" });
    }
  });

  app.get('/api/power-supply/recommendations', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const powerSummary = await storage.getCartPowerSummary(userId);
      const recommendations = await storage.getPowerSupplyRecommendations(powerSummary);
      res.json(recommendations);
    } catch (error) {
      console.error("Error getting power supply recommendations:", error);
      res.status(500).json({ message: "Failed to get power supply recommendations" });
    }
  });

  // Orders
  app.get('/api/orders', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      // Admin can see all orders, regular users only their own
      const orders = await storage.getOrders(user?.isAdmin ? undefined : userId);
      res.json(orders);
    } catch (error) {
      console.error("Error fetching orders:", error);
      res.status(500).json({ message: "Failed to fetch orders" });
    }
  });

  app.get('/api/orders/:id', isAuthenticated, async (req: any, res) => {
    try {
      const order = await storage.getOrder(req.params.id);
      if (!order) {
        return res.status(404).json({ message: "Order not found" });
      }
      
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      // Users can only see their own orders (unless admin)
      if (!user?.isAdmin && order.userId !== userId) {
        return res.status(403).json({ message: "Access denied" });
      }
      
      res.json(order);
    } catch (error) {
      console.error("Error fetching order:", error);
      res.status(500).json({ message: "Failed to fetch order" });
    }
  });

  app.get('/api/orders/track/:orderNumber', async (req, res) => {
    try {
      const order = await storage.getOrderByNumber(req.params.orderNumber);
      if (!order) {
        return res.status(404).json({ message: "Order not found" });
      }
      
      // Return limited info for order tracking
      res.json({
        orderNumber: order.orderNumber,
        status: order.status,
        createdAt: order.createdAt,
        total: order.total,
        orderItems: order.orderItems.map(item => ({
          productName: item.product.name,
          quantity: item.quantity,
          price: item.price
        }))
      });
    } catch (error) {
      console.error("Error tracking order:", error);
      res.status(500).json({ message: "Failed to track order" });
    }
  });

  // Checkout/Payment
  app.post('/api/checkout', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { shippingAddress, billingAddress, selectedPSUs = [] } = req.body;
      
      // Get cart items
      const cartItems = await storage.getCartItems(userId);
      if (cartItems.length === 0) {
        return res.status(400).json({ message: "Cart is empty" });
      }
      
      // Calculate cart subtotal with unit prices for configured items
      const cartSubtotal = cartItems.reduce((sum, item) => {
        const price = item.unitPrice || item.product.price;
        return sum + (parseFloat(price) * item.quantity);
      }, 0);
      
      // Validate and calculate PSU total
      let psuTotal = 0;
      const selectedPSUProducts = [];
      if (selectedPSUs.length > 0) {
        // Validate PSU IDs are UUIDs
        for (const psuId of selectedPSUs) {
          if (typeof psuId !== 'string' || psuId.length === 0) {
            return res.status(400).json({ message: "Invalid PSU selection" });
          }
        }
        
        // Get and validate PSU products
        for (const psuId of selectedPSUs) {
          const psuProduct = await db.query.products.findFirst({
            where: eq(products.id, psuId)
          });
          
          if (!psuProduct) {
            return res.status(400).json({ message: "Selected PSU not found" });
          }
          
          if (psuProduct.kind !== 'power_supply') {
            return res.status(400).json({ message: "Selected item is not a power supply" });
          }
          
          selectedPSUProducts.push(psuProduct);
          psuTotal += parseFloat(psuProduct.price);
        }
      }
      
      const subtotal = cartSubtotal + psuTotal;
      const tax = subtotal * 0.1; // 10% tax
      const shipping = subtotal > 100 ? 0 : 15; // Free shipping over $100
      const total = subtotal + tax + shipping;
      
      // Create order
      const order = await storage.createOrder({
        userId,
        status: "pending",
        subtotal: subtotal.toString(),
        tax: tax.toString(),
        shipping: shipping.toString(),
        total: total.toString(),
        shippingAddress,
        billingAddress
      });
      
      // Add cart items to order
      for (const cartItem of cartItems) {
        const price = cartItem.unitPrice || cartItem.product.price;
        await db.insert(orderItems).values({
          orderId: order.id,
          productId: cartItem.productId,
          quantity: cartItem.quantity,
          price: price,
          config: cartItem.config,
          label: cartItem.label
        });
      }
      
      // Add PSU items to order
      for (const psuProduct of selectedPSUProducts) {
        await db.insert(orderItems).values({
          orderId: order.id,
          productId: psuProduct.id,
          quantity: 1,
          price: psuProduct.price
        });
      }
      
      // Clear cart
      await storage.clearCart(userId);
      
      res.json({ orderId: order.id, total: order.total });
    } catch (error) {
      console.error("Error creating order:", error);
      res.status(500).json({ message: "Failed to create order" });
    }
  });

  // Newsletter
  app.post('/api/newsletter', async (req, res) => {
    try {
      const newsletterData = insertNewsletterSchema.parse(req.body);
      const subscription = await storage.subscribeNewsletter(newsletterData);
      res.json(subscription);
    } catch (error) {
      console.error("Error subscribing to newsletter:", error);
      res.status(500).json({ message: "Failed to subscribe to newsletter" });
    }
  });

  // Wishlist
  app.get('/api/wishlist', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const wishlistItems = await storage.getWishlistItems(userId);
      res.json(wishlistItems);
    } catch (error) {
      console.error("Error fetching wishlist:", error);
      res.status(500).json({ message: "Failed to fetch wishlist" });
    }
  });

  app.post('/api/wishlist', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const wishlistItemData = insertWishlistItemSchema.parse({
        ...req.body,
        userId
      });
      const wishlistItem = await storage.addToWishlist(wishlistItemData);
      res.json(wishlistItem);
    } catch (error) {
      console.error("Error adding to wishlist:", error);
      res.status(500).json({ message: "Failed to add to wishlist" });
    }
  });

  app.delete('/api/wishlist/:productId', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { productId } = req.params;
      const success = await storage.removeFromWishlist(userId, productId);
      if (!success) {
        return res.status(404).json({ message: "Wishlist item not found" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Error removing from wishlist:", error);
      res.status(500).json({ message: "Failed to remove from wishlist" });
    }
  });

  app.get('/api/wishlist/check/:productId', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { productId } = req.params;
      const isInWishlist = await storage.isInWishlist(userId, productId);
      res.json({ isInWishlist });
    } catch (error) {
      console.error("Error checking wishlist:", error);
      res.status(500).json({ message: "Failed to check wishlist" });
    }
  });

  // Recently Viewed Products
  app.get('/api/recently-viewed', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const limit = parseInt(req.query.limit as string) || 10;
      const recentlyViewed = await storage.getRecentlyViewedProducts(userId, limit);
      
      // Hide prices for non-authenticated users (though this endpoint requires auth)
      res.json(recentlyViewed);
    } catch (error) {
      console.error("Error fetching recently viewed:", error);
      res.status(500).json({ message: "Failed to fetch recently viewed products" });
    }
  });

  app.post('/api/recently-viewed', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const recentlyViewedData = insertRecentlyViewedProductSchema.parse({
        ...req.body,
        userId
      });
      await storage.trackRecentlyViewedProduct(recentlyViewedData);
      res.json({ success: true });
    } catch (error) {
      console.error("Error tracking recently viewed:", error);
      res.status(500).json({ message: "Failed to track recently viewed product" });
    }
  });

  // Contact form
  app.post('/api/contact', async (req, res) => {
    try {
      const contactData = z.object({
        name: z.string().min(1, "Name is required"),
        email: z.string().email("Valid email is required"),
        phone: z.string().optional(),
        message: z.string().min(1, "Message is required"),
        productId: z.string().optional(),
        productName: z.string().optional(),
        subject: z.string().optional(),
      }).parse(req.body);

      // In a real application, you would:
      // 1. Send an email to the business
      // 2. Store the inquiry in a database
      // 3. Send a confirmation email to the customer
      
      // For now, just log the contact submission
      console.log("Contact form submission:", {
        ...contactData,
        timestamp: new Date().toISOString()
      });

      res.json({ 
        message: "Contact form submitted successfully",
        success: true 
      });
    } catch (error) {
      console.error("Error processing contact form:", error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ 
          message: "Validation error", 
          errors: error.errors 
        });
      } else {
        res.status(500).json({ message: "Failed to process contact form" });
      }
    }
  });

  // Admin routes - SECURE BOOTSTRAP: Only for initial admin setup
  app.post('/api/admin/make-self-admin', isAuthenticated, async (req: any, res) => {
    try {
      // Security check: Only allow in development or with valid bootstrap token
      const isDevelopment = process.env.NODE_ENV === 'development';
      const secret = process.env.ADMIN_BOOTSTRAP_SECRET;
      const header = req.headers['x-admin-bootstrap'];
      const hasValidToken = typeof secret === 'string' && secret.length > 0 && 
                           typeof header === 'string' && header === secret;
      
      if (!isDevelopment && !hasValidToken) {
        return res.status(403).json({ message: "Admin bootstrap not allowed in production without valid token" });
      }

      const userId = req.user.claims.sub;
      const userEmail = req.user.claims.email;
      
      if (!userId || !userEmail) {
        return res.status(400).json({ message: "User claims incomplete" });
      }

      // Get current user and update their admin status
      const currentUser = await storage.getUser(userId);
      if (!currentUser) {
        return res.status(404).json({ message: "User not found" });
      }

      const updatedUser = await storage.updateUserAdminStatus(userEmail, true);
      if (!updatedUser) {
        return res.status(500).json({ message: "Failed to update admin status" });
      }

      console.log(`[SECURITY] Admin bootstrap used: ${userEmail} granted admin access`);
      
      res.json({ 
        message: "Successfully granted admin access",
        email: updatedUser.email,
        isAdmin: updatedUser.isAdmin
      });
    } catch (error) {
      console.error("Error granting admin access:", error);
      res.status(500).json({ message: "Failed to grant admin access" });
    }
  });

  app.get('/api/admin/stats', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }
      
      // Get basic stats - you would implement actual counting logic
      const stats = {
        totalOrders: 0,
        totalRevenue: 0,
        totalProducts: 0,
        totalCustomers: 0
      };
      
      res.json(stats);
    } catch (error) {
      console.error("Error fetching admin stats:", error);
      res.status(500).json({ message: "Failed to fetch admin stats" });
    }
  });

  // Object storage endpoints for file access (supports both public and private objects)
  app.get("/objects/:objectPath(*)", async (req: any, res) => {
    const userId = req.user?.claims?.sub;
    const objectStorageService = new ObjectStorageService();
    try {
      const objectFile = await objectStorageService.getObjectEntityFile(
        req.path,
      );
      const canAccess = await objectStorageService.canAccessObjectEntity({
        objectFile,
        userId: userId,
        requestedPermission: ObjectPermission.READ,
      });
      if (!canAccess) {
        return res.sendStatus(401);
      }
      objectStorageService.downloadObject(objectFile, res);
    } catch (error) {
      console.error("Error checking object access:", error);
      if (error instanceof ObjectNotFoundError) {
        return res.sendStatus(404);
      }
      return res.sendStatus(500);
    }
  });

  app.post("/api/objects/upload", isAuthenticated, async (req: any, res) => {
    const objectStorageService = new ObjectStorageService();
    const uploadURL = await objectStorageService.getObjectEntityUploadURL();
    res.json({ uploadURL });
  });

  app.put("/api/product-images", isAuthenticated, async (req: any, res) => {
    if (!req.body.imageURL) {
      return res.status(400).json({ error: "imageURL is required" });
    }

    const userId = req.user?.claims?.sub;

    try {
      const objectStorageService = new ObjectStorageService();
      const objectPath = await objectStorageService.trySetObjectEntityAclPolicy(
        req.body.imageURL,
        {
          owner: userId,
          visibility: "public",
        },
      );

      res.status(200).json({
        objectPath: objectPath,
      });
    } catch (error) {
      console.error("Error setting product image:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
