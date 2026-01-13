import { Link } from "wouter";
import { Minus, Plus, Trash2, ArrowLeft } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { useCart, useUpdateCartItem, useRemoveFromCart } from "@/hooks/use-cart";
import { useCreateOrder } from "@/hooks/use-orders";

export default function Cart() {
  const { data: cart, isLoading } = useCart();
  const updateItem = useUpdateCartItem();
  const removeItem = useRemoveFromCart();
  const createOrder = useCreateOrder();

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

      <main className="flex-1 container mx-auto px-4 py-12">
        <Link href="/shop" className="inline-flex items-center text-muted-foreground hover:text-primary mb-8 transition-colors">
          <ArrowLeft className="mr-2 h-4 w-4" /> Continue Shopping
        </Link>

        <h1 className="text-4xl font-display font-bold text-white mb-12">Shopping Cart</h1>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
          {/* Cart Items */}
          <div className="lg:col-span-2 space-y-6">
            {cart.map((item) => (
              <div
                key={item.id}
                className="bg-card border border-white/5 rounded-xl p-6 flex flex-col sm:flex-row gap-6 items-center"
              >
                <div className="h-24 w-24 bg-white/5 rounded-lg overflow-hidden shrink-0">
                  <img
                    src={item.product?.imageUrl}
                    alt={item.product?.name}
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="flex-1 text-center sm:text-left">
                  <h3 className="text-lg font-bold text-white mb-1">{item.product?.name}</h3>
                  <p className="text-muted-foreground text-sm mb-4">{item.product?.category}</p>
                  <div className="font-bold text-primary">
                    ₱{parseFloat(item.product?.price || "0").toLocaleString()}
                  </div>
                </div>

                <div className="flex items-center gap-4 bg-background/50 rounded-lg p-1 border border-white/5">
                  <button
                    onClick={() => {
                      if (item.quantity > 1) updateItem.mutate({ id: item.id, quantity: item.quantity - 1 });
                    }}
                    className="p-2 hover:text-primary transition-colors disabled:opacity-50"
                    disabled={updateItem.isPending}
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-8 text-center font-bold">{item.quantity}</span>
                  <button
                    onClick={() => updateItem.mutate({ id: item.id, quantity: item.quantity + 1 })}
                    className="p-2 hover:text-primary transition-colors disabled:opacity-50"
                    disabled={updateItem.isPending}
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                <button
                  onClick={() => removeItem.mutate(item.id)}
                  className="p-3 text-muted-foreground hover:text-destructive transition-colors"
                  disabled={removeItem.isPending}
                >
                  <Trash2 className="h-5 w-5" />
                </button>
              </div>
            ))}
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-1">
            <div className="bg-card border border-white/5 rounded-xl p-8 sticky top-24">
              <h3 className="text-xl font-bold text-white mb-6">Order Summary</h3>

              <div className="space-y-4 mb-8">
                <div className="flex justify-between text-muted-foreground">
                  <span>Subtotal</span>
                  <span>₱{subtotal.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Shipping</span>
                  <span>Calculated at checkout</span>
                </div>
                <div className="border-t border-white/10 pt-4 flex justify-between text-lg font-bold text-white">
                  <span>Total</span>
                  <span className="text-primary">₱{subtotal.toLocaleString()}</span>
                </div>
              </div>

              <Button
                size="lg"
                className="w-full bg-primary text-primary-foreground font-bold h-14 text-lg"
                onClick={() => createOrder.mutate()}
                disabled={createOrder.isPending}
              >
                {createOrder.isPending ? "Processing..." : "Checkout"}
              </Button>

              <p className="text-xs text-center text-muted-foreground mt-4">
                Secure checkout powered by CFBS
              </p>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
