"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";

import { AuthRequiredModal } from "@/components/auth/auth-required-modal";
import type { ApiResponse } from "@/types/api";

type FavoritesContextValue = {
  isAuthenticated: boolean;
  isFavorite: (slug: string) => boolean;
  requestAuth: () => void;
  toggle: (slug: string) => Promise<boolean>;
  remove: (slug: string) => Promise<boolean>;
  clear: () => Promise<boolean>;
};

const FavoritesContext = createContext<FavoritesContextValue | null>(null);

type FavoritesProviderProps = {
  isAuthenticated: boolean;
  initialSlugs: string[];
  children: React.ReactNode;
};

export function FavoritesProvider({
  isAuthenticated,
  initialSlugs,
  children,
}: FavoritesProviderProps) {
  const [slugs, setSlugs] = useState<Set<string>>(() => new Set(initialSlugs));
  const [authOpen, setAuthOpen] = useState(false);

  const isFavorite = useCallback((slug: string) => slugs.has(slug), [slugs]);

  const requestAuth = useCallback(() => {
    setAuthOpen(true);
  }, []);

  const toggle = useCallback(
    async (slug: string) => {
      if (!isAuthenticated) {
        setAuthOpen(true);
        return false;
      }

      const wasFavorite = slugs.has(slug);
      setSlugs((current) => {
        const next = new Set(current);
        if (wasFavorite) {
          next.delete(slug);
        } else {
          next.add(slug);
        }
        return next;
      });

      try {
        const response = await fetch("/api/favorites", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ slug }),
        });
        const payload = (await response.json()) as ApiResponse<{
          favorited: boolean;
          slug: string;
        }>;

        if (!payload.success) {
          throw new Error(payload.message);
        }

        setSlugs((current) => {
          const next = new Set(current);
          if (payload.data.favorited) {
            next.add(slug);
          } else {
            next.delete(slug);
          }
          return next;
        });

        return payload.data.favorited;
      } catch {
        setSlugs((current) => {
          const next = new Set(current);
          if (wasFavorite) {
            next.add(slug);
          } else {
            next.delete(slug);
          }
          return next;
        });
        return wasFavorite;
      }
    },
    [isAuthenticated, slugs],
  );

  const remove = useCallback(
    async (slug: string) => {
      if (!isAuthenticated) {
        setAuthOpen(true);
        return false;
      }

      setSlugs((current) => {
        const next = new Set(current);
        next.delete(slug);
        return next;
      });

      try {
        const response = await fetch(`/api/favorites/${encodeURIComponent(slug)}`, {
          method: "DELETE",
          credentials: "include",
        });
        const payload = (await response.json()) as ApiResponse<{ removed: boolean }>;

        if (!payload.success) {
          throw new Error(payload.message);
        }

        return true;
      } catch {
        setSlugs((current) => new Set(current).add(slug));
        return false;
      }
    },
    [isAuthenticated],
  );

  const clear = useCallback(async () => {
    if (!isAuthenticated) {
      setAuthOpen(true);
      return false;
    }

    const previous = new Set(slugs);
    setSlugs(new Set());

    try {
      const response = await fetch("/api/favorites", {
        method: "DELETE",
        credentials: "include",
      });
      const payload = (await response.json()) as ApiResponse<{ cleared: boolean }>;

      if (!payload.success) {
        throw new Error(payload.message);
      }

      return true;
    } catch {
      setSlugs(previous);
      return false;
    }
  }, [isAuthenticated, slugs]);

  const value = useMemo(
    () => ({
      isAuthenticated,
      isFavorite,
      requestAuth,
      toggle,
      remove,
      clear,
    }),
    [isAuthenticated, isFavorite, requestAuth, toggle, remove, clear],
  );

  return (
    <FavoritesContext.Provider value={value}>
      {children}
      <AuthRequiredModal open={authOpen} onClose={() => setAuthOpen(false)} />
    </FavoritesContext.Provider>
  );
}

export function useFavorites() {
  const context = useContext(FavoritesContext);

  if (!context) {
    throw new Error("useFavorites must be used within FavoritesProvider");
  }

  return context;
}
