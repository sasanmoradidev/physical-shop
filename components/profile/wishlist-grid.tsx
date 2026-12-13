"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { TomanIcon } from "@/components/ui/toman-icon";
import {
  getDiscountPercent,
  getFinalPrice,
  hasActiveOffer,
} from "@/lib/product-price";
import { Heart, Trash2, ArrowLeft, Loader2 } from "lucide-react";

export type WishlistProductItem = {
  id: string;
  productId: string;
  title: string;
  slug: string;
  price: number;
  offerPrice: number | null;
  offerStartsAt: string | null;
  offerEndsAt: string | null;
  stock: number;
  image: string;
};

export function WishlistGrid({
  initialItems,
}: {
  initialItems: WishlistProductItem[];
}) {
  const [items, setItems] = useState(initialItems);
  const [removingId, setRemovingId] = useState<string | null>(null);

  async function handleRemove(productId: string) {
    setRemovingId(productId);
    try {
      const res = await fetch("/api/wishlist", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId }),
      });

      if (!res.ok) {
        toast.error("خطا در حذف از علاقه‌مندی‌ها.");
        return;
      }

      setItems((prev) => prev.filter((item) => item.productId !== productId));
      toast.success("محصول از لیست علاقه‌مندی‌ها حذف شد.");
    } catch {
      toast.error("خطایی در ارتباط با سرور رخ داد.");
    } finally {
      setRemovingId(null);
    }
  }

  if (items.length === 0) {
    return (
      <Card className="border-dashed border-zinc-200 p-12 text-center bg-zinc-50/20">
        <CardContent className="flex flex-col items-center justify-center space-y-4">
          <div className="p-4 bg-zinc-50 rounded-full text-zinc-400 border border-zinc-100">
            <Heart className="h-10 w-10" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-zinc-800">
              لیست علاقه‌مندی‌های شما خالی است
            </h3>
            <p className="text-xs text-zinc-400">
              محصولاتی که با آیکون قلب نشانه‌گذاری کنید اینجا نمایش داده می‌شوند.
            </p>
          </div>
          <Button
            asChild
            size="sm"
            className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white shadow-sm"
          >
            <Link href="/products">مشاهده محصولات</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {items.map((item) => {
        const isOutOfStock = item.stock <= 0;
        const priceData = {
          price: item.price,
          offerPrice: item.offerPrice,
          offerStartsAt: item.offerStartsAt,
          offerEndsAt: item.offerEndsAt,
        };
        const hasDiscount = !isOutOfStock && hasActiveOffer(priceData);
        const finalPrice = getFinalPrice(priceData);
        const discountPercent = getDiscountPercent(priceData);

        return (
          <Card
            key={item.id}
            className="border-zinc-100 shadow-sm rounded-2xl overflow-hidden bg-white flex flex-col justify-between hover:shadow-md transition"
          >
            <Link href={`/products/${item.slug}`} className="group block">
              <div className="relative aspect-square bg-zinc-50/70 border-b border-zinc-100 flex items-center justify-center overflow-hidden">
                <Image
                  src={item.image}
                  alt={item.title}
                  fill
                  sizes="(max-width: 640px) 100vw, 250px"
                  className={`object-contain p-5 transition-transform duration-300 ${
                    isOutOfStock
                      ? "opacity-45 grayscale"
                      : "group-hover:scale-105"
                  }`}
                />
                {isOutOfStock && (
                  <span className="absolute right-0 top-3 rounded-l-full bg-zinc-700 px-3 py-1 text-[10px] font-bold text-white">
                    ناموجود
                  </span>
                )}
              </div>

              <div className="p-4 space-y-3">
                <h3 className="text-xs font-bold text-zinc-800 line-clamp-2 min-h-[2.5rem] leading-5 group-hover:text-brand transition">
                  {item.title}
                </h3>

                {isOutOfStock ? (
                  <p className="text-xs font-bold text-zinc-400">ناموجود</p>
                ) : (
                  <div className="flex items-end justify-between">
                    {hasDiscount ? (
                      <span className="rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-bold text-white">
                        ٪{discountPercent}
                      </span>
                    ) : (
                      <span />
                    )}
                    <div className="flex flex-col items-end">
                      {hasDiscount && (
                        <span className="text-[10px] text-zinc-400 line-through">
                          {item.price.toLocaleString("fa-IR")}
                        </span>
                      )}
                      <div className="flex items-center gap-1">
                        <span className="text-sm font-extrabold text-zinc-900">
                          {finalPrice.toLocaleString("fa-IR")}
                        </span>
                        <TomanIcon className="h-4 w-4 text-zinc-700" />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </Link>

            <div className="p-3 pt-0 flex items-center gap-2">
              <Button
                asChild
                variant="outline"
                size="sm"
                className="flex-1 rounded-xl border-zinc-200 text-xs font-semibold h-9"
              >
                <Link
                  href={`/products/${item.slug}`}
                  className="flex items-center justify-center gap-1.5"
                >
                  <span>مشاهده محصول</span>
                  <ArrowLeft className="h-3.5 w-3.5" />
                </Link>
              </Button>

              <Button
                type="button"
                variant="destructive"
                size="icon"
                disabled={removingId === item.productId}
                onClick={() => handleRemove(item.productId)}
                className="h-9 w-9 rounded-xl shrink-0"
                title="حذف از علاقه‌مندی‌ها"
              >
                {removingId === item.productId ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Trash2 className="h-4 w-4" />
                )}
              </Button>
            </div>
          </Card>
        );
      })}
    </div>
  );
}