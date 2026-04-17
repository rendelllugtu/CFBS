import { db } from "./db";
import { eq } from "drizzle-orm";
import { 
  users, products, cartItems, orders, orderItems,
  type User, type InsertUser, type Product, type CartItem, type Order 
} from "@shared/schema";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  getProducts(): Promise<Product[]>;
  getProduct(id: number): Promise<Product | undefined>;
  createProduct(product: Partial<Product>): Promise<Product>;
  updateProduct(id: number, product: Partial<Product>): Promise<Product>;
  deleteProduct(id: number): Promise<void>;
  
  getCartItems(userId: string): Promise<CartItem[]>;
  addToCart(userId: string, productId: number, quantity: number): Promise<CartItem>;
  updateCartItem(id: number, quantity: number): Promise<CartItem>;
  removeFromCart(id: number): Promise<void>;
  clearCart(userId: string): Promise<void>;
  
  createOrder(userId: string, totalAmount: string, items: { productId: number; quantity: number; price: string }[], paymentMethod?: string, referenceNumber?: string): Promise<Order>;
  getOrders(userId: string): Promise<Order[]>;
  getAllOrders(): Promise<Order[]>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async getProducts(): Promise<Product[]> {
    return await db.select().from(products);
  }

  async getProduct(id: number): Promise<Product | undefined> {
    const [product] = await db.select().from(products).where(eq(products.id, id));
    return product;
  }

  async createProduct(productInput: Partial<Product>): Promise<Product> {
    const [product] = await db.insert(products).values(productInput as any).returning();
    return product;
  }

  async updateProduct(id: number, productInput: Partial<Product>): Promise<Product> {
    const [product] = await db.update(products).set(productInput).where(eq(products.id, id)).returning();
    return product;
  }

  async deleteProduct(id: number): Promise<void> {
    await db.delete(products).where(eq(products.id, id));
  }

  async getCartItems(userId: string): Promise<CartItem[]> {
    return await db.query.cartItems.findMany({
      where: eq(cartItems.userId, userId),
      with: {
        product: true
      }
    });
  }

  async addToCart(userId: string, productId: number, quantity: number): Promise<CartItem> {
    // Check if exists
    const existing = await db.select().from(cartItems).where(
      eq(cartItems.userId, userId) && eq(cartItems.productId, productId)
    );
    
    // Simple implementation: if exists, update quantity? Or just insert new for now (schema constraint not set unique yet, but logic should handle)
    // Actually, let's just insert for MVP simplicity, or update if we can match. 
    // Ideally we should check if product is already in cart.
    // For this fast mode, let's assume we handle duplicates in UI or just add multiple rows (drizzle query above handles list). 
    // Better: Update if exists.
    
    // Correct logic:
    const [existingItem] = await db.select().from(cartItems).where(
        eq(cartItems.userId, userId)
    ).execute().then(items => items.filter(i => i.productId === productId));

    if (existingItem) {
        const [updated] = await db.update(cartItems)
            .set({ quantity: existingItem.quantity + quantity })
            .where(eq(cartItems.id, existingItem.id))
            .returning();
        return updated;
    }

    const [item] = await db.insert(cartItems).values({
      userId,
      productId,
      quantity,
    }).returning();
    return item;
  }

  async updateCartItem(id: number, quantity: number): Promise<CartItem> {
    const [item] = await db.update(cartItems)
      .set({ quantity })
      .where(eq(cartItems.id, id))
      .returning();
    return item;
  }

  async removeFromCart(id: number): Promise<void> {
    await db.delete(cartItems).where(eq(cartItems.id, id));
  }

  async clearCart(userId: string): Promise<void> {
    await db.delete(cartItems).where(eq(cartItems.userId, userId));
  }

  async createOrder(userId: string, totalAmount: string, items: { productId: number; quantity: number; price: string }[], paymentMethod?: string, referenceNumber?: string): Promise<Order> {
    // Transaction ideally
    const [order] = await db.insert(orders).values({
      userId,
      totalAmount,
      status: "completed", // Auto complete for MVP
      paymentMethod: paymentMethod || "cash",
      referenceNumber: referenceNumber || null,
    }).returning();

    if (items.length > 0) {
      await db.insert(orderItems).values(
        items.map(item => ({
          orderId: order.id,
          productId: item.productId,
          quantity: item.quantity,
          priceAtPurchase: item.price,
        }))
      );
    }

    return order;
  }

  async getOrders(userId: string): Promise<Order[]> {
    return await db.query.orders.findMany({
      where: eq(orders.userId, userId),
      with: {
        items: {
          with: {
            product: true
          }
        }
      },
      orderBy: (orders, { desc }) => [desc(orders.createdAt)],
    });
  }

  async getAllOrders(): Promise<Order[]> {
    return await db.query.orders.findMany({
      with: {
        items: {
          with: {
            product: true
          }
        }
      },
      orderBy: (orders, { desc }) => [desc(orders.createdAt)],
    });
  }
}

export const storage = new DatabaseStorage();
