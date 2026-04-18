import fs from "fs";
import path from "path";
import { db } from "../server/db";
import { products } from "../shared/schema";
import { eq } from "drizzle-orm";

const IMAGES_DIR = path.join(process.cwd(), "client/public/images");

const CATEGORY_MAP = [
  { keywords: ["Milk", "Cream", "Creme", "Whip", "Condensed", "Evap", "All Purpose", "Yarra", "Alaska", "Emborg", "Arla", "Cowbell", "Bunge", "Laciate", "Nobo", "Oatlife", "Oatside", "Vivo"], category: "Dairy & Milks" },
  { keywords: ["Syrup", "Sauce", "Honey", "Jam", "Doking", "TC", "Sweet Serenity", "MONIN", "Torani", "Da Vinci", "Achievers", "Milin", "Bubble", "Bubbles", "Ketchup", "Oysterrific", "Mustard", "Teriyaki", "Garlic Mayo"], category: "Syrups & Sauces" },
  { keywords: ["Powder", "Tea", "Cocoa", "Coffee", "Matcha", "Beans", "Choco", "Chocolate", "Ube", "Taro", "Okinawa", "Wintermelon", "Winter Melon", "Cappuccino", "Shake", "Milkshake", "Assam", "Lemonade", "Tea", "Vendo"], category: "Powders & Tea" },
  { keywords: ["Cup", "Bowl", "Box", "Bento", "Clamshell", "Kraft", "PET", "PP", "Lid", "Dome", "Flat", "Sip Lip", "Conjoined", "Dabba", "Mealbox", "Chicken Box", "Burger Box", "Burger Wrapper", "Croffles", "Container"], category: "Packaging" },
  { keywords: ["Straw", "Spoon", "Fork", "Spork", "Knife", "Stirrer", "Chopsticks", "Bamboo", "Stick"], category: "Utensils" },
  { keywords: ["Scale", "Timer", "Grinder", "Pump", "Shaker", "Mat", "Scooper", "Squeezer", "Jar", "Rack", "Measuring Cup", "Jug", "Tea Net", "Charger", "Bottle", "Baking Soda", "Yeast", "Measuring"], category: "Tools & Equipment" },
  { keywords: ["Patty", "Beef", "Chicken", "Poppers", "Crabsticks", "Noodles", "Egg Noodles", "Seaweed", "Topping", "Pearls", "Maulin", "Jelly", "Gulaman", "Graham", "Speculoos", "Bingo", "Nata", "Nacho", "Taco", "Seaweed", "Fries"], category: "Food Ingredients" },
  { keywords: ["Bag", "Wrapper", "Foil", "Clingwrap", "Towel", "Tissue", "Gloves", "Nitrile", "Butane", "Dishwashing", "Oil", "Vegetable Oil", "Plastic", "Grease Proof"], category: "Supplies" }
];

async function importImages() {
  console.log(`Starting image import from ${IMAGES_DIR}...`);
  const files = fs.readdirSync(IMAGES_DIR);
  console.log(`Found ${files.length} files in images folder.`);

  let insertedCount = 0;
  let skippedCount = 0;

  for (const file of files) {
    if (file.startsWith(".") || (!file.endsWith(".jpg") && !file.endsWith(".webp") && !file.endsWith(".png") && !file.endsWith(".jpeg"))) {
      continue;
    }

    const imageUrl = `/images/${file}`;
    
    // Check if already exists in DB
    const [existing] = await db.select().from(products).where(eq(products.imageUrl, imageUrl));
    if (existing) {
      skippedCount++;
      continue;
    }

    const name = path.parse(file).name;
    
    // Determine category based on keywords
    let category = "General Supplies";
    for (const mapping of CATEGORY_MAP) {
      if (mapping.keywords.some(k => name.toLowerCase().includes(k.toLowerCase()))) {
        category = mapping.category;
        break;
      }
    }

    try {
      await db.insert(products).values({
        name: name,
        description: `${name} - High quality supply for food business.`,
        price: "0.00",
        imageUrl: imageUrl,
        category: category,
        stock: 100,
        shopeeUrl: "https://shopee.ph/cfbsmain"
      });
      insertedCount++;
    } catch (insertErr) {
      console.error(`Error inserting ${name}:`, insertErr);
    }
  }

  console.log("\n--- Import Summary ---");
  console.log(`Successfully Inserted: ${insertedCount}`);
  console.log(`Skipped (Already in DB): ${skippedCount}`);
  console.log("------------------------\n");
  process.exit(0);
}

importImages().catch(err => {
  console.error("Fatal Error during import:", err);
  process.exit(1);
});
