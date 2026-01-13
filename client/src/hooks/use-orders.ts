import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";
import { type Product } from "./use-products";

export type OrderItem = {
  id: number;
  productId: number;
  quantity: number;
  priceAtPurchase: string;
  product?: Product;
};

export type Order = {
  id: number;
  status: string;
  totalAmount: string;
  createdAt: string;
  items?: OrderItem[];
};

export function useOrders() {
  return useQuery({
    queryKey: [api.orders.list.path],
    queryFn: async () => {
      const res = await fetch(api.orders.list.path, { credentials: "include" });
      if (res.status === 401) return null;
      if (!res.ok) throw new Error("Failed to fetch orders");
      return (await res.json()) as Order[];
    },
  });
}

export function useCreateOrder() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async () => {
      const res = await fetch(api.orders.create.path, {
        method: "POST",
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to place order");
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.orders.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.cart.list.path] });
      toast({
        title: "Order Placed!",
        description: "Thank you for your purchase. We will process it shortly.",
        className: "bg-primary text-primary-foreground border-none",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Could not place order. Please try again.",
        variant: "destructive",
      });
    },
  });
}
