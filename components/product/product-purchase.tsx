"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { AddToCartButton } from "@/components/cart/add-to-cart-button";
import { TomanIcon } from "@/components/ui/toman-icon";
import {
  ShieldCheck,
  Truck,
  Zap,
  PackageCheck,
  ChevronLeft,
  Share2,
  Heart,
  Headphones,
} from "lucide-react";
import {
  hasActiveOffer,
  getFinalPrice,
  getDiscountPercent,
} from "@/lib/product-price";

type VariantItem = {
  id: string;
  name: string;
  size?: string | null;
  color?: string | null;
  colorCode?: string | null;
  price?: number | null;
  stock: number;
};

type SpecItem = {
  id: string;
  name: string;
  value: string;
};

type ProductPurchaseData = {
  id: string;
  title: string;
  slug: string;
  sku?: string | null;
  price: number;
  offerPrice?: number | null;
  offerStartsAt?: Date | string | null;
  offerEndsAt?: Date | string | null;
  stock: number;
  images?: { url: string }[];
  variants?: VariantItem[];
  specifications?: SpecItem[];
};

type Props = {
  product: ProductPurchaseData;
  categoryName: string;
  categorySlug: string;
  brandName?: string | null;
  supportPhone?: string;
  supportPhoneDisplay?: string;
  initialLiked?: boolean;
};

