import { ShoppingCart, Check, Loader2 } from "lucide-react";
import { useState } from "react";
import { type Product } from "@/hooks/use-products";
import { useAddToCart } from "@/hooks/use-cart";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";

export function ProductCard({ product, index = 0 }: { product: Product; index?: number }) {
  const [isSuccess, setIsSuccess] = useState(false);
  const addToCart = useAddToCart();
  const { user } = useAuth();

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!user) {
      window.location.href = "/auth?returnTo=/shop";
      return;
    }
    
    addToCart.mutate(
      { productId: product.id, quantity: 1 },
      {
        onSuccess: () => {
          setIsSuccess(true);
          setTimeout(() => setIsSuccess(false), 2000);
        },
      }
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: index * 0.1 }}
      className="group relative glass-panel rounded-2xl overflow-hidden hover:border-primary/50 transition-all duration-500 hover:shadow-[0_8px_30px_rgb(0,0,0,0.5)]"
    >
      {/* Image Container */}
      <div className="aspect-[4/3] overflow-hidden bg-white/5 relative">
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent z-10 opacity-70 group-hover:opacity-90 transition-opacity duration-300" />
        <img
          src={product.imageUrl}
          alt={product.name}
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
        />
        
        {/* Badges */}
        <div className="absolute top-4 right-4 z-20 flex flex-col gap-2 items-end">
          {product.isSale && (
            <span className="bg-red-500 text-white px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest shadow-[0_0_15px_rgba(239,68,68,0.5)]">
              SALE
            </span>
          )}
          {product.promoLabel && (
            <span className="backdrop-blur-md bg-primary text-primary-foreground px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest shadow-lg">
              {product.promoLabel}
            </span>
          )}
          <span className="backdrop-blur-md bg-black/40 text-white border border-white/10 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest shadow-lg">
            {product.category}
          </span>
        </div>

        {/* Hover Action Overlay */}
        <div className="absolute inset-0 z-30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 translate-y-4 group-hover:translate-y-0">
          <Button
            onClick={handleAddToCart}
            disabled={addToCart.isPending || isSuccess || (product.stock ?? 0) <= 0}
            className={`${
              isSuccess ? "bg-green-500 hover:bg-green-600" : (product.stock ?? 0) <= 0 ? "bg-red-500 hover:bg-red-600 opacity-80" : "bg-primary"
            } text-primary-foreground font-bold px-6 py-5 rounded-xl shadow-lg transition-all duration-300 hover:scale-105 min-w-[140px]`}
          >
            {addToCart.isPending ? (
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
            ) : isSuccess ? (
              <Check className="mr-2 h-5 w-5" />
            ) : (product.stock ?? 0) <= 0 ? (
              null
            ) : (
              <ShoppingCart className="mr-2 h-5 w-5" />
            )}
            {addToCart.isPending ? "Adding..." : isSuccess ? "Added!" : (product.stock ?? 0) <= 0 ? "Out of Stock" : "Quick Add"}
          </Button>
        </div>
      </div>

      {/* Content */}
      <div className="p-6 relative z-20 bg-gradient-to-t from-background/90 to-transparent">
        <h3 className="text-xl font-display font-bold text-white mb-2 line-clamp-1 group-hover:text-primary transition-colors">
          {product.name}
        </h3>
        <p className="text-muted-foreground text-sm mb-6 line-clamp-2 h-10 leading-relaxed font-light">
          {product.description}
        </p>

        <div className="flex items-center justify-between mt-auto">
          <div className="flex flex-col">
            {product.isSale && product.salePrice ? (
              <>
                <span className="text-2xl font-bold text-primary tracking-tight">
                  <span className="text-xs mr-0.5">₱</span>{parseFloat(product.salePrice).toLocaleString()}
                </span>
                <span className="text-xs text-muted-foreground line-through opacity-70">
                  ₱{parseFloat(product.price).toLocaleString()}
                </span>
              </>
            ) : (
              <span className="text-2xl font-bold text-white tracking-tight">
                <span className="text-primary text-lg">₱</span>{parseFloat(product.price).toLocaleString()}
              </span>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
