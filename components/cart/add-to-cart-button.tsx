"use client";

import Link from "next/link";
import { useCartStore } from "@/stores/cart-store";
import { useMounted } from "@/hooks/use-mounted";
import { toast } from "sonner";
import { Plus, Minus, Trash2, ShoppingBag } from "lucide-react";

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
  const mounted = useMounted();
  const { items, addItem, increase, decrease, removeItem } = useCartStore();

  const cartItem = mounted
    ? items.find((i) => i.id === id && i.variantId === variantId)
    : undefined;

  function handleAdd() {
    if (stock <= 0) return;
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

  function handleIncrease() {
    if (!cartItem) return;
    if (cartItem.quantity >= stock) {
      toast.warning("حداکثر موجودی این کالا در سبد خرید شما قرار دارد.");
      return;
    }
    increase(id, variantId);
  }

  function handleDecreaseOrRemove() {
    if (!cartItem) return;
    if (cartItem.quantity <= 1) {
      removeItem(id, variantId);
      toast.info("محصول از سبد خرید حذف شد.");
    } else {
      decrease(id, variantId);
    }
  }

  // اگر محصول در سبد خرید وجود دارد -> نمایش شمارنده + دکمه مربعی سبد خرید
  if (cartItem && cartItem.quantity > 0) {
    return (
      <div className="flex items-center gap-2.5 w-full animate-fade-in">
        {/* باکس شمارنده (+ ، تعداد ، - یا سطل آشغال) */}
        <div className="flex-1 h-12 rounded-xl border border-zinc-200 bg-white px-2 flex items-center justify-between shadow-2xs">
          <button
            type="button"
            onClick={handleIncrease}
            disabled={cartItem.quantity >= stock}
            aria-label="افزایش تعداد"
            className="h-9 w-9 rounded-lg flex items-center justify-center text-zinc-700 hover:bg-zinc-100 disabled:opacity-35 disabled:cursor-not-allowed transition cursor-pointer"
          >
            <Plus className="h-4 w-4" />
          </button>

          <span className="font-black text-base text-zinc-900 select-none">
            {cartItem.quantity.toLocaleString("fa-IR")}
          </span>

          <button
            type="button"
            onClick={handleDecreaseOrRemove}
            aria-label={cartItem.quantity === 1 ? "حذف از سبد خرید" : "کاهش تعداد"}
            className="h-9 w-9 rounded-lg flex items-center justify-center text-zinc-600 hover:bg-red-50 hover:text-red-600 transition cursor-pointer"
          >
            {cartItem.quantity === 1 ? (
              <Trash2 className="h-4 w-4 text-zinc-500 hover:text-red-600" />
            ) : (
              <Minus className="h-4 w-4" />
            )}
          </button>
        </div>

        {/* دکمه مربعی آیکون سبد خرید (هدایت به /cart) */}
        <Link
          href="/cart"
          title="مشاهده سبد خرید"
          aria-label="مشاهده سبد خرید"
          className="h-12 w-12 shrink-0 rounded-xl bg-brand hover:bg-brand-hover text-brand-foreground flex items-center justify-center shadow-sm transition"
        >
          <ShoppingBag className="h-5 w-5" />
        </Link>
      </div>
    );
  }

  // حالت پیش‌فرض (وقتی در سبد نیست)
  return (
    <button
      type="button"
      disabled={stock <= 0}
      onClick={handleAdd}
      className="w-full min-h-12 rounded-xl py-3.5 px-4 text-sm font-bold transition disabled:bg-zinc-200 disabled:text-zinc-400 disabled:cursor-not-allowed bg-brand hover:bg-brand-hover text-brand-foreground shadow-sm cursor-pointer"
    >
      {stock > 0 ? "افزودن به سبد خرید" : "ناموجود"}
    </button>
  );
}