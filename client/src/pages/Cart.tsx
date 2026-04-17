import { Link, useLocation } from "wouter";
import { Minus, Plus, Trash2, ArrowLeft, MessageCircle, ShoppingBag, ArrowRight } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { useCart, useUpdateCartItem, useRemoveFromCart } from "@/hooks/use-cart";
import { motion, AnimatePresence } from "framer-motion";

export default function Cart() {
  const [, setLocation] = useLocation();
  const { data: cart, isLoading } = useCart();
  const updateItem = useUpdateCartItem();
  const removeItem = useRemoveFromCart();
  const messengerUrl = "https://web.facebook.com/CFBSdasma/";

  const subtotal = cart?.reduce((acc, item) => {
    return acc + (parseFloat(item.product?.price || "0") * item.quantity);
  }, 0) || 0;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <Navbar />
        <div className="flex-1 container mx-auto px-4 py-12 flex items-center justify-center">
          <div className="text-primary animate-pulse">Loading Cart...</div>
        </div>
      </div>
    );
  }

  if (!cart || cart.length === 0) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <Navbar />
        <div className="flex-1 container mx-auto px-4 py-12 flex flex-col items-center justify-center text-center">
          <div className="w-24 h-24 bg-card rounded-full flex items-center justify-center mb-6">
            <Trash2 className="h-10 w-10 text-muted-foreground" />
          </div>
          <h2 className="text-3xl font-display font-bold text-white mb-4">Your cart is empty</h2>
          <p className="text-muted-foreground mb-8 max-w-md">
            Looks like you haven't added anything to your cart yet. Browse our shop to find amazing deals!
          </p>
          <Link href="/shop">
            <Button size="lg" className="bg-primary text-primary-foreground font-bold">
              Start Shopping
            </Button>
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />
      <main className="flex-1 container mx-auto px-4 py-24">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
          <div>
            <h1 className="text-4xl md:text-5xl font-display font-bold text-white mb-2 tracking-tight">
              Shopping <span className="text-primary italic">Cart</span>
            </h1>
            <p className="text-muted-foreground">
              Review your items before completing your order.
            </p>
          </div>
          <Link href="/shop">
            <Button variant="outline" className="border-white/10 hover:bg-white/5">
              <ArrowLeft className="mr-2 h-4 w-4" /> Continue Shopping
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
          <div className="lg:col-span-2 space-y-6">
            <AnimatePresence mode="popLayout">
              {cart.map((item, index) => (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ delay: index * 0.05 }}
                  className="bg-card/50 backdrop-blur-sm border border-white/5 rounded-2xl p-6 flex flex-col sm:flex-row gap-6 items-center group hover:bg-card hover:border-primary/20 transition-all duration-300 shadow-lg"
                >
                  <div className="h-28 w-28 bg-white/5 rounded-xl overflow-hidden shrink-0 border border-white/5 group-hover:border-primary/30 transition-colors">
                    <img
                      src={item.product?.imageUrl}
                      alt={item.product?.name}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                    />
                  </div>

                  <div className="flex-1 text-center sm:text-left">
                    <div className="text-xs uppercase tracking-widest text-primary font-bold mb-1 opacity-70">
                      {item.product?.category}
                    </div>
                    <h3 className="text-xl font-bold text-white mb-1 group-hover:text-primary transition-colors">{item.product?.name}</h3>
                    <div className="font-bold text-white/90 text-lg">
                      ₱{parseFloat(item.product?.price || "0").toLocaleString()}
                    </div>
                  </div>

                  <div className="flex items-center gap-4 bg-background/50 rounded-xl p-1.5 border border-white/5">
                    <button
                      onClick={() => {
                        if (item.quantity > 1) updateItem.mutate({ id: item.id, quantity: item.quantity - 1 });
                      }}
                      className="p-2 hover:bg-primary/10 hover:text-primary transition-all rounded-lg disabled:opacity-30"
                      disabled={updateItem.isPending}
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="w-10 text-center font-bold text-lg">{item.quantity}</span>
                    <button
                      onClick={() => updateItem.mutate({ id: item.id, quantity: item.quantity + 1 })}
                      className="p-2 hover:bg-primary/10 hover:text-primary transition-all rounded-lg disabled:opacity-30"
                      disabled={updateItem.isPending}
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="flex flex-col items-end gap-2">
                    <div className="text-xl font-display font-bold text-primary">
                      ₱{(parseFloat(item.product?.price || "0") * item.quantity).toLocaleString()}
                    </div>
                    <button
                      onClick={() => removeItem.mutate(item.id)}
                      className="p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all rounded-lg"
                      disabled={removeItem.isPending}
                    >
                      <Trash2 className="h-5 w-5" />
                    </button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          <div className="lg:col-span-1">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-card/80 backdrop-blur-md border border-white/10 rounded-3xl p-8 sticky top-28 shadow-2xl"
            >
              <h3 className="text-2xl font-display font-bold text-white mb-8 flex items-center gap-2">
                Order <span className="text-primary italic">Summary</span>
              </h3>

              <div className="space-y-5 mb-10">
                <div className="flex justify-between text-muted-foreground group">
                  <span className="group-hover:text-white transition-colors">Subtotal</span>
                  <span className="font-mono">₱{subtotal.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Shipping</span>
                  <span className="text-primary text-xs font-bold uppercase tracking-wider">Calculated at Shopee</span>
                </div>
                <div className="h-px bg-white/5 w-full" />
                <div className="flex justify-between text-2xl font-bold text-white">
                  <span>Total</span>
                  <div className="flex flex-col items-end">
                    <span className="text-primary font-display">₱{subtotal.toLocaleString()}</span>
                    <span className="text-[10px] text-muted-foreground font-normal">Approximate total</span>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <Button
                  size="lg"
                  className="w-full bg-primary text-primary-foreground font-bold h-16 text-lg rounded-2xl shadow-[0_0_20px_rgba(255,215,0,0.3)] hover:shadow-[0_0_30px_rgba(255,215,0,0.5)] hover:scale-[1.02] transition-all group"
                  onClick={() => setLocation("/checkout-redirect")}
                >
                  Checkout Now <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
                </Button>

                <div className="flex items-center gap-3 my-4">
                  <div className="h-[1px] flex-1 bg-white/5" />
                  <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest">OR</span>
                  <div className="h-[1px] flex-1 bg-white/5" />
                </div>

                <a href={messengerUrl} target="_blank" rel="noopener noreferrer">
                  <Button
                    variant="outline"
                    size="lg"
                    className="w-full border-blue-500/20 text-blue-500 hover:bg-blue-500/10 h-14 rounded-2xl font-bold flex items-center justify-center gap-2"
                  >
                    <MessageCircle className="h-5 w-5" /> Chat for Faster Order
                  </Button>
                </a>
              </div>

              <p className="text-[10px] text-center text-muted-foreground mt-8 leading-relaxed">
                Secure checkout and reliable shipping <br /> 
                handled by <span className="text-primary font-bold">Shopee Philippines</span>
              </p>
            </motion.div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
