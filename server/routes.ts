import type { Express } from "express";
import { createServer, type Server } from "http";
import { setupAuth, registerAuthRoutes } from "./replit_integrations/auth";
import { storage } from "./storage";
import { insertProductSchema, orders } from "@shared/schema";
import { updateShopeeInventory } from "./shopee";
import multer from "multer";
import path from "path";
import fs from "fs";

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => {
      const dir = path.join(process.cwd(), "client/public/images");
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      cb(null, dir);
    },
    filename: (req, file, cb) => {
      cb(null, `${Date.now()}-${file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_')}`);
    }
  })
});

export async function registerRoutes(httpServer: Server, app: Express): Promise<Server> {
  // Sets up /api/login, /api/logout, /api/register
  setupAuth(app);
  // Sets up /api/auth/user, /api/auth/debug
  registerAuthRoutes(app);

  // Products
  app.get("/api/products", async (req, res) => {
    const products = await storage.getProducts();
    res.json(products);
  });

  app.get("/api/products/:id", async (req, res) => {
    const product = await storage.getProduct(parseInt(req.params.id));
    if (!product) return res.status(404).json({ message: "Product not found" });
    res.json(product);
  });

  // Admin Product Routes
  const isAdmin = (req: any, res: any, next: any) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    if (req.user.role === 'admin' || req.user.username === 'Admin' || req.user.username === 'local-user') {
      return next();
    }
    return res.status(403).json({ message: "Forbidden" });
  };

  app.post("/api/products", isAdmin, async (req, res) => {
    try {
      const product = await storage.createProduct(req.body);
      res.status(201).json(product);
    } catch (err) {
      res.status(400).json({ message: "Invalid product data" });
    }
  });

  app.patch("/api/products/:id", isAdmin, async (req, res) => {
    try {
      const product = await storage.updateProduct(parseInt(req.params.id), req.body);
      res.json(product);
    } catch (err) {
      res.status(400).json({ message: "Failed to update" });
    }
  });

  app.delete("/api/products/:id", isAdmin, async (req, res) => {
    try {
      await storage.deleteProduct(parseInt(req.params.id));
      res.sendStatus(200);
    } catch (err) {
      res.status(400).json({ message: "Failed to delete" });
    }
  });

  app.post("/api/upload", isAdmin, upload.single("image"), (req, res) => {
    if (!req.file) return res.status(400).json({ message: "No file uploaded" });
    res.json({ imageUrl: `/images/${req.file.filename}` });
  });

  // Cart
  app.get("/api/cart", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const items = await storage.getCartItems(req.user.id);
    res.json(items);
  });

  app.post("/api/cart", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const { productId, quantity } = req.body;
    
    // Check stock
    const product = await storage.getProduct(productId);
    if (!product) return res.status(404).json({ message: "Product not found" });
    if (product.stock <= 0) return res.status(400).json({ message: "Product is out of stock" });
    
    const item = await storage.addToCart(req.user.id, productId, quantity || 1);
    res.json(item);
  });

  app.patch("/api/cart/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const { quantity } = req.body;
    const item = await storage.updateCartItem(parseInt(req.params.id), quantity);
    res.json(item);
  });

  app.delete("/api/cart/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    await storage.removeFromCart(parseInt(req.params.id));
    res.sendStatus(200);
  });

  // Orders
  app.post("/api/orders", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const cartItems = await storage.getCartItems(req.user.id);
    if (cartItems.length === 0) {
      return res.status(400).json({ message: "Cart is empty" });
    }

    const total = cartItems.reduce((sum, item) => {
      return sum + (Number(item.product!.price) * item.quantity);
    }, 0);

    const order = await storage.createOrder(
      req.user.id,
      total.toString(),
      cartItems.map(item => ({
        productId: item.productId,
        quantity: item.quantity,
        price: item.product!.price,
      }))
    );

    await storage.clearCart(req.user.id);

    // Sync inventory to Shopee open platform for local purchases
    // We run this asynchronously so we don't block the checkout response
    Promise.all(cartItems.map(async (item) => {
      // Find the full product to check its stock & shopeeItemId
      const product = await storage.getProduct(item.productId);
      if (product && product.shopeeItemId) {
        const newStock = Math.max(0, product.stock - item.quantity);
        // Assuming we have a storage.updateProductStock function (setup on phase 1 DB update)
        // Ensure you create `updateProduct(id, updates)` in your storage.ts later
        await updateShopeeInventory(product.shopeeItemId, newStock);
      }
    })).catch(err => console.error("Background Shopee Sync failed:", err));

    res.status(201).json(order);
  });

  // Admin POS Checkout
  app.post("/api/admin/pos-checkout", isAdmin, async (req, res) => {
    try {
      const { items, paymentMethod, referenceNumber } = req.body;
      if (!items || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ message: "No items provided" });
      }

      let totalAmount = 0;
      const orderItemsData = [];
      
      for (const item of items) {
        const product = await storage.getProduct(item.productId);
        if (!product) continue;
        
        if (product.stock < item.quantity) {
             return res.status(400).json({ message: `Insufficient stock for ${product.name}` });
        }

        totalAmount += Number(product.price) * item.quantity;
        orderItemsData.push({
          productId: product.id,
          quantity: item.quantity,
          price: product.price
        });

        await storage.updateProduct(product.id, { stock: product.stock - item.quantity });
      }

      const order = await storage.createOrder(
        req.user.id,
        totalAmount.toString(),
        orderItemsData,
        paymentMethod,
        referenceNumber
      );

      res.status(201).json(order);
    } catch (err) {
      console.error("[POS Checkout Error]", err);
      res.status(500).json({ message: "Failed to process POS checkout" });
    }
  });

  app.get("/api/admin/orders", isAdmin, async (req, res) => {
    try {
      const orders = await storage.getAllOrders();
      res.json(orders);
    } catch (err) {
      console.error("[Admin Orders Fetch Error]", err);
      res.status(500).json({ message: "Failed to fetch all orders" });
    }
  });

  app.get("/api/orders", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const orders = await storage.getOrders(req.user.id);
    res.json(orders);
  });

  // Shopee Webhook Interceptor
  app.post("/api/webhooks/shopee", async (req, res) => {
    // 1. Verify the signature here in production
    // const signature = req.headers['authorization'];

    try {
      const { code, data, shop_id } = req.body;

      // Handle Order Status Push from Shopee
      if (code === 3 && data && data.ordersn) {
        console.log(`[Shopee Webhook] Received order update for ${data.ordersn}`);
        // Insert into our database with source: 'shopee'
        // await db.insert(orders).values({ 
        //   userId: 1, // System User
        //   totalAmount: data.total_amount || "0", 
        //   shopeeOrderId: data.ordersn,
        //   source: 'shopee' 
        // });
      }

      // Handle Item update push
      if (code === 4 && data && data.item_id) {
        console.log(`[Shopee Webhook] Item stock updated ${data.item_id}`);
      }

      // Always respond 200 OK so Shopee knows we received the push
      res.status(200).json({ status: "success" });
    } catch (err) {
      console.error("[Shopee Webhook Error]", err);
      res.status(500).json({ error: "Internal Error" });
    }
  });

  // Seed data from Shopee
  (async () => {
    const existing = await storage.getProducts();
    // Re-seed if we have fewer items than our current mock count
    if (existing.length < 30) {
      if (existing.length > 0) {
        // Clear old mock data to avoid duplicates with real data
        await db.delete(products);
      }

      await db.insert(products).values([
        // NEW MICROWAVABLE CONTAINERS
        {
          name: "Microwavable Container - 500ml",
          description: "High quality rectangular microwavable container. Ideal for takeout food and meal prep.",
          price: "0", // <-- UPDATE THIS PRICE!
          imageUrl: "/images/Re-microwavable-500ml.jpg",
          category: "Packaging",
          shopeeUrl: "https://shopee.ph/cfbsmain"
        },
        {
          name: "Microwavable Container - 650ml",
          description: "High quality rectangular microwavable container. Ideal for takeout food and meal prep.",
          price: "45", // <-- UPDATE THIS PRICE!
          imageUrl: "/images/Re-microwavable-650ml.jpg",
          category: "Packaging",
          shopeeUrl: "https://shopee.ph/cfbsmain"
        },
        {
          name: "Microwavable Container - 750ml",
          description: "High quality rectangular microwavable container. Ideal for takeout food and meal prep.",
          price: "48", // <-- UPDATE THIS PRICE!
          imageUrl: "/images/Re-microwavable-750ml.jpg",
          category: "Packaging",
          shopeeUrl: "https://shopee.ph/cfbsmain"
        },
        {
          name: "Microwavable Container - 1000ml",
          description: "High quality rectangular microwavable container. Ideal for takeout food and meal prep.",
          price: "53", // <-- UPDATE THIS PRICE!
          imageUrl: "/images/Re-microwavable-1000ml.jpg",
          category: "Packaging",
          shopeeUrl: "https://shopee.ph/cfbsmain"
        },

        // PACKAGES
        {
          name: "Waffle Business Starter Package",
          description: "Complete commercial waffle business kit. Includes Waffle Maker, 10kg Mix, and signage.",
          price: "4999",
          imageUrl: "https://images.unsplash.com/photo-1592308639302-aa38074673bc?q=80&w=1000",
          category: "Packages",
          shopeeUrl: "https://shopee.ph/cfbsmain"
        },
        {
          name: "Milktea Basic Starter Kit",
          description: "Perfect for home-based milk tea business. Includes shaker, stirrers, and assorted powders.",
          price: "3500",
          imageUrl: "https://images.unsplash.com/photo-1525193612562-0ec53b0e5d7c?q=80&w=1000",
          category: "Packages",
          shopeeUrl: "https://shopee.ph/cfbsmain"
        },
        {
          name: "Siomai Business Food Cart",
          description: "Full siomai business setup. Includes steamer, banner, and initial stocks.",
          price: "5500",
          imageUrl: "https://images.unsplash.com/photo-1496116218417-1a781b1c416c?q=80&w=1000",
          category: "Packages",
          shopeeUrl: "https://shopee.ph/cfbsmain"
        },

        // RAW MATERIALS - INJOY
        {
          name: "Injoy Milkshake Mix (1kg)",
          description: "Best-selling milkshake base. Available in various flavors like Chocolate, Cookies & Cream.",
          price: "195",
          imageUrl: "https://images.unsplash.com/photo-1572490122747-3968b75cc699?q=80&w=1000",
          category: "Raw Materials",
          shopeeUrl: "https://shopee.ph/cfbsmain"
        },
        {
          name: "Injoy Praise Whip Cream (1kg)",
          description: "Premium whipping cream powder for milk tea toppers and frappes.",
          price: "310",
          imageUrl: "https://images.unsplash.com/photo-1551024506-0bccd828d307?q=80&w=1000",
          category: "Raw Materials",
          shopeeUrl: "https://shopee.ph/cfbsmain"
        },

        // RAW MATERIALS - EASY BRAND
        {
          name: "Easy Brand Caramel Syrup (2.5kg)",
          description: "High-quality caramel syrup for coffee, milk tea, and desserts.",
          price: "850",
          imageUrl: "https://images.unsplash.com/photo-1555507036-ab1f4038808a?q=80&w=1000",
          category: "Raw Materials",
          shopeeUrl: "https://shopee.ph/cfbsmain"
        },
        {
          name: "Easy Brand Chocolate Syrup (2.5kg)",
          description: "Rich dark chocolate syrup, perfect for chocolate-based beverages.",
          price: "850",
          imageUrl: "https://images.unsplash.com/photo-1555507036-ab1f4038808a?q=80&w=1000",
          category: "Raw Materials",
          shopeeUrl: "https://shopee.ph/cfbsmain"
        },
        {
          name: "Easy Brand Tapioca Pearls (1kg)",
          description: "Premium chewy tapioca pearls for authentic milk tea experience.",
          price: "110",
          imageUrl: "https://images.unsplash.com/photo-1593085512500-5d55148d6f0d?q=80&w=1000",
          category: "Raw Materials",
          shopeeUrl: "https://shopee.ph/cfbsmain"
        },

        // TAKOYAKI
        {
          name: "Takoyaki Flour Mix (1kg)",
          description: "Specially formulated takoyaki batter mix for crispy outside, soft inside.",
          price: "180",
          imageUrl: "https://images.unsplash.com/photo-1552089123-2d26226fc2b7?q=80&w=1000",
          category: "Raw Materials",
          shopeeUrl: "https://shopee.ph/cfbsmain"
        },
        {
          name: "Takoyaki Sauce (1L)",
          description: "Authentic savory takoyaki sauce with the perfect blend of sweetness.",
          price: "220",
          imageUrl: "https://images.unsplash.com/photo-1547592166-23ac45744acd?q=80&w=1000",
          category: "Raw Materials",
          shopeeUrl: "https://shopee.ph/cfbsmain"
        },
        {
          name: "Bonito Flakes (100g)",
          description: "Highest quality dried bonito flakes for takoyaki topping.",
          price: "140",
          imageUrl: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?q=80&w=1000",
          category: "Raw Materials",
          shopeeUrl: "https://shopee.ph/cfbsmain"
        },

        // PACKAGING
        {
          name: "95mm U-Cup Milktea Cups (50pcs)",
          description: "Standard 16/22oz U-shaped cups for milk tea and shakes.",
          price: "120",
          imageUrl: "https://images.unsplash.com/photo-1558961363-fa8fdf82db35?q=80&w=1000",
          category: "Packaging",
          shopeeUrl: "https://shopee.ph/cfbsmain"
        },
        {
          name: "95mm Dome Lids (50pcs)",
          description: "Durable dome lids for milk tea cups. Spill-proof design.",
          price: "45",
          imageUrl: "https://images.unsplash.com/photo-1571175351749-e8d06f275d85?q=80&w=1000",
          category: "Packaging",
          shopeeUrl: "https://shopee.ph/cfbsmain"
        },
        {
          name: "Individual Straws (100pcs)",
          description: "Individually wrapped large straws for pearls and sinkers.",
          price: "85",
          imageUrl: "https://images.unsplash.com/photo-1563203920-5c62dfcc06c0?q=80&w=1000",
          category: "Utensils",
          shopeeUrl: "https://shopee.ph/cfbsmain"
        },
        {
          name: "Paper Food Trays - Small (50pcs)",
          description: "Eco-friendly paper food trays for takoyaki and siomai.",
          price: "65",
          imageUrl: "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?q=80&w=1000",
          category: "Packaging",
          shopeeUrl: "https://shopee.ph/cfbsmain"
        },

        // MACHINES
        {
          name: "Takoyaki Commercial Griddle",
          description: "Heavy-duty electric takoyaki maker with non-stick coating.",
          price: "3200",
          imageUrl: "https://images.unsplash.com/photo-1584281722572-878931b26829?q=80&w=1000",
          category: "Machines",
          shopeeUrl: "https://shopee.ph/cfbsmain"
        },
        {
          name: "Heavy Duty Milkshake Blender",
          description: "High-speed commercial blender for thick shakes and frappes.",
          price: "2800",
          imageUrl: "https://images.unsplash.com/photo-1555507036-ab1f4038808a?q=80&w=1000",
          category: "Machines",
          shopeeUrl: "https://shopee.ph/cfbsmain"
        },
        {
          name: "Manual Sealing Machine",
          description: "Compact sealing machine for milk tea and juice cups.",
          price: "1800",
          imageUrl: "https://images.unsplash.com/photo-1581092160562-40aa08e78837?q=80&w=1000",
          category: "Machines",
          shopeeUrl: "https://shopee.ph/cfbsmain"
        },

        // MORE UTENSILS & MISC
        {
          name: "Bamboo Skewers (100pcs)",
          description: "Sturdy bamboo sticks for street food and kebab.",
          price: "25",
          imageUrl: "https://images.unsplash.com/photo-1544333346-6aa339bb9bf9?q=80&w=1000",
          category: "Utensils",
          shopeeUrl: "https://shopee.ph/cfbsmain"
        },
        {
          name: "Plastic Spoon & Fork Set (50pcs)",
          description: "Clear individual sets of spoon and fork for take-out orders.",
          price: "85",
          imageUrl: "https://images.unsplash.com/photo-1591871925063-d4c6a1cbd267?q=80&w=1000",
          category: "Utensils",
          shopeeUrl: "https://shopee.ph/cfbsmain"
        },
        {
          name: "2-Division Microwavable Container",
          description: "Perfect for combo meals and bento boxes. 50 sets per pack.",
          price: "150",
          imageUrl: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?q=80&w=1000",
          category: "Packaging",
          shopeeUrl: "https://shopee.ph/cfbsmain"
        }
      ]);
      console.log("Seeded database with real Shopee products");
    }
  })();

  return httpServer;
}

// Needed imports for the seed function to work
import { db } from "./db";
import { products } from "@shared/schema";
