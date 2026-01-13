import type { Express } from "express";
import { createServer, type Server } from "http";
import { setupAuth } from "./replit_integrations/auth";
import { storage } from "./storage";
import { insertProductSchema } from "@shared/schema";

export async function registerRoutes(httpServer: Server, app: Express): Promise<Server> {
  // Sets up /api/login, /api/logout, /api/register
  setupAuth(app);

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

  // Cart
  app.get("/api/cart", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const items = await storage.getCartItems(req.user.id);
    res.json(items);
  });

  app.post("/api/cart", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const { productId, quantity } = req.body;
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
    res.status(201).json(order);
  });

  app.get("/api/orders", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const orders = await storage.getOrders(req.user.id);
    res.json(orders);
  });

  // Seed data if empty
  (async () => {
    const existing = await storage.getProducts();
    if (existing.length === 0) {
      await db.insert(products).values([
        {
          name: "Business Starter Package",
          description: "Perfect for store based or home based business. Includes waffle maker, mixer, and raw materials.",
          price: "4699",
          imageUrl: "https://placehold.co/600x400/1a1a1a/FFD700?text=Business+Starter+Package",
          category: "Packages"
        },
        {
          name: "Coffee Package (Easy)",
          description: "Complete coffee business starter kit. Includes coffee maker, beans, cups, and syrups.",
          price: "3500",
          imageUrl: "https://placehold.co/600x400/1a1a1a/FFD700?text=Coffee+Package",
          category: "Packages"
        },
        {
          name: "Waffle Business Package",
          description: "Start your waffle business today. Includes commercial waffle maker and mix.",
          price: "4699",
          imageUrl: "https://placehold.co/600x400/1a1a1a/FFD700?text=Waffle+Package",
          category: "Packages"
        },
        {
          name: "Takoyaki Supplies Set",
          description: "Authentic takoyaki ingredients: flour, sauce, bonito flakes, and seaweed.",
          price: "1500",
          imageUrl: "https://placehold.co/600x400/1a1a1a/FFD700?text=Takoyaki+Supplies",
          category: "Raw Materials"
        },
        {
          name: "Chicken Wings Sauces",
          description: "Assorted flavors: Buffalo, Soy Garlic, Sweet & Spicy, Hickory BBQ.",
          price: "850",
          imageUrl: "https://placehold.co/600x400/1a1a1a/FFD700?text=Wing+Sauces",
          category: "Raw Materials"
        },
        {
          name: "Milin Syrups Assorted",
          description: "High quality syrups for milk tea and coffee.",
          price: "250",
          imageUrl: "https://placehold.co/600x400/1a1a1a/FFD700?text=Milin+Syrups",
          category: "Raw Materials"
        }
      ]);
      console.log("Seeded database with initial products");
    }
  })();

  return httpServer;
}

// Needed imports for the seed function to work
import { db } from "./db";
import { products } from "@shared/schema";
