import { db } from "../server/db";
import { products } from "../shared/schema";

async function checkProducts() {
  try {
    const list = await db.select().from(products);
    console.log(JSON.stringify(list, null, 2));
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

checkProducts();
