import { db } from "../server/db";
import { users } from "../shared/schema";
import { eq, ilike } from "drizzle-orm";

async function main() {
  const targetUsername = process.argv[2];
  
  if (!targetUsername) {
    const allUsers = await db.select().from(users);
    console.log("\n--- User Promotion Tool ---");
    console.log("Usage: npx tsx script/promote.ts <username>");
    console.log("Existing users:", allUsers.map(u => u.username).join(", "));
    console.log("---------------------------\n");
    process.exit(0);
  }

  console.log(`Searching for user: ${targetUsername}...`);
  const [userToPromote] = await db.select().from(users).where(eq(users.username, targetUsername));

  if (!userToPromote) {
    console.error(`Error: User '${targetUsername}' not found in the database.`);
    process.exit(1);
  }

  const [updated] = await db.update(users)
    .set({ role: "admin" })
    .where(eq(users.id, userToPromote.id))
    .returning();

  console.log(`\n✅ Success! User '${updated.username}' has been promoted to Admin.`);
  console.log(`Full Identity:`, updated);
  process.exit(0);
}

main().catch(console.error);
