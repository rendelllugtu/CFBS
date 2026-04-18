import { useState, useMemo } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useProducts, useAddProduct, useUpdateProduct, useDeleteProduct, useUploadImage, usePOSCheckout, useAdminOrders, type Product } from "@/hooks/use-products";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Plus, Pencil, Trash2, ShoppingCart, Minus, TrendingUp, Package, DollarSign, Star } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { CATEGORIES } from "@/lib/categories";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { BarChart, Bar, XAxis, YAxis, Tooltip as RechartsTooltip, ResponsiveContainer } from "recharts";

export default function Admin() {
  const { user } = useAuth();
  const { data: products, isLoading } = useProducts();
  const { data: adminOrders } = useAdminOrders();
  const addProduct = useAddProduct();
  const updateProduct = useUpdateProduct();
  const deleteProduct = useDeleteProduct();
  const uploadImage = useUploadImage();
  const posCheckout = usePOSCheckout();
  const { toast } = useToast();

  const [editingProduct, setEditingProduct] = useState<Partial<Product> | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const [posCart, setPosCart] = useState<{product: Product, quantity: number}[]>([]);
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [referenceNumber, setReferenceNumber] = useState("");

  // compute analytics
  const analytics = useMemo(() => {
    if (!adminOrders) return { totalSales: 0, orderCount: 0, chartData: [], topProducts: [] };

    let totalSales = 0;
    const dailySales: Record<string, number> = {};
    const productAgg: Record<number, { name: string, qty: number, rev: number }> = {};

    adminOrders.forEach(order => {
      if (order.status !== 'completed') return;
      totalSales += Number(order.totalAmount);
      
      const dateStr = new Date(order.createdAt).toLocaleDateString();
      dailySales[dateStr] = (dailySales[dateStr] || 0) + Number(order.totalAmount);

      order.items?.forEach((item: any) => {
        if (!productAgg[item.productId]) {
          productAgg[item.productId] = { name: item.product?.name || "Item " + item.productId, qty: 0, rev: 0 };
        }
        productAgg[item.productId].qty += item.quantity;
        productAgg[item.productId].rev += Number(item.priceAtPurchase) * item.quantity;
      });
    });

    const chartData = Object.keys(dailySales)
      .map(date => ({ date, sales: dailySales[date] }))
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    const topProducts = Object.values(productAgg)
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 5);

    return { 
      totalSales, 
      orderCount: adminOrders.length, 
      chartData, 
      topProducts 
    };
  }, [adminOrders]);

  if (!user || (user.role !== "admin" && user.username !== "Admin" && user.username !== "local-user")) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container mx-auto px-4 py-32 text-center">
          <h1 className="text-4xl font-bold text-white mb-4">Access Denied</h1>
          <p className="text-muted-foreground">You do not have permission to view the admin dashboard.</p>
        </div>
      </div>
    );
  }

  const handleSave = async () => {
    if (!editingProduct?.name || !editingProduct?.price || !editingProduct?.category) {
      toast({ title: "Error", description: "Name, price, and category are required", variant: "destructive" });
      return;
    }

    try {
      let imageUrl = editingProduct.imageUrl || "";

      if (imageFile) {
        setUploading(true);
        const { imageUrl: uploadedUrl } = await uploadImage.mutateAsync(imageFile);
        imageUrl = uploadedUrl;
        setUploading(false);
      }

      const productData = {
        ...editingProduct,
        imageUrl,
        stock: parseInt(editingProduct.stock as any) || 0,
        price: editingProduct.price.toString(),
      };

      if (productData.id) {
        await updateProduct.mutateAsync({ id: productData.id, data: productData });
        toast({ title: "Success", description: "Product updated successfully" });
      } else {
        await addProduct.mutateAsync(productData);
        toast({ title: "Success", description: "Product added successfully" });
      }

      setIsDialogOpen(false);
      setEditingProduct(null);
      setImageFile(null);
    } catch (err) {
      toast({ title: "Error", description: "Failed to save product", variant: "destructive" });
      setUploading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (confirm("Are you sure you want to delete this product?")) {
      try {
        await deleteProduct.mutateAsync(id);
        toast({ title: "Success", description: "Product deleted" });
      } catch (err) {
        toast({ title: "Error", description: "Failed to delete product", variant: "destructive" });
      }
    }
  };

  const openEdit = (prod: Product) => {
    setEditingProduct(prod);
    setImageFile(null);
    setIsDialogOpen(true);
  };

  const openNew = () => {
    setEditingProduct({ name: "", description: "", price: "", category: "Packages", stock: 10, imageUrl: "" });
    setImageFile(null);
    setIsDialogOpen(true);
  };

  const addToPosCart = (product: Product) => {
    if (product.stock <= 0) {
      toast({ title: "Error", description: "Product is out of stock", variant: "destructive" });
      return;
    }

    setPosCart(prev => {
      const existing = prev.find(item => item.product.id === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) {
          toast({ title: "Warning", description: "Cannot add more than available stock", variant: "destructive" });
          return prev;
        }
        return prev.map(item => item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const decreasePosQuantity = (productId: number) => {
    setPosCart(prev => {
       const existing = prev.find(item => item.product.id === productId);
       if (existing && existing.quantity > 1) {
          return prev.map(item => item.product.id === productId ? { ...item, quantity: item.quantity - 1 } : item);
       }
       return prev.filter(item => item.product.id !== productId);
    });
  };

  const handlePosCheckout = async () => {
    if (posCart.length === 0) return;
    if (paymentMethod === "gcash" && !referenceNumber.trim()) {
      toast({ title: "Error", description: "GCash Reference Number is required", variant: "destructive" });
      return;
    }
    
    try {
      await posCheckout.mutateAsync({
        items: posCart.map(item => ({ productId: item.product.id, quantity: item.quantity })),
        paymentMethod,
        referenceNumber: paymentMethod === 'gcash' ? referenceNumber : undefined
      });
      toast({ title: "Success", description: "POS Checkout completed! Stock updated." });
      setPosCart([]);
      setReferenceNumber("");
      setPaymentMethod("cash");
    } catch (err: any) {
      toast({ title: "Checkout Failed", description: err.message || "Failed to checkout", variant: "destructive" });
    }
  };

  const posTotal = posCart.reduce((sum, item) => sum + (Number(item.product.price) * item.quantity), 0);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      <main className="container mx-auto px-4 py-24 pb-12 transition-all duration-300">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-4xl font-display font-bold text-white tracking-tight">Admin Dashboard</h1>
        </div>

        <Tabs defaultValue="inventory" className="w-full">
          <TabsList className="mb-8 bg-white/5 border border-white/10 p-1">
            <TabsTrigger value="inventory" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">Inventory Management</TabsTrigger>
            <TabsTrigger value="pos" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">Point of Sale (POS)</TabsTrigger>
            <TabsTrigger value="analytics" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">Reports & Analytics</TabsTrigger>
          </TabsList>

          <TabsContent value="inventory">
            <div className="flex justify-end mb-4">
              <Button onClick={openNew} className="bg-primary hover:bg-primary/90 text-primary-foreground">
                <Plus className="mr-2 h-4 w-4" /> Add Product
              </Button>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden glass-panel backdrop-blur-xl">
              {isLoading ? (
                <div className="p-12 flex justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="border-white/10 hover:bg-white/5">
                      <TableHead className="text-white/60">Image</TableHead>
                      <TableHead className="text-white/60">Name</TableHead>
                      <TableHead className="text-white/60">Category</TableHead>
                      <TableHead className="text-white/60">Price</TableHead>
                      <TableHead className="text-white/60">Stock</TableHead>
                      <TableHead className="text-white/60 text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {products?.map((prod) => (
                      <TableRow key={prod.id} className="border-white/10 hover:bg-white/5">
                        <TableCell>
                          <img src={prod.imageUrl} alt={prod.name} className="w-12 h-12 object-cover rounded-md" />
                        </TableCell>
                        <TableCell className="font-medium text-white flex items-center gap-2">
                          {prod.name}
                          {prod.isFeatured && <Star className="h-4 w-4 fill-primary text-primary" />}
                          {prod.isSale && <Badge variant="outline" className="text-[10px] border-primary text-primary">SALE</Badge>}
                        </TableCell>
                        <TableCell className="text-white/70">{prod.category}</TableCell>
                        <TableCell className="text-white/70">₱{parseFloat(prod.price).toLocaleString()}</TableCell>
                        <TableCell className="text-white/70">
                          <span className={`px-2 py-1 rounded-full text-xs ${prod.stock <= 0 ? 'bg-red-500/20 text-red-400' : 'bg-green-500/20 text-green-400'}`}>
                            {prod.stock}
                          </span>
                        </TableCell>
                        <TableCell className="text-right space-x-2">
                          <Button variant="ghost" size="icon" onClick={() => openEdit(prod)} className="hover:text-primary">
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => handleDelete(prod.id)} className="hover:text-destructive text-red-400">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </div>
          </TabsContent>

          <TabsContent value="pos" className="mt-0">
             <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2">
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                     {products?.map(prod => (
                        <div 
                          key={prod.id} 
                          onClick={() => addToPosCart(prod)}
                          className={`p-4 rounded-xl border bg-white/5 cursor-pointer transition-colors backdrop-blur-sm
                            ${prod.stock > 0 ? 'border-white/10 hover:border-primary hover:bg-white/10' : 'border-red-500/30 opacity-50 cursor-not-allowed'}`}
                        >
                            <img src={prod.imageUrl} alt={prod.name} className="w-full h-32 object-cover rounded-lg mb-3" />
                            <h3 className="font-medium text-white text-sm line-clamp-2 leading-tight">{prod.name}</h3>
                            <div className="flex justify-between items-center mt-2">
                              <span className="text-primary font-bold">₱{parseFloat(prod.price).toLocaleString()}</span>
                              <span className="text-xs text-white/50">Stock: {prod.stock}</span>
                            </div>
                        </div>
                     ))}
                  </div>
                </div>

                <div className="lg:col-span-1">
                   <div className="bg-white/5 border border-white/10 rounded-2xl p-6 glass-panel backdrop-blur-xl sticky top-24">
                      <h2 className="text-2xl font-bold text-white flex items-center gap-2 mb-6">
                         <ShoppingCart className="w-6 h-6 text-primary" />
                         Current Order
                      </h2>

                      {posCart.length === 0 ? (
                         <div className="text-center py-12 text-white/50">
                           No items in order
                         </div>
                      ) : (
                         <>
                            <ScrollArea className="h-[250px] mb-6 pr-4">
                               <div className="space-y-4">
                                  {posCart.map(item => (
                                     <div key={item.product.id} className="flex justify-between items-center bg-black/20 p-3 rounded-lg border border-white/5">
                                        <div className="flex-1 pr-2">
                                           <h4 className="text-sm text-white font-medium line-clamp-1">{item.product.name}</h4>
                                           <div className="text-primary text-sm">₱{parseFloat(item.product.price).toLocaleString()}</div>
                                        </div>
                                        <div className="flex items-center gap-2 bg-white/10 rounded-md p-1">
                                           <Button variant="ghost" size="icon" className="h-6 w-6 text-white hover:text-white hover:bg-white/20" onClick={() => decreasePosQuantity(item.product.id)}>
                                              <Minus className="h-3 w-3" />
                                           </Button>
                                           <span className="text-white text-sm w-4 text-center">{item.quantity}</span>
                                           <Button variant="ghost" size="icon" className="h-6 w-6 text-white hover:text-white hover:bg-white/20" onClick={() => addToPosCart(item.product)}>
                                              <Plus className="h-3 w-3" />
                                           </Button>
                                        </div>
                                     </div>
                                  ))}
                               </div>
                            </ScrollArea>
                            
                            <div className="pt-4 border-t border-white/10 mb-4">
                               <div className="flex justify-between text-white text-lg font-bold">
                                  <span>Total</span>
                                  <span className="text-primary">₱{posTotal.toLocaleString()}</span>
                               </div>
                            </div>
                            
                            <div className="mb-6 space-y-3">
                               <label className="text-sm font-medium text-white/70">Payment Method</label>
                               <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                                 <SelectTrigger className="bg-white/5 border-white/10 text-white">
                                   <SelectValue placeholder="Select payment method" />
                                 </SelectTrigger>
                                 <SelectContent>
                                   <SelectItem value="cash">Cash</SelectItem>
                                   <SelectItem value="gcash">GCash</SelectItem>
                                 </SelectContent>
                               </Select>
                               
                               {paymentMethod === 'gcash' && (
                                 <div className="mt-3 p-4 bg-white/5 rounded-lg border border-primary/30 flex flex-col items-center">
                                   <img src="https://upload.wikimedia.org/wikipedia/commons/d/d0/QR_code_for_mobile_English_Wikipedia.svg" alt="GCash QR" className="w-32 h-32 bg-white p-2 rounded-lg mb-3" />
                                   <p className="text-xs text-center text-white/50 mb-3">Scan to pay with GCash. Enter Ref No. below.</p>
                                   <Input 
                                     placeholder="Enter GCash Ref No." 
                                     value={referenceNumber}
                                     onChange={(e) => setReferenceNumber(e.target.value)}
                                     className="bg-black/20 border-white/10 text-center text-white"
                                   />
                                 </div>
                               )}
                            </div>

                            <Button 
                               className="w-full h-12 text-lg font-bold bg-primary hover:bg-primary/90"
                               onClick={handlePosCheckout}
                               disabled={posCheckout.isPending}
                            >
                               {posCheckout.isPending ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : null}
                               Process Transaction
                            </Button>
                         </>
                      )}
                   </div>
                </div>
             </div>
          </TabsContent>
          
          <TabsContent value="analytics" className="mt-0">
             <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
               <Card className="bg-white/5 border-white/10 text-white backdrop-blur-xl">
                 <CardHeader className="flex flex-row items-center justify-between pb-2">
                   <CardTitle className="text-sm font-medium text-white/70">Total Revenue</CardTitle>
                   <DollarSign className="w-4 h-4 text-primary" />
                 </CardHeader>
                 <CardContent>
                   <div className="text-2xl font-bold">₱{analytics.totalSales.toLocaleString()}</div>
                 </CardContent>
               </Card>
               <Card className="bg-white/5 border-white/10 text-white backdrop-blur-xl">
                 <CardHeader className="flex flex-row items-center justify-between pb-2">
                   <CardTitle className="text-sm font-medium text-white/70">Total Orders</CardTitle>
                   <ShoppingCart className="w-4 h-4 text-primary" />
                 </CardHeader>
                 <CardContent>
                   <div className="text-2xl font-bold">{analytics.orderCount}</div>
                 </CardContent>
               </Card>
               <Card className="bg-white/5 border-white/10 text-white backdrop-blur-xl">
                 <CardHeader className="flex flex-row items-center justify-between pb-2">
                   <CardTitle className="text-sm font-medium text-white/70">Average Order Value</CardTitle>
                   <TrendingUp className="w-4 h-4 text-primary" />
                 </CardHeader>
                 <CardContent>
                   <div className="text-2xl font-bold">
                     ₱{analytics.orderCount > 0 ? Math.round(analytics.totalSales / analytics.orderCount).toLocaleString() : 0}
                   </div>
                 </CardContent>
               </Card>
             </div>
             
             <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card className="bg-white/5 border-white/10 text-white backdrop-blur-xl">
                  <CardHeader>
                    <CardTitle>Sales Over Time</CardTitle>
                  </CardHeader>
                  <CardContent className="h-[300px]">
                    {analytics.chartData.length > 0 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={analytics.chartData}>
                          <XAxis dataKey="date" stroke="#ffffff50" fontSize={12} tickLine={false} axisLine={false} />
                          <YAxis stroke="#ffffff50" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `₱${value}`} />
                          <RechartsTooltip cursor={{fill: '#ffffff10'}} contentStyle={{backgroundColor: '#1E1E1E', borderColor: '#ffffff20', color: '#fff'}} />
                          <Bar dataKey="sales" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="h-full flex items-center justify-center text-white/40">No sales data yet</div>
                    )}
                  </CardContent>
                </Card>

                <Card className="bg-white/5 border-white/10 text-white backdrop-blur-xl">
                  <CardHeader>
                    <CardTitle>Top Selling Products</CardTitle>
                  </CardHeader>
                  <CardContent>
                     {analytics.topProducts.length > 0 ? (
                       <Table>
                         <TableHeader>
                           <TableRow className="border-white/10 glass-panel">
                             <TableHead className="text-white/60">Product</TableHead>
                             <TableHead className="text-white/60 text-right">Sold</TableHead>
                             <TableHead className="text-white/60 text-right">Revenue</TableHead>
                           </TableRow>
                         </TableHeader>
                         <TableBody>
                           {analytics.topProducts.map((prod, idx) => (
                             <TableRow key={idx} className="border-white/10 hover:bg-white/5">
                               <TableCell className="font-medium text-white">{prod.name}</TableCell>
                               <TableCell className="text-right text-white/70">{prod.qty}</TableCell>
                               <TableCell className="text-right text-primary font-bold">₱{prod.rev.toLocaleString()}</TableCell>
                             </TableRow>
                           ))}
                         </TableBody>
                       </Table>
                     ) : (
                       <div className="h-[200px] flex items-center justify-center text-white/40">No products sold yet</div>
                     )}
                  </CardContent>
                </Card>
             </div>
          </TabsContent>
        </Tabs>

        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="sm:max-w-[425px] bg-background border-white/20 text-white">
            <DialogHeader>
              <DialogTitle className="text-2xl font-bold">{editingProduct?.id ? 'Edit Product' : 'New Product'}</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <label className="text-sm font-medium">Name</label>
                <Input 
                  value={editingProduct?.name || ''} 
                  onChange={e => setEditingProduct({ ...editingProduct, name: e.target.value })}
                  className="bg-white/5 border-white/10"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <label className="text-sm font-medium">Price (₱)</label>
                  <Input 
                    type="number"
                    value={editingProduct?.price || ''} 
                    onChange={e => setEditingProduct({ ...editingProduct, price: e.target.value })}
                    className="bg-white/5 border-white/10"
                  />
                </div>
                <div className="grid gap-2">
                  <label className="text-sm font-medium">Stock</label>
                  <Input 
                    type="number"
                    value={editingProduct?.stock ?? ''} 
                    onChange={e => setEditingProduct({ ...editingProduct, stock: parseInt(e.target.value) })}
                    className="bg-white/5 border-white/10"
                  />
                </div>
              </div>
              <div className="grid gap-2">
                <label className="text-sm font-medium">Category</label>
                <Select 
                  value={editingProduct?.category || ''} 
                  onValueChange={val => setEditingProduct({ ...editingProduct, category: val })}
                >
                  <SelectTrigger className="bg-white/5 border-white/10">
                    <SelectValue placeholder="Select Category" />
                  </SelectTrigger>
                  <SelectContent className="bg-background border-white/20">
                    {CATEGORIES.map(cat => (
                      <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <label className="text-sm font-medium">Description</label>
                <Input 
                  value={editingProduct?.description || ''} 
                  onChange={e => setEditingProduct({ ...editingProduct, description: e.target.value })}
                  className="bg-white/5 border-white/10"
                />
              </div>
              
              <div className="grid gap-4 p-4 bg-primary/5 rounded-2xl border border-primary/20 mt-2">
                <h4 className="text-sm font-bold text-primary uppercase tracking-widest flex items-center gap-2">
                  <Star className="h-4 w-4" /> Promotions & Marketing
                </h4>
                
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label className="text-sm font-bold">Featured Product</Label>
                    <p className="text-[10px] text-muted-foreground italic">Showcase on Home Page hero section</p>
                  </div>
                  <Switch 
                    checked={editingProduct?.isFeatured || false} 
                    onCheckedChange={checked => setEditingProduct({ ...editingProduct, isFeatured: checked })}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label className="text-sm font-bold">Enable Sale Price</Label>
                    <p className="text-[10px] text-muted-foreground italic">Highlight discounts to customers</p>
                  </div>
                  <Switch 
                    checked={editingProduct?.isSale || false} 
                    onCheckedChange={checked => setEditingProduct({ ...editingProduct, isSale: checked })}
                  />
                </div>

                {editingProduct?.isSale && (
                  <div className="grid gap-2 animate-in slide-in-from-top-2">
                    <Label className="text-xs font-medium">Sale Price (₱)</Label>
                    <Input 
                      type="number"
                      value={editingProduct?.salePrice || ''} 
                      onChange={e => setEditingProduct({ ...editingProduct, salePrice: e.target.value })}
                      placeholder="Enter discounted price"
                      className="bg-black/20 border-primary/20 h-9"
                    />
                  </div>
                )}

                <div className="grid gap-2">
                  <Label className="text-xs font-medium">Custom Promo Badge (Optional)</Label>
                  <Input 
                    value={editingProduct?.promoLabel || ''} 
                    onChange={e => setEditingProduct({ ...editingProduct, promoLabel: e.target.value })}
                    placeholder="e.g. HOT, NEW, LIMITED"
                    className="bg-black/20 border-white/10 h-9 placeholder:text-white/20"
                  />
                </div>
              </div>

              <div className="grid gap-2">
                <label className="text-sm font-medium">Image Settings</label>
                <div className="flex flex-col gap-2 p-3 bg-white/5 rounded-md border border-white/10">
                  <span className="text-xs text-white/50 mb-1">Option 1: Upload File</span>
                  <Input 
                    type="file" 
                    accept="image/*"
                    onChange={e => setImageFile(e.target.files?.[0] || null)}
                    className="bg-black/20 border-white/10 cursor-pointer text-xs mb-2"
                  />
                  <span className="text-xs text-white/50 mb-1">Option 2: Image URL</span>
                  <Input 
                    value={editingProduct?.imageUrl || ''} 
                    onChange={e => setEditingProduct({ ...editingProduct, imageUrl: e.target.value })}
                    placeholder="/images/example.jpg"
                    className="bg-white/5 border-white/10 text-xs"
                    disabled={!!imageFile}
                  />
                </div>
              </div>

            </div>
            <div className="flex justify-end gap-3 mt-4">
              <Button variant="ghost" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleSave} disabled={uploading} className="bg-primary hover:bg-primary/90 text-primary-foreground min-w-[100px]">
                {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Save Item'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
}
