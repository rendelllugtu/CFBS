import { db } from "../server/db";
import { users } from "../shared/schema";
import { eq, ilike } from "drizzle-orm";

async function main() {
  const allUsers = await db.select().from(users);
  console.log("Existing users:", allUsers.map(u => u.username));
  
  if (allUsers.length > 0) {
    const adminUser = allUsers.find(u => u.username.toLowerCase() === "admin") || allUsers[0];
    const [updated] = await db.update(users)
      .set({ role: "admin" })
      .where(eq(users.id, adminUser.id))
      .returning();
    console.log("Updated user:", updated);
  }
  process.exit(0);
}

main().catch(console.error);
