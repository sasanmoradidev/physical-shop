import { create } from "zustand";
import { persist } from "zustand/middleware";

export type CartItem = {
  id: string;
  title: string;
  price: number;
  quantity: number;
  stock?: number;
  variantId?: string;
  image?: string;
  slug?: string;
};

type CartStore = {
  items: CartItem[];

  addItem: (item: CartItem) => void;
  removeItem: (id: string, variantId?: string) => void;
  increase: (id: string, variantId?: string) => void;
  decrease: (id: string, variantId?: string) => void;
  updateStockLimit: (id: string, stock: number, variantId?: string) => void;

  clearCart: () => void;
};

const isSameItem = (
  a: { id: string; variantId?: string },
  b: { id: string; variantId?: string }
) => a.id === b.id && (a.variantId ?? undefined) === (b.variantId ?? undefined);

export const useCartStore = create<CartStore>()(
  persist(
    (set) => ({
      items: [],

      addItem: (item) =>
        set((state) => {
          if (item.stock !== undefined && item.stock <= 0) {
            return state;
          }

          const existing = state.items.find((i) => isSameItem(i, item));

          if (existing) {
            const maxStock = item.stock ?? existing.stock;
            if (maxStock !== undefined && existing.quantity >= maxStock) {
              return state;
            }

            return {
              items: state.items.map((i) =>
                isSameItem(i, item)
                  ? {
                      ...i,
                      price: item.price,
                      stock: maxStock,
                      quantity: i.quantity + 1,
                    }
                  : i
              ),
            };
          }

          const initialQty =
            item.stock !== undefined
              ? Math.min(item.quantity, item.stock)
              : item.quantity;

          if (initialQty <= 0) return state;

          return {
            items: [...state.items, { ...item, quantity: initialQty }],
          };
        }),

      removeItem: (id, variantId) =>
        set((state) => ({
          items: state.items.filter(
            (i) => !isSameItem(i, { id, variantId })
          ),
        })),

      increase: (id, variantId) =>
        set((state) => ({
          items: state.items.map((i) => {
            if (!isSameItem(i, { id, variantId })) return i;
            if (i.stock !== undefined && i.quantity >= i.stock) {
              return i;
            }
            return { ...i, quantity: i.quantity + 1 };
          }),
        })),

      decrease: (id, variantId) =>
        set((state) => ({
          items: state.items
            .map((i) =>
              isSameItem(i, { id, variantId })
                ? { ...i, quantity: i.quantity - 1 }
                : i
            )
            .filter((i) => i.quantity > 0),
        })),

      updateStockLimit: (id, stock, variantId) =>
        set((state) => ({
          items: state.items
            .map((i) => {
              if (!isSameItem(i, { id, variantId })) return i;
              const safeStock = Math.max(0, stock);
              return {
                ...i,
                stock: safeStock,
                quantity: safeStock > 0 ? Math.min(i.quantity, safeStock) : 0,
              };
            })
            .filter((i) => i.quantity > 0),
        })),

      clearCart: () => set({ items: [] }),
    }),
    {
      name: "cart-storage",
    }
  )
);