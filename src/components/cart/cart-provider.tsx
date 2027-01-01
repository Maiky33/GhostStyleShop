"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";

import { AuthRequiredModal } from "@/components/auth/auth-required-modal";
import type { ApiResponse } from "@/types/api";
import type { CartLine, CartSnapshot } from "@/types/cart";

type AddInput = {
  slug: string;
  quantity?: number;
  size?: string;
  color?: string;
};

type CartContextValue = {
  isAuthenticated: boolean;
  items: CartLine[];
  count: number;
  subtotal: number;
  shipping: number;
  total: number;
  requestAuth: () => void;
  add: (input: AddInput) => Promise<boolean>;
  setQuantity: (itemId: string, quantity: number) => Promise<boolean>;
  remove: (itemId: string) => Promise<boolean>;
  replace: (snapshot: CartSnapshot) => void;
};

const CartContext = createContext<CartContextValue | null>(null);

function applySnapshot(
  payload: ApiResponse<{ cart: CartSnapshot }>,
): CartSnapshot {
  if (!payload.success) {
    throw new Error(payload.message);
  }

  return payload.data.cart;
}

export function CartProvider({
  isAuthenticated,
  initialCart,
  children,
}: {
  isAuthenticated: boolean;
  initialCart: CartSnapshot;
  children: React.ReactNode;
}) {
  const [cart, setCart] = useState<CartSnapshot>(initialCart);
  const [authOpen, setAuthOpen] = useState(false);

  const requestAuth = useCallback(() => {
    setAuthOpen(true);
  }, []);

  const replace = useCallback((snapshot: CartSnapshot) => {
    setCart(snapshot);
  }, []);

  const add = useCallback(
    async (input: AddInput) => {
      if (!isAuthenticated) {
        setAuthOpen(true);
        return false;
      }

      try {
        const response = await fetch("/api/cart", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        const payload = (await response.json()) as ApiResponse<{ cart: CartSnapshot }>;
        setCart(applySnapshot(payload));
        return true;
      } catch {
        return false;
      }
    },
    [isAuthenticated],
  );

  const setQuantity = useCallback(
    async (itemId: string, quantity: number) => {
      if (!isAuthenticated) {
        setAuthOpen(true);
        return false;
      }

      const previous = cart;

      setCart((current) => {
        const items = current.items.map((item) =>
          item.id === itemId ? { ...item, quantity } : item,
        );
        const subtotal = items.reduce(
          (total, item) => total + item.unitPrice * item.quantity,
          0,
        );
        const shipping = items.length > 0 ? current.shipping : 0;
        return {
          items,
          count: items.reduce((total, item) => total + item.quantity, 0),
          subtotal,
          shipping,
          total: subtotal + shipping,
        };
      });

      try {
        const response = await fetch(`/api/cart/${itemId}`, {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ quantity }),
        });
        const payload = (await response.json()) as ApiResponse<{ cart: CartSnapshot }>;
        setCart(applySnapshot(payload));
        return true;
      } catch {
        setCart(previous);
        return false;
      }
    },
    [cart, isAuthenticated],
  );

  const remove = useCallback(
    async (itemId: string) => {
      if (!isAuthenticated) {
        setAuthOpen(true);
        return false;
      }

      const previous = cart;
      setCart((current) => {
        const items = current.items.filter((item) => item.id !== itemId);
        const subtotal = items.reduce(
          (total, item) => total + item.unitPrice * item.quantity,
          0,
        );
        const shipping = items.length > 0 ? current.shipping : 0;
        return {
          items,
          count: items.reduce((total, item) => total + item.quantity, 0),
          subtotal,
          shipping,
          total: subtotal + shipping,
        };
      });

      try {
        const response = await fetch(`/api/cart/${itemId}`, {
          method: "DELETE",
          credentials: "include",
        });
        const payload = (await response.json()) as ApiResponse<{ cart: CartSnapshot }>;
        setCart(applySnapshot(payload));
        return true;
      } catch {
        setCart(previous);
        return false;
      }
    },
    [cart, isAuthenticated],
  );

  const value = useMemo(
    () => ({
      isAuthenticated,
      items: cart.items,
      count: cart.count,
      subtotal: cart.subtotal,
      shipping: cart.shipping,
      total: cart.total,
      requestAuth,
      add,
      setQuantity,
      remove,
      replace,
    }),
    [isAuthenticated, cart, requestAuth, add, setQuantity, remove, replace],
  );

  return (
    <CartContext.Provider value={value}>
      {children}
      <AuthRequiredModal open={authOpen} onClose={() => setAuthOpen(false)} />
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error("useCart must be used within CartProvider");
  }

  return context;
}
