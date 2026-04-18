import { useState } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { motion, AnimatePresence } from "framer-motion";
import { ShoppingBag, LogIn, UserPlus, Facebook, Mail, ArrowLeft, Loader2, Check } from "lucide-react";
import { Link } from "wouter";

export default function AuthPage() {
  const [, setLocation] = useLocation();
  const { user, isLoading } = useAuth();
  const [activeTab, setActiveTab] = useState("login");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  // Parse returnTo from URL
  const queryParams = new URLSearchParams(window.location.search);
  const returnTo = queryParams.get("returnTo") || "/";

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  // If already logged in, redirect
  if (user) {
    setLocation(returnTo);
    return null;
  }

  const handleMockLogin = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);

    const isForm = e.currentTarget instanceof HTMLFormElement;
    const formData = isForm ? new FormData(e.currentTarget) : null;
    const username = formData?.get("username") as string || "social-user";
    const password = formData?.get("password") as string || "";

    // Simulate a premium login experience
    setTimeout(() => {
      setSuccess(true);
      setTimeout(() => {
        // Pass username and password to the login API
        window.location.href = `/api/login?username=${encodeURIComponent(username || "local-user")}&password=${encodeURIComponent(password || "")}&returnTo=${encodeURIComponent(returnTo)}`;
      }, 1000);
    }, 1500);
  };

  return (
    <div className="min-h-screen relative flex items-center justify-center overflow-hidden bg-background">
      {/* Background Decorative Elements */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/20 blur-[120px] rounded-full" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-yellow-500/10 blur-[120px] rounded-full" />
      <div className="absolute top-[20%] right-[10%] w-[20%] h-[20%] bg-primary/5 blur-[120px] rounded-full" />

      <div className="container relative z-10 px-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="max-w-[450px] mx-auto"
        >
          {/* Back Button */}
          <Link href="/">
            <Button variant="ghost" className="mb-8 text-muted-foreground hover:text-white group">
              <ArrowLeft className="mr-2 h-4 w-4 group-hover:-translate-x-1 transition-transform" />
              Back to Home
            </Button>
          </Link>

          {/* Logo Section */}
          <div className="flex flex-col items-center mb-8 text-center">
            <div className="h-24 w-24 bg-white/5 border border-white/10 rounded-3xl flex items-center justify-center mb-6 shadow-[0_0_30px_rgba(255,215,0,0.1)] overflow-hidden">
              <img src="/logo.jpg" alt="Cavite Food Business Supply" className="h-full w-full object-cover scale-110" />
            </div>
            <h1 className="text-4xl font-display font-bold text-white tracking-tight">
              Cavite <span className="text-primary italic text-shadow-glow">Mart</span>
            </h1>
            <p className="text-muted-foreground mt-2">Premium Supplies for Your Business</p>
          </div>

          <Card className="border-white/10 bg-black/40 backdrop-blur-xl shadow-2xl rounded-3xl overflow-hidden">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsList className="grid w-full grid-cols-2 bg-white/5 p-1 rounded-none border-b border-white/5">
                <TabsTrigger value="login" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-none py-3">
                  Login
                </TabsTrigger>
                <TabsTrigger value="register" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-none py-3">
                  Register
                </TabsTrigger>
              </TabsList>

              <CardContent className="p-8 pt-6">
                <AnimatePresence mode="wait">
                  {activeTab === "login" ? (
                    <motion.div
                      key="login"
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 10 }}
                      className="space-y-4"
                    >
                      <form onSubmit={handleMockLogin} className="space-y-4">
                        <div className="space-y-2">
                          <Label htmlFor="username" className="text-white/70">Username</Label>
                          <Input
                            id="username"
                            name="username"
                            placeholder="Enter your username"
                            className="bg-white/5 border-white/10 focus:border-primary h-12 rounded-xl"
                            required
                          />
                        </div>
                        <div className="space-y-2">
                          <div className="flex justify-between items-center">
                            <Label htmlFor="password" className="text-white/70">Password</Label>
                            <Button variant="link" className="p-0 h-auto text-primary text-xs">Forgot?</Button>
                          </div>
                          <Input
                            id="password"
                            name="password"
                            type="password"
                            placeholder="••••••••"
                            className="bg-white/5 border-white/10 focus:border-primary h-12 rounded-xl"
                            required
                          />
                        </div>
                        <Button
                          type="submit"
                          disabled={isSubmitting}
                          className="w-full bg-primary text-primary-foreground font-bold h-12 rounded-xl shadow-[0_0_15px_rgba(255,215,0,0.3)] hover:shadow-[0_0_20px_rgba(255,215,0,0.5)] transition-all"
                        >
                          {isSubmitting ? (
                            success ? <Check className="h-5 w-5" /> : <Loader2 className="h-5 w-5 animate-spin" />
                          ) : (
                            <>Sign In <LogIn className="ml-2 h-4 w-4" /></>
                          )}
                        </Button>
                      </form>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="register"
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -10 }}
                      className="space-y-4"
                    >
                      <form onSubmit={handleMockLogin} className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label htmlFor="firstName" className="text-white/70">First Name</Label>
                            <Input id="firstName" placeholder="Juan" className="bg-white/5 border-white/10 focus:border-primary h-12 rounded-xl" required />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="lastName" className="text-white/70">Last Name</Label>
                            <Input id="lastName" placeholder="Dela Cruz" className="bg-white/5 border-white/10 focus:border-primary h-12 rounded-xl" required />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="reg-email" className="text-white/70">Email</Label>
                          <Input id="reg-email" type="email" placeholder="juan@example.com" className="bg-white/5 border-white/10 focus:border-primary h-12 rounded-xl" required />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="reg-password" className="text-white/70">Password</Label>
                          <Input id="reg-password" type="password" placeholder="Create a password" className="bg-white/5 border-white/10 focus:border-primary h-12 rounded-xl" required />
                        </div>
                        <Button
                          type="submit"
                          disabled={isSubmitting}
                          className="w-full bg-primary text-primary-foreground font-bold h-12 rounded-xl shadow-[0_0_15px_rgba(255,215,0,0.3)] hover:shadow-[0_0_20px_rgba(255,215,0,0.5)] transition-all"
                        >
                          {isSubmitting ? (
                            success ? <Check className="h-5 w-5" /> : <Loader2 className="h-5 w-5 animate-spin" />
                          ) : (
                            <>Create Account <UserPlus className="ml-2 h-4 w-4" /></>
                          )}
                        </Button>
                      </form>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className="relative my-8">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-white/10"></div>
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-background px-4 text-muted-foreground">Or continue with</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <a 
                    href="https://www.facebook.com/login" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="flex items-center justify-center border border-white/10 bg-white/5 hover:bg-white/10 text-white h-12 rounded-xl transition-colors"
                  >
                    <Facebook className="mr-2 h-4 w-4 text-[#1877F2]" /> Facebook
                  </a>
                  <a 
                    href="https://accounts.google.com/signin" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="flex items-center justify-center border border-white/10 bg-white/5 hover:bg-white/10 text-white h-12 rounded-xl transition-colors"
                  >
                    <Mail className="mr-2 h-4 w-4" /> Google
                  </a>
                </div>
              </CardContent>
              <CardFooter className="bg-white/5 border-t border-white/5 p-6 flex flex-col scale-check">
                <p className="text-xs text-center text-muted-foreground leading-relaxed">
                  By continuing, you agree to our <br />
                  <span className="text-primary hover:underline cursor-pointer">Terms of Service</span> and <span className="text-primary hover:underline cursor-pointer">Privacy Policy</span>.
                </p>
              </CardFooter>
            </Tabs>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
