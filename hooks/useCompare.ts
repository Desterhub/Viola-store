"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { toast } from "sonner";
import { soundLab } from "@/components/experience/SoundLabAudioEngine";

export interface CompareProduct {
  id: string;
  name: string;
  slug: string;
  price_mrp: number;
  price_discounted?: number | null;
  main_image_url?: string | null;
  brand_name?: string;
  category_slug?: string;
  category_name?: string;
  specs?: Array<{ key: string; value: string }>;
}

interface CompareStore {
  items: CompareProduct[];
  isOpen: boolean;
  addItem: (product: CompareProduct) => void;
  removeItem: (id: string) => void;
  clearItems: () => void;
  setIsOpen: (open: boolean) => void;
  toggleCompare: (product: CompareProduct) => void;
  isInCompare: (id: string) => boolean;
}

export const useCompare = create<CompareStore>()(
  persist(
    (set, get) => ({
      items: [],
      isOpen: false,
      addItem: (product) => {
        const { items } = get();
        if (items.some((i) => i.id === product.id)) return;
        if (items.length >= 3) {
          soundLab.triggerHaptic(25);
          toast.error("You can compare up to 3 products at a time.");
          return;
        }
        soundLab.triggerHaptic([15, 30, 15]);
        set({ items: [...items, product] });
        toast.success(`Added ${product.name} to comparison`);
      },
      removeItem: (id) => {
        soundLab.triggerHaptic(12);
        set((state) => ({ items: state.items.filter((i) => i.id !== id) }));
      },
      clearItems: () => {
        soundLab.triggerHaptic(12);
        set({ items: [], isOpen: false });
      },
      setIsOpen: (isOpen) => set({ isOpen }),
      toggleCompare: (product) => {
        const { items, addItem, removeItem } = get();
        if (items.some((i) => i.id === product.id)) {
          removeItem(product.id);
        } else {
          addItem(product);
        }
      },
      isInCompare: (id) => get().items.some((i) => i.id === id),
    }),
    {
      name: "viola_compare_storage",
    }
  )
);
