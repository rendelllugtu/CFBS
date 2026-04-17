import crypto from 'crypto';

// These will need to be configured in your environment variables when you go live
const SHOPEE_PARTNER_ID = process.env.SHOPEE_PARTNER_ID || "";
const SHOPEE_PARTNER_KEY = process.env.SHOPEE_PARTNER_KEY || "";
const SHOPEE_SHOP_ID = process.env.SHOPEE_SHOP_ID || "";
const SHOPEE_HOST = process.env.NODE_ENV === 'production' 
  ? "https://partner.shopeemobile.com" 
  : "https://partner.test-stable.shopeemobile.com";

/**
 * Generates the required HMAC-SHA256 signature for the Shopee Open API v2.0
 */
export function generateShopeeSign(apiPath: string, accessToken?: string): { sign: string; timestamp: number } {
  const timestamp = Math.floor(Date.now() / 1000);
  
  // The base string formula for Shopee Open API 2.0 is:
  // partner_id + api_path + timestamp + [access_token] + [shop_id]
  let baseString = `${SHOPEE_PARTNER_ID}${apiPath}${timestamp}`;
  if (accessToken) {
    baseString += `${accessToken}${SHOPEE_SHOP_ID}`;
  }
  
  const sign = crypto
    .createHmac("sha256", SHOPEE_PARTNER_KEY)
    .update(baseString)
    .digest("hex");
    
  return { sign, timestamp };
}

/**
 * Syncs the local inventory change up to Shopee.
 * 
 * Note: A complete production integration requires Oauth2.0 token management
 * to retrieve the `accessToken`. This function currently mocks the API call
 * until your App is approved on the Open Platform.
 */
export async function updateShopeeInventory(shopeeItemId: string, newStockAmount: number): Promise<boolean> {
  if (!SHOPEE_PARTNER_ID || !SHOPEE_PARTNER_KEY) {
    console.warn(`[Shopee Sync] Skipped: Missing Credentials. Would have updated item ${shopeeItemId} to stock ${newStockAmount}.`);
    return true; // Simulate success for local testing
  }

  const apiPath = "/api/v2/product/update_stock";
  // In a real app, you would fetch the active access token from your DB here
  const MOCK_ACCESS_TOKEN = "mock_token"; 
  
  const { sign, timestamp } = generateShopeeSign(apiPath, MOCK_ACCESS_TOKEN);

  try {
    const response = await fetch(`${SHOPEE_HOST}${apiPath}?partner_id=${SHOPEE_PARTNER_ID}&timestamp=${timestamp}&access_token=${MOCK_ACCESS_TOKEN}&shop_id=${SHOPEE_SHOP_ID}&sign=${sign}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        item_id: parseInt(shopeeItemId),
        stock_list: [
          { stock: newStockAmount }
        ]
      })
    });

    const data = await response.json();
    if (data.error) {
      console.error(`[Shopee Sync Error]:`, data.message);
      return false;
    }
    
    console.log(`[Shopee Sync Success]: Updated item ${shopeeItemId} to stock ${newStockAmount}`);
    return true;
  } catch (error) {
    console.error(`[Shopee Sync Network Error]:`, error);
    return false;
  }
}
