"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { ShopView } from "@/lib/api";

export type StudioShopContextValue = {
  shop: ShopView;
  shopId: number;
  reload: () => void;
};

const StudioShopContext = createContext<StudioShopContextValue | null>(null);

/**
 * Provides the signed-in owner's shop (loaded via api.me.shop() by the studio
 * layout) to every studio page. Only rendered when a shop exists.
 */
export function StudioShopProvider({
  shop,
  reload,
  children,
}: {
  shop: ShopView;
  reload: () => void;
  children: ReactNode;
}) {
  return (
    <StudioShopContext.Provider value={{ shop, shopId: shop.id, reload }}>
      {children}
    </StudioShopContext.Provider>
  );
}

export function useStudioShop(): StudioShopContextValue {
  const value = useContext(StudioShopContext);
  if (!value) {
    throw new Error("useStudioShop must be used inside <StudioShopProvider>");
  }
  return value;
}
