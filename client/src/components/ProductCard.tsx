import { ShoppingCart } from "lucide-react";
import { type Product } from "@/hooks/use-products";
import { useAddToCart } from "@/hooks/use-cart";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";

export function ProductCard({ product }: { product: Product }) {
  const addToCart = useAddToCart();
  const { user } = useAuth();

  const handleAddToCart = () => {
    if (!user) {
      window.location.href = "/api/login";
      return;
    }
    addToCart.mutate({ productId: product.id, quantity: 1 });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      className="group relative bg-card rounded-xl overflow-hidden border border-white/5 hover:border-primary/50 transition-colors duration-300"
    >
      {/* Image Container */}
      <div className="aspect-[4/3] overflow-hidden bg-white/5 relative">
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent z-10 opacity-60" />
        <img
          src={product.imageUrl}
          alt={product.name}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
        />
        <div className="absolute top-3 right-3 z-20">
          <span className="bg-primary text-primary-foreground px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
            {product.category}
          </span>
        </div>
      </div>

      {/* Content */}
      <div className="p-6">
        <h3 className="text-xl font-display font-bold text-foreground mb-2 line-clamp-1 group-hover:text-primary transition-colors">
          {product.name}
        </h3>
        <p className="text-muted-foreground text-sm mb-6 line-clamp-2 h-10">
          {product.description}
        </p>

        <div className="flex items-center justify-between mt-auto">
          <span className="text-2xl font-bold text-white">
            ₱{parseFloat(product.price).toLocaleString()}
          </span>

          <Button
            onClick={handleAddToCart}
            disabled={addToCart.isPending}
            size="icon"
            className="rounded-full h-12 w-12 bg-white/10 hover:bg-primary hover:text-primary-foreground text-white transition-all duration-300"
          >
            <ShoppingCart className="h-5 w-5" />
          </Button>
        </div>
      </div>
    </motion.div>
  );
}
