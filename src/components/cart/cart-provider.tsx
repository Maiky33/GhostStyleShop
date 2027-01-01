"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";

import { AuthRequiredModal } from "@/components/auth/auth-required-modal";
import { snapshotFromItems } from "@/lib/cart";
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
  updatingIds: string[];
  requestAuth: () => void;
  add: (input: AddInput) => Promise<boolean>;
  setQuantity: (itemId: string, quantity: number) => Promise<boolean>;
  remove: (itemId: string) => Promise<boolean>;
  flushQuantityUpdates: () => Promise<void>;
  replace: (snapshot: CartSnapshot) => void;
};

const QUANTITY_SYNC_MS = 400;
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
  const [updatingIds, setUpdatingIds] = useState<string[]>([]);
  const pendingQuantities = useRef(new Map<string, number>());
  const syncTimers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const syncGeneration = useRef(new Map<string, number>());

  const requestAuth = useCallback(() => {
    setAuthOpen(true);
  }, []);

  const replace = useCallback((snapshot: CartSnapshot) => {
    setCart(snapshot);
  }, []);

  const markUpdating = useCallback((itemId: string, updating: boolean) => {
    setUpdatingIds((current) => {
      if (updating) {
        return current.includes(itemId) ? current : [...current, itemId];
      }

      return current.filter((id) => id !== itemId);
    });
  }, []);

  const persistQuantity = useCallback(
    async (itemId: string, quantity: number) => {
      const generation = (syncGeneration.current.get(itemId) ?? 0) + 1;
      syncGeneration.current.set(itemId, generation);
      markUpdating(itemId, true);

      try {
        const response = await fetch(`/api/cart/${itemId}`, {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ quantity }),
        });
        const payload = (await response.json()) as ApiResponse<{ cart: CartSnapshot }>;
        const snapshot = applySnapshot(payload);

        if (syncGeneration.current.get(itemId) !== generation) {
          return true;
        }

        if (pendingQuantities.current.get(itemId) !== quantity) {
          return true;
        }

        pendingQuantities.current.delete(itemId);
        setCart(snapshot);
        return true;
      } catch {
        try {
          const response = await fetch("/api/cart", { credentials: "include" });
          const payload = (await response.json()) as ApiResponse<{
            cart: CartSnapshot;
          }>;
          if (syncGeneration.current.get(itemId) === generation) {
            pendingQuantities.current.delete(itemId);
            setCart(applySnapshot(payload));
          }
        } catch {
          pendingQuantities.current.delete(itemId);
        }
        return false;
      } finally {
        if (syncGeneration.current.get(itemId) === generation) {
          markUpdating(itemId, false);
        }
      }
    },
    [markUpdating],
  );

  const scheduleQuantitySync = useCallback(
    (itemId: string, quantity: number) => {
      pendingQuantities.current.set(itemId, quantity);
      const previousTimer = syncTimers.current.get(itemId);

      if (previousTimer) {
        clearTimeout(previousTimer);
      }

      const timer = setTimeout(() => {
        syncTimers.current.delete(itemId);
        const nextQuantity = pendingQuantities.current.get(itemId);

        if (nextQuantity == null) {
          return;
        }

        void persistQuantity(itemId, nextQuantity);
      }, QUANTITY_SYNC_MS);

      syncTimers.current.set(itemId, timer);
    },
    [persistQuantity],
  );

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

      if (quantity < 1) {
        return false;
      }

      setCart((current) =>
        snapshotFromItems(
          current.items.map((item) =>
            item.id === itemId ? { ...item, quantity } : item,
          ),
        ),
      );
      scheduleQuantitySync(itemId, quantity);
      return true;
    },
    [isAuthenticated, scheduleQuantitySync],
  );

  const flushQuantityUpdates = useCallback(async () => {
    const pending = [...pendingQuantities.current.entries()];

    for (const timer of syncTimers.current.values()) {
      clearTimeout(timer);
    }

    syncTimers.current.clear();

    if (pending.length === 0) {
      return;
    }

    await Promise.all(
      pending.map(([itemId, quantity]) => persistQuantity(itemId, quantity)),
    );
  }, [persistQuantity]);

  const remove = useCallback(
    async (itemId: string) => {
      if (!isAuthenticated) {
        setAuthOpen(true);
        return false;
      }

      const timer = syncTimers.current.get(itemId);

      if (timer) {
        clearTimeout(timer);
        syncTimers.current.delete(itemId);
      }

      pendingQuantities.current.delete(itemId);
      syncGeneration.current.set(
        itemId,
        (syncGeneration.current.get(itemId) ?? 0) + 1,
      );

      let previous: CartSnapshot | null = null;

      setCart((current) => {
        previous = current;
        return snapshotFromItems(current.items.filter((item) => item.id !== itemId));
      });

      markUpdating(itemId, true);

      try {
        const response = await fetch(`/api/cart/${itemId}`, {
          method: "DELETE",
          credentials: "include",
        });
        const payload = (await response.json()) as ApiResponse<{ cart: CartSnapshot }>;
        setCart(applySnapshot(payload));
        return true;
      } catch {
        if (previous) {
          setCart(previous);
        }
        return false;
      } finally {
        markUpdating(itemId, false);
      }
    },
    [isAuthenticated, markUpdating],
  );

  const value = useMemo(
    () => ({
      isAuthenticated,
      items: cart.items,
      count: cart.count,
      subtotal: cart.subtotal,
      shipping: cart.shipping,
      total: cart.total,
      updatingIds,
      requestAuth,
      add,
      setQuantity,
      remove,
      flushQuantityUpdates,
      replace,
    }),
    [
      isAuthenticated,
      cart,
      updatingIds,
      requestAuth,
      add,
      setQuantity,
      remove,
      flushQuantityUpdates,
      replace,
    ],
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
