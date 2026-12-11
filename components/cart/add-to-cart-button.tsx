"use client";

import { useEffect } from "react";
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
  const { items, addItem, increase, decrease, removeItem, updateStockLimit } =
    useCartStore();

  const cartItem = mounted
    ? items.find(
        (i) =>
          i.id === id &&
          (i.variantId ?? undefined) === (variantId ?? undefined)
      )
    : undefined;

  // اگر کالا قبلاً در سبد بوده و موجودی انبار تغییر کرده، سقف موجودی سبد همگام شود
  useEffect(() => {
    if (!mounted || !cartItem) return;
    if (cartItem.stock !== stock || cartItem.quantity > stock) {
      updateStockLimit(id, stock, variantId);
    }
  }, [mounted, id, variantId, stock, cartItem, updateStockLimit]);

  function handleAdd() {
    if (stock <= 0) {
      toast.error("این کالا در حال حاضر ناموجود است.", { duration: 2500 });
      return;
    }
    addItem({
      id,
      title,
      price,
      quantity: 1,
      stock,
      variantId,
      image,
      slug,
    });
    toast.success("محصول به سبد خرید اضافه شد.", { duration: 1500 });
  }

  function handleIncrease() {
    if (!cartItem || cartItem.quantity >= stock) return;
    increase(id, variantId);
  }

  function handleDecreaseOrRemove() {
    if (!cartItem) return;
    if (cartItem.quantity <= 1) {
      removeItem(id, variantId);
      toast.info("محصول از سبد خرید حذف شد.", { duration: 1500 });
    } else {
      decrease(id, variantId);
    }
  }

  if (cartItem && cartItem.quantity > 0 && stock > 0) {
    const isMaxReached = cartItem.quantity >= stock;

    return (
      <div className="space-y-1.5 w-full animate-fade-in">
        <div className="flex items-center gap-2.5 w-full">
          {/* باکس شمارنده (+ ، تعداد ، - یا سطل آشغال) */}
          <div className="flex-1 h-12 rounded-xl border border-zinc-200 bg-white px-2 flex items-center justify-between shadow-2xs">
            <button
              type="button"
              onClick={handleIncrease}
              disabled={isMaxReached}
              aria-label="افزایش تعداد"
              className="h-9 w-9 rounded-lg flex items-center justify-center text-zinc-700 hover:bg-zinc-100 disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent transition cursor-pointer"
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

          {/* دکمه مربعی آیکون سبد خرید */}
          <Link
            href="/cart"
            title="مشاهده سبد خرید"
            aria-label="مشاهده سبد خرید"
            className="h-12 w-12 shrink-0 rounded-xl bg-brand hover:bg-brand-hover text-brand-foreground flex items-center justify-center shadow-sm transition"
          >
            <ShoppingBag className="h-5 w-5" />
          </Link>
        </div>

        {isMaxReached && (
          <p className="text-[11px] font-semibold text-amber-600 text-center">
            حداکثر موجودی باقی‌مانده ({stock.toLocaleString("fa-IR")} عدد)
          </p>
        )}
      </div>
    );
  }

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