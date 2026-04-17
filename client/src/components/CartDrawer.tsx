import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { ShoppingCart, ShoppingBag, Trash2, ArrowRight } from "lucide-react";
import { useCart, useRemoveFromCart } from "@/hooks/use-cart";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { ScrollArea } from "@/components/ui/scroll-area";
import { motion, AnimatePresence } from "framer-motion";

export function CartDrawer({ children }: { children: React.ReactNode }) {
  const { data: cart } = useCart();
  const removeItem = useRemoveFromCart();

  const subtotal = cart?.reduce((acc, item) => {
    return acc + (parseFloat(item.product?.price || "0") * item.quantity);
  }, 0) || 0;

  const itemCount = cart?.reduce((acc, item) => acc + item.quantity, 0) || 0;

  return (
    <Sheet>
      <SheetTrigger asChild>
        {children}
      </SheetTrigger>
      <SheetContent className="w-full sm:max-w-md bg-background/95 backdrop-blur-xl border-white/5 flex flex-col p-0">
        <SheetHeader className="p-6 border-b border-white/5">
          <div className="flex items-center justify-between">
            <SheetTitle className="text-2xl font-display font-bold text-white flex items-center gap-2">
              <ShoppingBag className="text-primary h-6 w-6" />
              Your Cart
              {itemCount > 0 && (
                <span className="bg-primary/20 text-primary text-xs px-2 py-0.5 rounded-full ml-2">
                  {itemCount} {itemCount === 1 ? 'item' : 'items'}
                </span>
              )}
            </SheetTitle>
          </div>
        </SheetHeader>

        <div className="flex-1 overflow-hidden">
          {itemCount === 0 ? (
            <div className="h-full flex flex-col items-center justify-center p-12 text-center">
              <div className="w-20 h-20 bg-card rounded-full flex items-center justify-center mb-6 border border-white/5">
                <ShoppingCart className="h-10 w-10 text-muted-foreground/50" />
              </div>
              <h3 className="text-xl font-bold text-white mb-2">Cart is empty</h3>
              <p className="text-muted-foreground text-sm mb-8">
                Looks like you haven't added anything to your cart yet.
              </p>
              <SheetTrigger asChild>
                <Link href="/shop">
                  <Button variant="outline" className="border-primary/50 text-primary hover:bg-primary/10">
                    Browse Shop
                  </Button>
                </Link>
              </SheetTrigger>
            </div>
          ) : (
            <ScrollArea className="h-full px-6 py-4">
              <div className="space-y-6">
                <AnimatePresence mode="popLayout">
                  {cart?.map((item) => (
                    <motion.div
                      key={item.id}
                      layout
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      className="flex gap-4 group"
                    >
                      <div className="h-20 w-20 rounded-lg bg-white/5 overflow-hidden shrink-0 border border-white/5">
                        <img
                          src={item.product?.imageUrl}
                          alt={item.product?.name}
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-sm font-bold text-white mb-1 line-clamp-1 truncate">
                          {item.product?.name}
                        </h4>
                        <div className="text-xs text-muted-foreground mb-2">
                          Qty: {item.quantity} × ₱{parseFloat(item.product?.price || "0").toLocaleString()}
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-bold text-primary">
                            ₱{(parseFloat(item.product?.price || "0") * item.quantity).toLocaleString()}
                          </span>
                          <button
                            onClick={() => removeItem.mutate(item.id)}
                            className="p-1.5 text-muted-foreground hover:text-destructive transition-colors rounded-md hover:bg-destructive/10"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </ScrollArea>
          )}
        </div>

        {itemCount > 0 && (
          <div className="p-6 bg-card/50 border-t border-white/5 space-y-4 shadow-[0_-10px_30px_rgba(0,0,0,0.3)]">
            <div className="flex justify-between text-lg font-bold">
              <span className="text-white">Subtotal</span>
              <span className="text-primary">₱{subtotal.toLocaleString()}</span>
            </div>
            <p className="text-xs text-muted-foreground">
              Shipping and taxes calculated at checkout.
            </p>
            <div className="grid grid-cols-1 gap-3 pt-2">
              <SheetTrigger asChild>
                <Link href="/cart">
                  <Button className="w-full bg-primary text-primary-foreground font-bold h-12">
                    View Full Cart <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
              </SheetTrigger>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