export function ProductPurchase({
  product,
  categoryName,
  categorySlug,
  brandName,
  supportPhone = "02188888888",
  supportPhoneDisplay = "۰۲۱-۸۸۸۸۸۸۸۸",
  initialLiked = false,
}: Props) {

  const variants = product.variants ?? [];
  const specifications = product.specifications ?? [];

  // پیش‌فرض: اولین تنوعِ موجود انتخاب می‌شود (اگر همه ناموجود بودند، اولین تنوع)
  const [selectedVariant, setSelectedVariant] = useState<VariantItem | null>(
    () => variants.find((v) => v.stock > 0) ?? variants[0] ?? null
  );

  const [liked, setLiked] = useState(initialLiked);
  const [wishlistPending, setWishlistPending] = useState(false);

  async function handleToggleWishlist() {
    if (wishlistPending) return;
    setWishlistPending(true);
    try {
      const res = await fetch("/api/wishlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: product.id }),
      });

      if (res.status === 401) {
        toast.info("برای افزودن به علاقه‌مندی‌ها ابتدا وارد حساب کاربری شوید.", {
          action: {
            label: "ورود به حساب",
            onClick: () => {
              window.location.assign(
                `/login?callbackUrl=${encodeURIComponent(`/products/${product.slug}`)}`
              );
            },
          },
        });
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "خطا در به‌روزرسانی علاقه‌مندی‌ها.");
        return;
      }

      setLiked(Boolean(data.liked));
      toast.success(
        data.liked
          ? "به لیست علاقه‌مندی‌های شما اضافه شد."
          : "از لیست علاقه‌مندی‌ها حذف شد."
      );
    } catch {
      toast.error("خطایی در ارتباط با سرور رخ داد.");
    } finally {
      setWishlistPending(false);
    }
  }

  const hasSizes = variants.some((v) => Boolean(v.size?.trim()));
  const hasColors = variants.some((v) => Boolean(v.color?.trim()));

  const uniqueSizes = hasSizes
    ? Array.from(
      new Set(
        variants
          .map((v) => v.size?.trim())
          .filter((s): s is string => Boolean(s))
      )
    )
    : [];

  const selectedSize = selectedVariant?.size?.trim() || "";
  const selectedColor = selectedVariant?.color?.trim() || "";

  // رنگ‌های مربوط به سایز انتخاب‌شده
  const colorsForSelectedSize =
    hasSizes && hasColors
      ? variants.filter(
        (v) => v.size?.trim() === selectedSize && Boolean(v.color?.trim())
      )
      : [];

  function handleSelectSize(size: string) {
    const matching = variants.filter((v) => v.size?.trim() === size);
    if (matching.length === 0) return;

    // اولویت ۱: حفظ همان رنگ فعلی اگر در سایز جدید موجود است
    const sameColorInStock = matching.find(
      (v) => selectedColor && v.color?.trim() === selectedColor && v.stock > 0
    );
    if (sameColorInStock) {
      setSelectedVariant(sameColorInStock);
      return;
    }

    // اولویت ۲: اولین رنگ موجود در سایز جدید
    const firstInStock = matching.find((v) => v.stock > 0);
    if (firstInStock) {
      setSelectedVariant(firstInStock);
      return;
    }

    // اولویت ۳: اگر همه رنگ‌های این سایز ناموجود بودند، اولین گزینه را انتخاب کن
    setSelectedVariant(matching[0]);
  }

  const basePrice = selectedVariant?.price
    ? Number(selectedVariant.price)
    : Number(product.price);

  const activeStock = selectedVariant ? selectedVariant.stock : product.stock;

  const priceProps = {
    price: basePrice,
    offerPrice: product.offerPrice ? Number(product.offerPrice) : null,
    offerStartsAt: product.offerStartsAt ?? null,
    offerEndsAt: product.offerEndsAt ?? null,
  };

  const hasDiscount = hasActiveOffer(priceProps);
  const finalPrice = getFinalPrice(priceProps);
  const discountPercent = getDiscountPercent(priceProps);

  async function handleShare() {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: product.title, url });
        return;
      } catch {
        // انصراف کاربر
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      toast.success("لینک محصول کپی شد.");
    } catch {
      toast.error("امکان کپی لینک وجود نداشت.");
    }
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 lg:gap-8 items-start">
      {/* ستون وسط */}
      <div className="md:col-span-7 space-y-6">
        <div className="space-y-2 border-b border-zinc-100 pb-5">
          <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-blue-600">
            {brandName && (
              <>
                <span>{brandName}</span>
                <ChevronLeft className="h-3.5 w-3.5 text-zinc-400" />
              </>
            )}
            <Link
              href={`/products?category=${categorySlug}`}
              className="hover:underline"
            >
              {categoryName}
            </Link>
          </div>

          <h1 className="text-lg sm:text-xl font-black text-zinc-900 leading-8 tracking-tight">
            {product.title}
          </h1>

          {product.sku && (
            <p dir="ltr" className="text-xs font-mono text-zinc-400 text-right">
              SKU: {product.sku}
            </p>
          )}
        </div>

        {/* بخش هوشمند تنوع‌ها */}
        {variants.length > 0 && (
          <div className="space-y-5 pb-2">
            {/* حالت ۱: محصول مرکب (سایز + رنگ) */}
            {hasSizes && hasColors && (
              <>
                {/* ردیف ۱: انتخاب سایز */}
                <div className="space-y-2.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-800">
                    <span>سایز:</span>
                    <span className="text-brand">{selectedSize}</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {uniqueSizes.map((size) => {
                      const isSelected = selectedSize === size;
                      const sizeHasStock = variants.some(
                        (v) => v.size?.trim() === size && v.stock > 0
                      );

                      return (
                        <button
                          key={size}
                          type="button"
                          onClick={() => handleSelectSize(size)}
                          className={`min-h-10 min-w-12 px-4 py-2 rounded-xl text-xs font-extrabold transition-all border cursor-pointer ${isSelected
                            ? "border-brand bg-brand-soft/70 text-brand ring-1 ring-brand shadow-2xs"
                            : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400"
                            } ${!sizeHasStock
                              ? "opacity-45 border-dashed line-through"
                              : ""
                            }`}
                        >
                          {size}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* ردیف ۲: رنگ‌های موجود برای سایز انتخاب‌شده */}
                {colorsForSelectedSize.length > 0 && (
                  <div className="space-y-2.5 animate-fade-in">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-800">
                      <span>رنگ:</span>
                      <span className="text-brand">{selectedColor}</span>
                      {selectedVariant && selectedVariant.stock <= 0 && (
                        <span className="text-[10px] font-bold text-red-500 bg-red-50 px-2 py-0.5 rounded-full">
                          ناموجود
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2.5">
                      {colorsForSelectedSize.map((variant) => {
                        const isSelected = selectedVariant?.id === variant.id;
                        const isOutOfStock = variant.stock <= 0;

                        return (
                          <button
                            key={variant.id}
                            type="button"
                            onClick={() => setSelectedVariant(variant)}
                            className={`min-h-10 px-3.5 py-2 rounded-full text-xs font-bold transition-all border inline-flex items-center gap-2 cursor-pointer ${isSelected
                              ? "border-brand bg-brand-soft/60 text-brand ring-1 ring-brand shadow-2xs"
                              : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300"
                              } ${isOutOfStock
                                ? "opacity-45 border-dashed"
                                : ""
                              }`}
                          >
                            <span
                              className="h-4 w-4 rounded-full border border-zinc-300 shrink-0 shadow-inner"
                              style={{
                                backgroundColor: variant.colorCode || "#d4d4d8",
                              }}
                            />
                            <span className={isOutOfStock ? "line-through" : ""}>
                              {variant.color}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </>
            )}

            {/* حالت ۲: فقط سایز (بدون رنگ) */}
            {hasSizes && !hasColors && (
              <div className="space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-800">
                  <span>انتخاب سایز:</span>
                  <span className="text-brand">{selectedSize}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {variants.map((variant) => {
                    const isSelected = selectedVariant?.id === variant.id;
                    const isOutOfStock = variant.stock <= 0;
                    return (
                      <button
                        key={variant.id}
                        type="button"
                        onClick={() => setSelectedVariant(variant)}
                        className={`min-h-10 min-w-12 px-4 py-2 rounded-xl text-xs font-extrabold transition-all border cursor-pointer ${isSelected
                          ? "border-brand bg-brand-soft/70 text-brand ring-1 ring-brand shadow-2xs"
                          : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400"
                          } ${isOutOfStock ? "opacity-45 border-dashed line-through" : ""}`}
                      >
                        {variant.size || variant.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* حالت ۳: فقط رنگ (بدون سایز) */}
            {!hasSizes && hasColors && (
              <div className="space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-800">
                  <span>انتخاب رنگ:</span>
                  <span className="text-brand">{selectedColor}</span>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {variants.map((variant) => {
                    const isSelected = selectedVariant?.id === variant.id;
                    const isOutOfStock = variant.stock <= 0;
                    return (
                      <button
                        key={variant.id}
                        type="button"
                        onClick={() => setSelectedVariant(variant)}
                        className={`min-h-10 px-3.5 py-2 rounded-full text-xs font-bold transition-all border inline-flex items-center gap-2 cursor-pointer ${isSelected
                          ? "border-brand bg-brand-soft/60 text-brand ring-1 ring-brand shadow-2xs"
                          : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300"
                          } ${isOutOfStock ? "opacity-45 border-dashed" : ""}`}
                      >
                        <span
                          className="h-4 w-4 rounded-full border border-zinc-300 shrink-0 shadow-inner"
                          style={{
                            backgroundColor: variant.colorCode || "#d4d4d8",
                          }}
                        />
                        <span className={isOutOfStock ? "line-through" : ""}>
                          {variant.color || variant.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* حالت ۴: تنوع‌های ساده قدیمی (فقط name) */}
            {!hasSizes && !hasColors && (
              <div className="space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-800">
                  <span>انتخاب تنوع:</span>
                  <span className="text-brand">{selectedVariant?.name}</span>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {variants.map((variant) => {
                    const isSelected = selectedVariant?.id === variant.id;
                    const isOutOfStock = variant.stock <= 0;
                    return (
                      <button
                        key={variant.id}
                        type="button"
                        onClick={() => setSelectedVariant(variant)}
                        className={`min-h-10 px-4 py-2 rounded-full text-xs font-bold transition-all border inline-flex items-center gap-2 cursor-pointer ${isSelected
                          ? "border-brand bg-brand-soft/60 text-brand ring-1 ring-brand shadow-2xs"
                          : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300"
                          } ${isOutOfStock ? "opacity-45 border-dashed line-through" : ""}`}
                      >
                        <span>{variant.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* کارت‌های ویژگی‌های محصول */}
        {specifications.length > 0 && (
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-zinc-800">
                ویژگی‌های محصول
              </h2>
              <a
                href="#product-specs"
                className="text-xs font-bold text-blue-600 hover:text-blue-700 inline-flex items-center gap-0.5"
              >
                <span>مشاهده همه ویژگی‌ها</span>
                <ChevronLeft className="h-3.5 w-3.5" />
              </a>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {specifications.slice(0, 6).map((spec) => (
                <div
                  key={spec.id}
                  className="rounded-2xl bg-zinc-50/90 border border-zinc-100 px-3.5 py-3 flex flex-col justify-between gap-1"
                >
                  <div className="flex items-center justify-between text-[11px] text-zinc-400 font-medium">
                    <span className="truncate">{spec.name}</span>
                    <ChevronLeft className="h-3 w-3 shrink-0 text-zinc-300" />
                  </div>
                  <span className="text-xs font-extrabold text-zinc-800 line-clamp-1">
                    {spec.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ستون چپ (باکس خرید) */}
      <div className="md:col-span-5 space-y-3 lg:sticky lg:top-28">
        <div className="rounded-3xl border border-zinc-200/80 bg-white p-5 shadow-xs space-y-5">
          {/* مشاوره انتخاب سایز و استایل */}
          <a
            href={`tel:${supportPhone}`}
            className="group flex items-center justify-between pb-4 border-b border-zinc-100"
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-brand-soft text-brand shrink-0">
                <Headphones className="h-4.5 w-4.5" />
              </div>
              <div className="space-y-1">
                <span className="text-xs font-extrabold text-zinc-900 group-hover:text-brand transition block">
                  مشاوره انتخاب سایز و استایل
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-100">
                  <span>تماس مستقیم:</span>
                  <span dir="ltr" className="font-mono">
                    {supportPhoneDisplay}
                  </span>
                </span>
              </div>
            </div>
            <ChevronLeft className="h-4 w-4 text-zinc-400 group-hover:text-brand group-hover:-translate-x-0.5 transition" />
          </a>

          {/* گارانتی سلامت فیزیکی */}
          <div className="flex items-center gap-3 pb-4 border-b border-zinc-100 text-xs font-bold text-zinc-700">
            <div className="p-2 rounded-xl bg-zinc-50 text-zinc-600 border border-zinc-100">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <span>گارانتی اصالت و سلامت فیزیکی کالا</span>
          </div>

          {/* روش‌های ارسال و وضعیت انبار */}
          <div className="space-y-3 pb-4 border-b border-zinc-100">
            <div className="flex items-center justify-between text-xs font-bold text-zinc-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-zinc-50 text-zinc-600 border border-zinc-100">
                  <Truck className="h-4 w-4" />
                </div>
                <span>روش‌های ارسال این کالا</span>
              </div>
              <ChevronLeft className="h-4 w-4 text-zinc-400" />
            </div>

            <div className="pr-2 space-y-2.5 text-xs">
              <div className="flex items-start gap-2.5">
                <Zap className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-zinc-800 block">
                    ارسال سریع
                  </span>
                  <span className="text-[11px] text-zinc-400">
                    بسته‌بندی و تحویل در سریع‌ترین زمان
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <PackageCheck className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-zinc-800 block">
                    وضعیت موجودی
                  </span>
                  <span className="text-[11px] text-zinc-400">
                    {activeStock > 0
                      ? `موجود در انبار (${activeStock.toLocaleString("fa-IR")} عدد آماده ارسال)`
                      : "در حال حاضر ناموجود"}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* بخش قیمت و تخفیف */}
          <div className="space-y-1.5 pt-1">
            {hasDiscount && (
              <div className="flex items-center justify-end gap-2">
                <span className="text-xs text-zinc-400 line-through font-medium">
                  {basePrice.toLocaleString("fa-IR")}
                </span>
                <span className="bg-brand text-brand-foreground px-2 py-0.5 rounded-full text-[11px] font-extrabold">
                  ٪{discountPercent.toLocaleString("fa-IR")}
                </span>
              </div>
            )}

            <div className="flex items-center justify-end gap-1.5">
              <span className="text-2xl font-black text-zinc-950 tracking-tight">
                {finalPrice.toLocaleString("fa-IR")}
              </span>
              <TomanIcon className="h-5 w-5 text-zinc-800" />
            </div>
          </div>

          {/* دکمه افزودن به سبد / کم و زیاد کردن تعداد */}
          <AddToCartButton
            id={product.id}
            title={
              selectedVariant
                ? `${product.title} (${selectedVariant.name})`
                : product.title
            }
            price={finalPrice}
            stock={activeStock}
            variantId={selectedVariant?.id}
            image={product.images?.[0]?.url}
            slug={product.slug}
          />
        </div>

        {/* دکمه‌های مورد علاقه و اشتراک‌گذاری */}
        <div className="grid grid-cols-2 divide-x divide-x-reverse divide-zinc-200 pt-1 text-xs font-bold text-zinc-500">
          <button
            type="button"
            disabled={wishlistPending}
            onClick={handleToggleWishlist}
            className="flex items-center justify-center gap-2 py-2 hover:text-zinc-900 transition cursor-pointer disabled:opacity-50"
          >
            <Heart
              className={`h-4 w-4 transition ${liked ? "fill-red-500 text-red-500" : "text-zinc-500"
                }`}
            />
            <span>{liked ? "در علاقه‌مندی‌ها" : "مورد علاقه"}</span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="flex items-center justify-center gap-2 py-2 hover:text-zinc-900 transition cursor-pointer"
          >
            <Share2 className="h-4 w-4 text-zinc-500" />
            <span>اشتراک‌گذاری</span>
          </button>
        </div>
      </div>
    </div>
  );
}