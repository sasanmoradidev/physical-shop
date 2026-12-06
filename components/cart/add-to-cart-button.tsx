"use client";

import { useCartStore } from "@/stores/cart-store";
import { toast } from "sonner";

type Props = {
  id: string;
  title: string;
  price: number;
  stock: number;
  variantId?: string;
  image?: string;
  slug?: string;
};

export function AddToCartButton({
  id,
  title,
  price,
  stock,
  variantId,
  image,
  slug,
}: Props) {
  const addItem = useCartStore((state) => state.addItem);

  function handleAdd() {
    addItem({
      id,
      title,
      price,
      quantity: 1,
      variantId,
      image,
      slug,
    });
    toast.success("محصول به سبد خرید اضافه شد.");
  }

  return (
    <button
      disabled={stock <= 0}
      onClick={handleAdd}
      className="w-full min-h-12 rounded-xl py-3.5 px-4 text-sm font-bold transition disabled:bg-gray-300 disabled:text-gray-500 disabled:cursor-not-allowed bg-green-600 text-white hover:bg-green-700 cursor-pointer"
    >
      {stock > 0 ? "افزودن به سبد خرید" : "ناموجود"}
    </button>
  );
}