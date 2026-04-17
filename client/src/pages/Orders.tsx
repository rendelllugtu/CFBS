import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { useOrders } from "@/hooks/use-orders";
import { useAuth } from "@/hooks/use-auth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Link, useLocation } from "wouter";

export default function Orders() {
  const { user } = useAuth();
  const { data: orders, isLoading } = useOrders();

  if (!user) {
    window.location.href = "/auth?returnTo=/orders";
    return null;
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />

      <main className="flex-1 container mx-auto px-4 py-12">
        <h1 className="text-4xl font-display font-bold text-white mb-8">Order History</h1>

        {isLoading ? (
          <div className="space-y-4">
            {[1, 2].map((n) => (
              <div key={n} className="bg-card h-40 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : !orders || orders.length === 0 ? (
          <div className="bg-card rounded-xl border border-white/5 p-12 text-center">
            <p className="text-muted-foreground mb-4">You haven't placed any orders yet.</p>
            <Link href="/shop">
              <Button variant="outline">Start Shopping</Button>
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {orders.map((order) => (
              <div key={order.id} className="bg-card rounded-xl border border-white/5 overflow-hidden">
                <div className="bg-white/5 px-6 py-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div className="flex flex-col sm:flex-row gap-4 sm:gap-8">
                    <div>
                      <span className="text-xs text-muted-foreground block uppercase tracking-wider">Order ID</span>
                      <span className="font-mono text-white">#{order.id.toString().padStart(6, '0')}</span>
                    </div>
                    <div>
                      <span className="text-xs text-muted-foreground block uppercase tracking-wider">Date</span>
                      <span className="text-white">
                        {new Date(order.createdAt).toLocaleDateString(undefined, {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        })}
                      </span>
                    </div>
                    <div>
                      <span className="text-xs text-muted-foreground block uppercase tracking-wider">Total</span>
                      <span className="text-primary font-bold">₱{parseFloat(order.totalAmount).toLocaleString()}</span>
                    </div>
                  </div>
                  <Badge className={`
                    ${order.status === 'pending' ? 'bg-yellow-500/20 text-yellow-500' : ''}
                    ${order.status === 'completed' ? 'bg-green-500/20 text-green-500' : ''}
                    capitalize
                  `}>
                    {order.status}
                  </Badge>
                </div>

                <div className="p-6">
                  <h4 className="font-bold text-white mb-4 text-sm uppercase tracking-wider">Items</h4>
                  <div className="space-y-4">
                    {order.items?.map((item) => (
                      <div key={item.id} className="flex items-center justify-between border-b border-white/5 pb-4 last:border-0 last:pb-0">
                        <div className="flex items-center gap-4">
                          <div className="h-16 w-16 bg-white/5 rounded-md overflow-hidden">
                            <img
                              src={item.product?.imageUrl}
                              alt={item.product?.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div>
                            <p className="text-white font-medium">{item.product?.name}</p>
                            <p className="text-sm text-muted-foreground">Qty: {item.quantity}</p>
                          </div>
                        </div>
                        <span className="text-white font-medium">
                          ₱{parseFloat(item.priceAtPurchase).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
