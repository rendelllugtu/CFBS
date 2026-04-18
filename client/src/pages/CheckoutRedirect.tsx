import { useCart } from "@/hooks/use-cart";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { ShoppingBag, ExternalLink, ArrowRight, MessageCircle } from "lucide-react";
import { motion } from "framer-motion";
import { Link } from "wouter";

export default function CheckoutRedirect() {
  const { data: cart } = useCart();
  const shopeeShopUrl = "https://shopee.ph/cfbsmain";
  const messengerUrl = "https://web.facebook.com/CFBSdasma/";

  const subtotal = cart?.reduce((acc, item) => {
    return acc + (parseFloat(item.product?.price || "0") * item.quantity);
  }, 0) || 0;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />

      <main className="flex-1 container mx-auto px-4 py-24 flex flex-col items-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-2xl w-full glass-panel p-8 md:p-12 rounded-3xl text-center shadow-2xl relative overflow-hidden"
        >
          <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-primary via-orange-500 to-primary animate-pulse" />
          
          <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-8 border border-primary/20">
            <ShoppingBag className="h-10 w-10 text-primary" />
          </div>

          <h1 className="text-3xl md:text-4xl font-display font-bold text-white mb-4">
            Complete your order on Shopee
          </h1>
          <p className="text-muted-foreground mb-12 max-w-md mx-auto">
            To ensure secure payment and logistics, please complete your purchase through our official Shopee store.
          </p>

          <div className="bg-background/40 border border-white/5 rounded-2xl p-6 mb-12 text-left">
            <h3 className="text-sm font-bold uppercase tracking-widest text-muted-foreground mb-4">Your Selection ({cart?.length} items)</h3>
            <div className="space-y-4 mb-6">
              {cart?.map((item) => (
                <div key={item.id} className="flex justify-between items-center py-2 border-b border-white/5 last:border-0">
                  <div className="flex items-center gap-3">
                    <span className="text-primary font-bold">x{item.quantity}</span>
                    <span className="text-white font-medium truncate max-w-[180px] md:max-w-xs">{item.product?.name}</span>
                  </div>
                  <span className="text-muted-foreground">₱{(parseFloat(item.product?.price || "0") * item.quantity).toLocaleString()}</span>
                </div>
              ))}
            </div>
            <div className="flex justify-between items-center pt-2 text-xl font-bold border-t border-white/10">
              <span className="text-white">Total</span>
              <span className="text-primary">₱{subtotal.toLocaleString()}</span>
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <a href={shopeeShopUrl} target="_blank" rel="noopener noreferrer">
              <Button size="lg" className="w-full bg-primary text-primary-foreground hover:bg-primary/90 font-bold h-16 text-lg shadow-[0_0_20px_rgba(255,215,0,0.3)]">
                Proceed to Shopee Store <ExternalLink className="ml-2 h-5 w-5" />
              </Button>
            </a>
            
            <div className="flex items-center gap-4 my-2">
              <div className="h-[1px] flex-1 bg-white/5" />
              <span className="text-xs text-muted-foreground font-bold uppercase tracking-widest">OR</span>
              <div className="h-[1px] flex-1 bg-white/5" />
            </div>
 
            <a href={messengerUrl} target="_blank" rel="noopener noreferrer">
              <Button size="lg" variant="outline" className="w-full border-primary/20 text-primary hover:bg-primary/10 h-14 font-bold">
                <MessageCircle className="mr-2 h-5 w-5" /> Chat for Faster Order
              </Button>
            </a>
          </div>

          <Link href="/cart">
            <button className="mt-8 text-sm text-muted-foreground hover:text-white transition-colors flex items-center gap-2 mx-auto">
              <ArrowRight className="h-4 w-4 rotate-180" /> Back to local cart
            </button>
          </Link>
        </motion.div>
      </main>

      <Footer />
    </div>
  );
}
