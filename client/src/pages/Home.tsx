import { Link } from "wouter";
import { ArrowRight, Package, Truck, ShieldCheck, Coffee } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { ProductCard } from "@/components/ProductCard";
import { useProducts } from "@/hooks/use-products";
import { useScroll, useTransform, motion } from "framer-motion";
import { useRef, useMemo } from "react";

export default function Home() {
  const { data: products, isLoading } = useProducts();
  
  // Hand-pick featured products, or fallback to the 3 most recent items
  const featuredProducts = useMemo(() => {
    if (!products) return [];
    const featured = products.filter(p => p.isFeatured);
    return featured.length > 0 ? featured.slice(0, 3) : products.slice(0, 3);
  }, [products]);
  const heroRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"]
  });

  const backgroundY = useTransform(scrollYProgress, [0, 1], ["0%", "30%"]);
  const backgroundScale = useTransform(scrollYProgress, [0, 1], [1, 1.15]);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />

      {/* Hero Section */}
      <section ref={heroRef} className="relative h-[90vh] flex items-center justify-center overflow-hidden pt-20">
        {/* Abstract Background with Parallax effect */}
        <motion.div 
          style={{ y: backgroundY, scale: backgroundScale }}
          className="absolute inset-0 z-0 origin-center pointer-events-none"
        >
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/60 to-background/20 z-10" />
          <img
            src="/BG.png"
            alt="Food Business Supplies"
            className="w-full h-full object-cover opacity-60 scale-105"
          />
        </motion.div>

        <div className="container mx-auto px-4 relative z-20 text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="max-w-4xl mx-auto flex flex-col items-center"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.5, duration: 0.5 }}
              className="px-4 py-1.5 rounded-full border border-primary/30 bg-primary/10 text-primary text-sm font-bold tracking-widest uppercase mb-8"
            >
              Established 2024
            </motion.div>
            
            <h1 className="text-6xl md:text-8xl font-display font-extrabold text-white mb-6 leading-[1.1] tracking-tight">
              Start Your <br className="hidden md:block" />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-yellow-300 to-orange-400">
                Food Business
              </span>
              <br className="hidden md:block" /> Today
            </h1>
            
            <p className="text-xl md:text-2xl text-muted-foreground mb-10 max-w-2xl leading-relaxed mx-auto">
              CFBS Trading is your one-stop shop for premium food packaging, raw materials, and complete starter packages.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-6 justify-center w-full sm:w-auto">
              <Link href="/shop">
                <Button size="lg" className="h-14 px-10 text-lg font-bold bg-primary hover:bg-primary/90 text-primary-foreground shadow-[0_0_20px_rgba(255,215,0,0.3)] hover:shadow-[0_0_30px_rgba(255,215,0,0.5)] transition-all duration-300 rounded-xl">
                  Shop Catalog <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
              <Link href="#featured">
                <Button size="lg" variant="outline" className="h-14 px-10 text-lg font-bold border-white/20 hover:bg-white/10 text-white rounded-xl backdrop-blur-sm transition-all duration-300">
                  View Packages
                </Button>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-24 relative overflow-hidden">
        <div className="absolute inset-0 bg-primary/5 pattern-dotted opacity-50 z-0" />
        <div className="container mx-auto px-4 relative z-10">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {[
              { icon: Package, title: "Wholesale Prices", desc: "Best value for your business needs" },
              { icon: Truck, title: "Fast Delivery", desc: "Next day delivery within Cavite" },
              { icon: ShieldCheck, title: "Quality Assured", desc: "Tested and trusted products" },
              { icon: Coffee, title: "Starter Packs", desc: "Complete kits to start selling" },
            ].map((feature, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1, duration: 0.5 }}
                viewport={{ once: true }}
                whileHover={{ y: -5, scale: 1.02 }}
                className="glass-panel glass-panel-hover p-8 rounded-2xl flex flex-col items-center text-center group"
              >
                <div className="h-16 w-16 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center mb-6 text-primary group-hover:scale-110 group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-300">
                  <feature.icon className="h-8 w-8" />
                </div>
                <h3 className="text-xl font-bold text-white mb-3">{feature.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{feature.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Products */}
      <section id="featured" className="py-24 relative">
        <div className="container mx-auto px-4">
          <div className="flex justify-between items-end mb-12">
            <div>
              <span className="text-primary font-bold uppercase tracking-wider text-sm">Our Best Sellers</span>
              <h2 className="text-4xl font-display font-bold text-white mt-2">Featured Products</h2>
            </div>
            <Link href="/shop">
              <Button variant="link" className="text-primary hover:text-primary/80 hidden md:flex">
                View All Products <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {[1, 2, 3].map((n) => (
                <div key={n} className="bg-card rounded-xl h-[400px] animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {featuredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}

          <div className="mt-12 text-center md:hidden">
            <Link href="/shop">
              <Button className="w-full bg-white/10 hover:bg-white/20 text-white">
                View All Products
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 bg-primary text-primary-foreground relative overflow-hidden">
        <div className="absolute inset-0 bg-black/10 pattern-grid-lg opacity-20" />
        <div className="container mx-auto px-4 relative z-10 text-center">
          <h2 className="text-4xl md:text-5xl font-display font-bold mb-6 text-black">
            Ready to Start Your Business?
          </h2>
          <p className="text-xl text-black/70 max-w-2xl mx-auto mb-10 font-medium">
            Join hundreds of successful food entrepreneurs in Cavite who trust CFBS for their supplies.
          </p>
          <Link href="/shop">
            <Button size="lg" className="bg-black text-white hover:bg-black/80 font-bold px-10 h-14 text-lg border-2 border-transparent hover:border-black transition-all">
              Get Started Now
            </Button>
          </Link>
        </div>
      </section>

      <Footer />
    </div>
  );
}
