import { create } from "zustand";
import { persist } from "zustand/middleware";

interface WishlistStore {
  productIds: string[];
  toggleWishlist: (productId: string) => void;
  isInWishlist: (productId: string) => boolean;
  clearWishlist: () => void;
  getCount: () => number;
}

export const useWishlist = create<WishlistStore>()(
  persist(
    (set, get) => ({
      productIds: [],
      toggleWishlist: (productId: string) =>
        set((state) => {
          const exists = state.productIds.includes(productId);
          return {
            productIds: exists
              ? state.productIds.filter((id) => id !== productId)
              : [...state.productIds, productId],
          };
        }),
      isInWishlist: (productId: string) => get().productIds.includes(productId),
      clearWishlist: () => set({ productIds: [] }),
      getCount: () => get().productIds.length,
    }),
    {
      name: "viola_wishlist",
    }
  )
);
