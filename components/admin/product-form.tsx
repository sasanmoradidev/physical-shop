"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { createProduct, updateProduct } from "@/app/admin/products/actions";
import { ImageManager } from "@/components/admin/image-manager";
import { createBrandInline } from "@/app/admin/brands/actions";
import {
  Plus,
  X,
  Check,
  Loader2,
  Trash2,
  ArrowUp,
  ArrowDown,
  Sparkles,
  Wand2,
} from "lucide-react";
import { toast } from "sonner";

type Category = {
  id: string;
  name: string;
  slug: string;
};

type Brand = { id: string; name: string; slug: string };

type ProductWithImages = {
  id: string;
  title: string;
  slug: string;
  sku?: string | null;
  description: string;
  price: number;
  offerPrice: number | null;
  offerStartsAt: Date | null;
  offerEndsAt: Date | null;
  stock: number;
  categoryId: string;
  brandId?: string | null;
  isActive: boolean;
  featured?: boolean;
  images: { id: string; url: string }[];
  variants?: {
    id?: string;
    name: string;
    size?: string;
    color?: string;
    colorCode?: string;
    sku?: string;
    price?: number | null;
    stock: number;
  }[];
  specifications?: {
    id?: string;
    name: string;
    value: string;
  }[];
};

type Props = {
  categories: Category[];
  brands: Brand[];
  product?: ProductWithImages;
};

type VariantItem = {
  id?: string;
  name: string;
  size: string;
  color: string;
  colorCode: string;
  sku?: string;
  price?: number | string | null;
  stock: number;
};

type SpecItem = {
  id?: string;
  name: string;
  value: string;
};

type ImageItem = {
  id: string;
  url: string;
  file?: File;
};

const CLOTHING_SPEC_PRESETS = [
  "جنس",
  "قواره (فیت)",
  "مناسب فصل",
  "نحوه شستشو",
  "طرح",
  "کشور تولیدکننده",
];

const PERSIAN_COLOR_HEX: Record<string, string> = {
  مشکی: "#111111",
  سیاه: "#111111",
  سفید: "#ffffff",
  سرمه‌ای: "#1e3a5f",
  سرمه: "#1e3a5f",
  آبی: "#2563eb",
  "آبی روشن": "#60a5fa",
  "آبی تیره": "#1d4ed8",
  فیروزه‌ای: "#06b6d4",
  قرمز: "#dc2626",
  زرشکی: "#881337",
  عنابی: "#7f1d1d",
  سبز: "#16a34a",
  یشمی: "#065f46",
  زیتونی: "#4d7c0f",
  طوسی: "#9ca3af",
  خاکستری: "#6b7280",
  ذغالی: "#374151",
  دودی: "#4b5563",
  نوک‌مدادی: "#27272a",
  کرم: "#f5f0e1",
  بژ: "#d6c5a3",
  نخودی: "#e7d8b9",
  استخوانی: "#f8f5ee",
  قهوه‌ای: "#78350f",
  عسلی: "#b45309",
  شتری: "#c19a6b",
  زرد: "#eab308",
  خردلی: "#ca8a04",
  نارنجی: "#ea580c",
  بنفش: "#7c3aed",
  یاسی: "#c4b5fd",
  صورتی: "#ec4899",
};

const PERSIAN_COLOR_SKU_CODE: Record<string, string> = {
  مشکی: "BLK",
  سیاه: "BLK",
  سفید: "WHT",
  سرمه‌ای: "NVY",
  سرمه: "NVY",
  آبی: "BLU",
  فیروزه‌ای: "TRQ",
  قرمز: "RED",
  زرشکی: "BRG",
  عنابی: "MRN",
  سبز: "GRN",
  یشمی: "JAD",
  زیتونی: "OLV",
  طوسی: "GRY",
  خاکستری: "GRY",
  ذغالی: "CHR",
  دودی: "SMK",
  نوک‌مدادی: "GRF",
  کرم: "CRM",
  بژ: "BGE",
  نخودی: "CHK",
  استخوانی: "IVR",
  قهوه‌ای: "BRN",
  عسلی: "HNY",
  شتری: "CML",
  زرد: "YLW",
  خردلی: "MST",
  نارنجی: "ORG",
  بنفش: "PRP",
  یاسی: "LLC",
  صورتی: "PNK",
};

function toEnglishDigits(str: string): string {
  return str
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
}

function generateSlug(input: string): string {
  return toEnglishDigits(input)
    .trim()
    .toLowerCase()
    .replace(/[\u200c\s_]+/g, "-")
    .replace(/[^a-z0-9\u0600-\u06FF-]+/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function guessColorHex(colorName: string): string {
  const clean = colorName.trim();
  if (PERSIAN_COLOR_HEX[clean]) return PERSIAN_COLOR_HEX[clean];
  for (const [key, hex] of Object.entries(PERSIAN_COLOR_HEX)) {
    if (clean.includes(key)) return hex;
  }
  return "#52525b";
}

function getColorSkuPart(colorName: string, fallbackIndex: number): string {
  const clean = colorName.trim();
  if (!clean) return "";
  if (PERSIAN_COLOR_SKU_CODE[clean]) return PERSIAN_COLOR_SKU_CODE[clean];
  for (const [key, code] of Object.entries(PERSIAN_COLOR_SKU_CODE)) {
    if (clean.includes(key)) return code;
  }
  const ascii = toEnglishDigits(clean)
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "")
    .slice(0, 4);
  return ascii || `C${fallbackIndex + 1}`;
}

function makeUniqueVariantSku(
  baseSku: string,
  size: string,
  color: string,
  index: number,
  usedSkus: Set<string>
): string {
  const prefix = toEnglishDigits(baseSku)
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]+/g, "");
  if (!prefix) return "";

  const sizePart = toEnglishDigits(size)
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "");
  const colorPart = getColorSkuPart(color, index);

  const parts = [prefix, sizePart, colorPart].filter(Boolean);
  let candidate = parts.length > 1 ? parts.join("-") : `${prefix}-V${index + 1}`;
  let suffix = 2;
  while (usedSkus.has(candidate)) {
    candidate = `${parts.join("-")}-${suffix}`;
    suffix++;
  }
  usedSkus.add(candidate);
  return candidate;
}

function formatDateForInput(date: Date | string | null | undefined) {
  if (!date) return "";
  const d = new Date(date);
  if (isNaN(d.getTime())) return "";
  const tzOffset = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - tzOffset).toISOString().slice(0, 16);
}

export default function ProductForm({ categories, brands, product }: Props) {
  const [isPending, startTransition] = useTransition();
  const isEditMode = !!product;

  // فیلدهای کنترل‌شده برای اسلاگ خودکار، SKU خودکار و محاسبات لحظه‌ای
  const [title, setTitle] = useState(product?.title || "");
  const [slug, setSlug] = useState(product?.slug || "");
  const [isSlugManual, setIsSlugManual] = useState(isEditMode);
  const [productSku, setProductSku] = useState(product?.sku || "");

  const [priceInput, setPriceInput] = useState(
    product ? String(Number(product.price)) : ""
  );
  const [offerPriceInput, setOfferPriceInput] = useState(
    product?.offerPrice ? String(Number(product.offerPrice)) : ""
  );
  const [stockInput, setStockInput] = useState(
    product ? String(product.stock) : ""
  );
  const [offerStartsAt, setOfferStartsAt] = useState(
    formatDateForInput(product?.offerStartsAt)
  );
  const [offerEndsAt, setOfferEndsAt] = useState(
    formatDateForInput(product?.offerEndsAt)
  );

  const [brandsList, setBrandsList] = useState(brands);
  const [selectedBrand, setSelectedBrand] = useState(product?.brandId || "");
  const [isAddingBrand, setIsAddingBrand] = useState(false);
  const [newBrandName, setNewBrandName] = useState("");
  const [isBrandPending, setIsBrandPending] = useState(false);

  const [variants, setVariants] = useState<VariantItem[]>(
    (product?.variants || []).map((v) => ({
      id: v.id,
      name: v.name || "",
      size: v.size || "",
      color: v.color || "",
      colorCode: v.colorCode || (v.color ? guessColorHex(v.color) : "#111111"),
      sku: v.sku || "",
      price: v.price ?? "",
      stock: v.stock,
    }))
  );

  const [genSizes, setGenSizes] = useState("");
  const [genColors, setGenColors] = useState("");
  const [genStock, setGenStock] = useState("1");

  const [specifications, setSpecifications] = useState<SpecItem[]>(
    product?.specifications || []
  );

  const [images, setImages] = useState<ImageItem[]>(
    product
      ? product.images.map((img) => ({ id: img.id, url: img.url }))
      : []
  );

  // محاسبات لحظه‌ای موجودی، قیمت مؤثر و درصد تخفیف
  const totalVariantStock = variants.reduce(
    (sum, v) => sum + (Number(v.stock) || 0),
    0
  );

  const needsBasePrice =
    variants.length === 0 ||
    variants.some((v) => !v.price || Number(v.price) <= 0);

  const effectiveBasePrice = (() => {
    if (variants.length > 0 && !needsBasePrice) {
      const prices = variants
        .map((v) => Number(v.price))
        .filter((p) => !Number.isNaN(p) && p > 0);
      return prices.length > 0 ? Math.min(...prices) : 0;
    }
    const p = Number(priceInput);
    return !Number.isNaN(p) && p > 0 ? p : 0;
  })();

  const offerPriceNum = offerPriceInput.trim() !== "" ? Number(offerPriceInput) : null;
  const isOfferInvalid =
    offerPriceNum !== null &&
    (Number.isNaN(offerPriceNum) ||
      offerPriceNum <= 0 ||
      (effectiveBasePrice > 0 && offerPriceNum >= effectiveBasePrice));

  const liveDiscountPercent =
    offerPriceNum !== null &&
    !isOfferInvalid &&
    effectiveBasePrice > 0 &&
    offerPriceNum < effectiveBasePrice
      ? Math.round(((effectiveBasePrice - offerPriceNum) / effectiveBasePrice) * 100)
      : 0;

  const isOfferDateInvalid = Boolean(
    offerStartsAt &&
      offerEndsAt &&
      new Date(offerEndsAt) <= new Date(offerStartsAt)
  );

  function handleTitleChange(newTitle: string) {
    setTitle(newTitle);
    if (!isSlugManual) {
      setSlug(generateSlug(newTitle));
    }
  }

  function handleAutoGenerateSlug() {
    if (!title.trim()) {
      toast.warning("ابتدا عنوان محصول را وارد کنید.");
      return;
    }
    setSlug(generateSlug(title));
    setIsSlugManual(false);
  }

  function handleAutoGenerateVariantSkus() {
    if (!productSku.trim()) {
      toast.warning("ابتدا کد اختصاصی (SKU) اصلی محصول را وارد کنید.");
      return;
    }
    if (variants.length === 0) {
      toast.info("هنوز تنوعی برای تولید SKU وجود ندارد.");
      return;
    }

    const used = new Set(
      variants.map((v) => (v.sku || "").trim().toUpperCase()).filter(Boolean)
    );
    let filledCount = 0;

    const updated = variants.map((v, idx) => {
      if (v.sku && v.sku.trim() !== "") return v;
      const autoSku = makeUniqueVariantSku(
        productSku,
        v.size,
        v.color,
        idx,
        used
      );
      if (autoSku) filledCount++;
      return { ...v, sku: autoSku };
    });

    setVariants(updated);
    if (filledCount > 0) {
      toast.success(`کد SKU برای ${filledCount.toLocaleString("fa-IR")} تنوع ساخته شد.`);
    } else {
      toast.info("همه تنوع‌ها از قبل کد SKU دارند.");
    }
  }

  function handleGenerateCombinations() {
    const sizes = genSizes
      .split(/[،,]/)
      .map((s) => s.trim())
      .filter(Boolean);
    const colors = genColors
      .split(/[،,]/)
      .map((c) => c.trim())
      .filter(Boolean);

    if (sizes.length === 0 && colors.length === 0) {
      toast.warning("لطفاً حداقل یک سایز یا یک رنگ وارد کنید.");
      return;
    }

    const defaultStockNum = Math.max(0, Number(genStock) || 0);
    const existingKeys = new Set(
      variants.map((v) => `${v.size.trim()}__${v.color.trim()}`)
    );
    const usedSkus = new Set(
      variants.map((v) => (v.sku || "").trim().toUpperCase()).filter(Boolean)
    );

    const created: VariantItem[] = [];
    const startIdx = variants.length;

    if (sizes.length > 0 && colors.length > 0) {
      for (const size of sizes) {
        for (const color of colors) {
          const key = `${size}__${color}`;
          if (existingKeys.has(key)) continue;
          existingKeys.add(key);
          created.push({
            id: crypto.randomUUID(),
            name: `سایز ${size} - ${color}`,
            size,
            color,
            colorCode: guessColorHex(color),
            sku: makeUniqueVariantSku(
              productSku,
              size,
              color,
              startIdx + created.length,
              usedSkus
            ),
            price: "",
            stock: defaultStockNum,
          });
        }
      }
    } else if (sizes.length > 0) {
      for (const size of sizes) {
        const key = `${size}__`;
        if (existingKeys.has(key)) continue;
        existingKeys.add(key);
        created.push({
          id: crypto.randomUUID(),
          name: `سایز ${size}`,
          size,
          color: "",
          colorCode: "#111111",
          sku: makeUniqueVariantSku(
            productSku,
            size,
            "",
            startIdx + created.length,
            usedSkus
          ),
          price: "",
          stock: defaultStockNum,
        });
      }
    } else {
      for (const color of colors) {
        const key = `__${color}`;
        if (existingKeys.has(key)) continue;
        existingKeys.add(key);
        created.push({
          id: crypto.randomUUID(),
          name: color,
          size: "",
          color,
          colorCode: guessColorHex(color),
          sku: makeUniqueVariantSku(
            productSku,
            "",
            color,
            startIdx + created.length,
            usedSkus
          ),
          price: "",
          stock: defaultStockNum,
        });
      }
    }

    if (created.length === 0) {
      toast.info("همه این ترکیب‌ها از قبل در لیست وجود دارند.");
      return;
    }

    setVariants((prev) => [...prev, ...created]);
    setGenSizes("");
    setGenColors("");
    toast.success(`${created.length.toLocaleString("fa-IR")} ترکیب جدید اضافه شد.`);
  }

  function addVariantAfter(index: number) {
    const prevRow = variants[index];
    const next = [...variants];
    next.splice(index + 1, 0, {
      id: crypto.randomUUID(),
      name: "",
      size: prevRow?.size || "",
      color: "",
      colorCode: "#111111",
      sku: "",
      price: "",
      stock: 0,
    });
    setVariants(next);
  }

  function addPresetSpec(presetName: string) {
    const alreadyExists = specifications.some(
      (s) => s.name.trim() === presetName
    );
    if (alreadyExists) return;
    setSpecifications([
      ...specifications,
      { id: crypto.randomUUID(), name: presetName, value: "" },
    ]);
  }

  function addSpecAfter(index: number) {
    const next = [...specifications];
    next.splice(index + 1, 0, {
      id: crypto.randomUUID(),
      name: "",
      value: "",
    });
    setSpecifications(next);
  }

  function moveSpec(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= specifications.length) return;
    const next = [...specifications];
    [next[index], next[target]] = [next[target], next[index]];
    setSpecifications(next);
  }

  async function handleInlineBrandCreate() {
    if (!newBrandName.trim()) return;
    setIsBrandPending(true);
    try {
      const newBrand = await createBrandInline(newBrandName);
      setBrandsList((prev) =>
        prev.some((b) => b.id === newBrand.id) ? prev : [...prev, newBrand]
      );
      setSelectedBrand(newBrand.id);
      setIsAddingBrand(false);
      setNewBrandName("");
      toast.success("برند اضافه شد.");
    } catch {
      toast.error("خطا در ایجاد برند. ممکن است نام تکراری باشد.");
    } finally {
      setIsBrandPending(false);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isOfferInvalid) {
      toast.error("قیمت تخفیف باید کمتر از قیمت اصلی محصول و بزرگ‌تر از صفر باشد.");
      return;
    }

    if (isOfferDateInvalid) {
      toast.error("تاریخ پایان تخفیف باید بعد از تاریخ شروع تخفیف باشد.");
      return;
    }

    for (const v of variants) {
      if (!v.size.trim() && !v.color.trim() && !v.name.trim()) {
        toast.warning("برای هر تنوع باید حداقل سایز، رنگ یا عنوان وارد کنید.");
        return;
      }
    }

    const formElement = event.currentTarget;
    const formData = new FormData(formElement);

    formData.delete("images");

    const imageOrder = images.map((img) => img.id);
    formData.append("imageOrder", JSON.stringify(imageOrder));
    formData.append("variants", JSON.stringify(variants));
    formData.append(
      "specifications",
      JSON.stringify(specifications.map(({ name, value }) => ({ name, value })))
    );

    images.forEach((img) => {
      if (img.file) {
        formData.append(`file_${img.id}`, img.file);
      }
    });

    startTransition(async () => {
      try {
        const result =
          isEditMode && product
            ? await updateProduct(product.id, formData)
            : await createProduct(formData);

        if (result && !result.success) {
          toast.error(result.message || "خطایی در ثبت محصول رخ داد.");
        }
      } catch (error: unknown) {
        const err = error as { digest?: string; message?: string };
        if (
          err?.digest?.includes("NEXT_REDIRECT") ||
          err?.message?.includes("NEXT_REDIRECT")
        ) {
          throw error;
        }
        console.error(error);
        toast.error("خطایی رخ داد. لطفاً دوباره تلاش کنید.");
      }
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-2xl shadow border p-6 sm:p-8 space-y-8 animate-fade-in"
    >
      <section>
        <h2 className="text-lg font-semibold mb-4 text-gray-800">اطلاعات محصول</h2>
        <div className="grid md:grid-cols-3 gap-5">
          <div>
            <label className="block text-xs text-gray-500 mb-1">عنوان محصول</label>
            <input
              name="title"
              required
              value={title}
              onChange={(e) => handleTitleChange(e.target.value)}
              placeholder="عنوان محصول"
              className="w-full border rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs text-gray-500">اسلاگ (Slug)</label>
              <button
                type="button"
                onClick={handleAutoGenerateSlug}
                className="text-[10px] font-bold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1 cursor-pointer"
              >
                <Wand2 className="h-3 w-3" />
                <span>ساخت خودکار</span>
              </button>
            </div>
            <input
              name="slug"
              required
              dir="ltr"
              value={slug}
              onChange={(e) => {
                setSlug(e.target.value);
                setIsSlugManual(true);
              }}
              placeholder="cotton-tshirt"
              className="w-full border rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">کد اختصاصی (SKU)</label>
            <input
              name="sku"
              dir="ltr"
              value={productSku}
              onChange={(e) => setProductSku(e.target.value)}
              placeholder="مثال: TS-1001"
              className="w-full border rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm"
            />
          </div>
        </div>
        <div className="mt-4">
          <label className="block text-xs text-gray-500 mb-1">توضیحات</label>
          <textarea
            name="description"
            required
            defaultValue={product?.description}
            placeholder="توضیحات محصول"
            rows={5}
            className="w-full border rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-4 text-gray-800">قیمت و موجودی</h2>
        <div className="grid md:grid-cols-3 gap-5">
          <div>
            <label className="block text-xs text-gray-500 mb-1">
              قیمت پایه (تومان)
              {variants.length > 0 && !needsBasePrice && (
                <span className="text-[9px] text-blue-500 mr-2">
                  (از کمترین قیمت تنوع‌ها:{" "}
                  {effectiveBasePrice.toLocaleString("fa-IR")} تومان)
                </span>
              )}
            </label>
            <input
              type="number"
              name="price"
              min={1}
              required={needsBasePrice}
              value={priceInput}
              onChange={(e) => setPriceInput(e.target.value)}
              placeholder="قیمت پایه محصول"
              className="w-full border rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs text-gray-500">قیمت تخفیف</label>
              {liveDiscountPercent > 0 && (
                <span className="text-[10px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full">
                  {liveDiscountPercent.toLocaleString("fa-IR")}٪ تخفیف
                </span>
              )}
              {isOfferInvalid && (
                <span className="text-[10px] font-bold text-red-600">
                  باید کمتر از قیمت اصلی باشد
                </span>
              )}
            </div>
            <input
              type="number"
              name="offerPrice"
              min={1}
              value={offerPriceInput}
              onChange={(e) => setOfferPriceInput(e.target.value)}
              placeholder="قیمت تخفیف خورده"
              className={`w-full border rounded-xl p-3 focus:outline-none focus:ring-2 transition ${
                isOfferInvalid
                  ? "border-red-400 focus:ring-red-500/30 bg-red-50/20"
                  : "focus:ring-blue-500"
              }`}
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs text-gray-500">موجودی انبار</label>
              {variants.length > 0 && (
                <span className="text-[10px] font-extrabold bg-blue-50 text-blue-700 border border-blue-100 px-2 py-0.5 rounded-full">
                  مجموع تنوع‌ها: {totalVariantStock.toLocaleString("fa-IR")} عدد
                </span>
              )}
            </div>
            <input
              type="number"
              name="stock"
              min={0}
              required={variants.length === 0}
              disabled={variants.length > 0}
              value={variants.length > 0 ? String(totalVariantStock) : stockInput}
              onChange={(e) => setStockInput(e.target.value)}
              placeholder="تعداد موجودی"
              className="w-full border rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-zinc-100 disabled:text-zinc-500 disabled:font-bold disabled:cursor-not-allowed transition"
            />
          </div>
        </div>
      </section>

      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-800">زمان تخفیف</h2>
          {isOfferDateInvalid && (
            <span className="text-xs font-bold text-red-600 bg-red-50 border border-red-200 px-3 py-1 rounded-xl">
              تاریخ پایان تخفیف باید بعد از تاریخ شروع باشد!
            </span>
          )}
        </div>
        <div className="grid md:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs text-gray-500 mb-1">شروع تخفیف</label>
            <input
              type="datetime-local"
              name="offerStartsAt"
              value={offerStartsAt}
              onChange={(e) => setOfferStartsAt(e.target.value)}
              className={`w-full border rounded-xl p-3 focus:outline-none focus:ring-2 ${
                isOfferDateInvalid ? "border-red-400 focus:ring-red-500/30" : "focus:ring-blue-500"
              }`}
            />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">پایان تخفیف</label>
            <input
              type="datetime-local"
              name="offerEndsAt"
              value={offerEndsAt}
              onChange={(e) => setOfferEndsAt(e.target.value)}
              className={`w-full border rounded-xl p-3 focus:outline-none focus:ring-2 ${
                isOfferDateInvalid ? "border-red-400 focus:ring-red-500/30" : "focus:ring-blue-500"
              }`}
            />
          </div>
        </div>
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-4 text-gray-800">دسته‌بندی و برند</h2>
        <div className="grid md:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs text-gray-500 mb-1">دسته‌بندی</label>
            <select
              name="categoryId"
              required
              defaultValue={product?.categoryId || ""}
              className="w-full border rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            >
              <option value="">انتخاب دسته‌بندی</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">برند (اختیاری)</label>
            {!isAddingBrand ? (
              <div className="flex gap-2">
                <select
                  name="brandId"
                  value={selectedBrand}
                  onChange={(e) => setSelectedBrand(e.target.value)}
                  className="flex-1 border rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                >
                  <option value="">بدون برند</option>
                  {brandsList.map((b) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setIsAddingBrand(true)}
                  className="flex-shrink-0 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 px-3 rounded-xl flex items-center justify-center transition border border-zinc-200"
                  title="افزودن برند جدید"
                >
                  <Plus className="h-5 w-5" />
                </button>
              </div>
            ) : (
              <div className="flex gap-2 items-center">
                <input
                  type="text"
                  value={newBrandName}
                  onChange={(e) => setNewBrandName(e.target.value)}
                  placeholder="نام برند جدید..."
                  className="flex-1 border rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  autoFocus
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleInlineBrandCreate();
                    }
                  }}
                />
                <button
                  type="button"
                  onClick={handleInlineBrandCreate}
                  disabled={isBrandPending}
                  className="bg-emerald-500 hover:bg-emerald-600 text-white px-3 py-3 rounded-xl flex items-center justify-center transition disabled:opacity-50"
                >
                  {isBrandPending ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <Check className="h-5 w-5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsAddingBrand(false);
                    setNewBrandName("");
                  }}
                  className="bg-red-50 hover:bg-red-100 text-red-500 px-3 py-3 rounded-xl flex items-center justify-center transition border border-red-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* بخش تنوع‌های مرکب محصول (سایز × رنگ) */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-gray-800">
              تنوع‌های محصول (سایز و رنگ)
            </h2>
            <p className="text-[11px] text-zinc-400">
              در صفحه محصول ابتدا سایز انتخاب می‌شود و سپس رنگ‌های همان سایز نمایش داده می‌شوند.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {variants.length > 0 && (
              <button
                type="button"
                onClick={handleAutoGenerateVariantSkus}
                className="bg-zinc-100 text-zinc-700 hover:bg-zinc-200 px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
              >
                <Wand2 className="h-3.5 w-3.5" />
                <span>تولید SKU خودکار</span>
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                setVariants([
                  ...variants,
                  {
                    id: crypto.randomUUID(),
                    name: "",
                    size: "",
                    color: "",
                    colorCode: "#111111",
                    sku: "",
                    price: "",
                    stock: 0,
                  },
                ])
              }
              className="bg-blue-50 text-blue-600 hover:bg-blue-100 px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>افزودن ردیف دستی</span>
            </button>
          </div>
        </div>

        {/* ابزار ساخت خودکار ترکیب‌ها */}
        <div className="rounded-2xl border border-blue-100 bg-blue-50/40 p-4 space-y-3">
          <div className="flex items-center gap-1.5 text-xs font-bold text-blue-700">
            <Sparkles className="h-4 w-4" />
            <span>ساخت خودکار ترکیب سایز و رنگ (همراه با SKU خودکار در صورت ثبت SKU اصلی)</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            <div className="md:col-span-4">
              <label className="block text-[10px] font-bold text-zinc-600 mb-1">
                سایزها (با کاما جدا کنید)
              </label>
              <input
                type="text"
                value={genSizes}
                onChange={(e) => setGenSizes(e.target.value)}
                placeholder="مثال: M, L, XL, XXL"
                className="w-full border border-blue-200 rounded-xl p-2.5 text-xs bg-white focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>

            <div className="md:col-span-4">
              <label className="block text-[10px] font-bold text-zinc-600 mb-1">
                رنگ‌ها (با کاما جدا کنید)
              </label>
              <input
                type="text"
                value={genColors}
                onChange={(e) => setGenColors(e.target.value)}
                placeholder="مثال: مشکی، سفید، سرمه‌ای"
                className="w-full border border-blue-200 rounded-xl p-2.5 text-xs bg-white focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-[10px] font-bold text-zinc-600 mb-1">
                موجودی پیش‌فرض
              </label>
              <input
                type="number"
                min={0}
                value={genStock}
                onChange={(e) => setGenStock(e.target.value)}
                className="w-full border border-blue-200 rounded-xl p-2.5 text-xs bg-white focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <button
                type="button"
                onClick={handleGenerateCombinations}
                className="w-full h-[38px] bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition shadow-xs cursor-pointer"
              >
                ساخت ترکیب‌ها
              </button>
            </div>
          </div>
        </div>

        {variants.length === 0 ? (
          <div className="border border-dashed border-zinc-200 rounded-2xl p-6 text-center text-xs text-zinc-400 bg-zinc-50/50">
            این محصول در حال حاضر ساده است. از کادر بالا ترکیب سایز و رنگ بسازید یا دستی اضافه کنید.
          </div>
        ) : (
          <div className="space-y-3">
            {variants.map((variant, index) => {
              const isLegacyNamed =
                !variant.size.trim() &&
                !variant.color.trim() &&
                Boolean(variant.name.trim());

              return (
                <div
                  key={variant.id || index}
                  className="flex flex-col lg:flex-row gap-3 items-end bg-zinc-50 border border-zinc-200 p-4 rounded-2xl animate-fade-in"
                >
                  {isLegacyNamed ? (
                    <div className="flex-1 w-full">
                      <label className="block text-[10px] font-bold text-zinc-500 mb-1">
                        عنوان تنوع (تک‌بعدی)
                      </label>
                      <input
                        value={variant.name}
                        onChange={(e) => {
                          const next = [...variants];
                          next[index] = { ...next[index], name: e.target.value };
                          setVariants(next);
                        }}
                        className="w-full border rounded-xl p-2.5 text-xs bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                      />
                    </div>
                  ) : (
                    <>
                      <div className="w-full lg:w-28">
                        <label className="block text-[10px] font-bold text-zinc-500 mb-1">
                          سایز
                        </label>
                        <input
                          value={variant.size}
                          placeholder="مثال: L"
                          onChange={(e) => {
                            const next = [...variants];
                            next[index] = { ...next[index], size: e.target.value };
                            setVariants(next);
                          }}
                          className="w-full border rounded-xl p-2.5 text-xs bg-white focus:ring-2 focus:ring-blue-500 outline-none font-bold"
                        />
                      </div>

                      <div className="flex-1 w-full flex gap-2 items-end">
                        <div className="flex-1">
                          <label className="block text-[10px] font-bold text-zinc-500 mb-1">
                            نام رنگ
                          </label>
                          <input
                            value={variant.color}
                            placeholder="مثال: مشکی"
                            onChange={(e) => {
                              const newColor = e.target.value;
                              const next = [...variants];
                              next[index] = {
                                ...next[index],
                                color: newColor,
                                colorCode: guessColorHex(newColor),
                              };
                              setVariants(next);
                            }}
                            className="w-full border rounded-xl p-2.5 text-xs bg-white focus:ring-2 focus:ring-blue-500 outline-none font-semibold"
                          />
                        </div>

                        <div className="shrink-0">
                          <label className="block text-[10px] font-bold text-zinc-500 mb-1 text-center">
                            رنگ
                          </label>
                          <input
                            type="color"
                            value={variant.colorCode || "#111111"}
                            onChange={(e) => {
                              const next = [...variants];
                              next[index] = {
                                ...next[index],
                                colorCode: e.target.value,
                              };
                              setVariants(next);
                            }}
                            title="انتخاب کد رنگ"
                            className="h-[38px] w-10 rounded-xl border border-zinc-200 bg-white p-1 cursor-pointer"
                          />
                        </div>
                      </div>
                    </>
                  )}

                  <div className="w-full lg:w-32">
                    <label className="block text-[10px] font-bold text-zinc-500 mb-1">
                      کد (SKU)
                    </label>
                    <input
                      dir="ltr"
                      value={variant.sku || ""}
                      onChange={(e) => {
                        const next = [...variants];
                        next[index] = { ...next[index], sku: e.target.value };
                        setVariants(next);
                      }}
                      className="w-full border rounded-xl p-2.5 text-xs font-mono bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>

                  <div className="w-full lg:w-32">
                    <label className="block text-[10px] font-bold text-zinc-500 mb-1">
                      قیمت مجزا (تومان)
                    </label>
                    <input
                      type="number"
                      placeholder="قیمت پایه"
                      value={variant.price ?? ""}
                      onChange={(e) => {
                        const next = [...variants];
                        next[index] = { ...next[index], price: e.target.value };
                        setVariants(next);
                      }}
                      className="w-full border rounded-xl p-2.5 text-xs bg-white focus:ring-2 focus:ring-blue-500 outline-none placeholder:text-[10px]"
                    />
                  </div>

                  <div className="w-full lg:w-24">
                    <label className="block text-[10px] font-bold text-zinc-500 mb-1">
                      موجودی
                    </label>
                    <input
                      type="number"
                      required
                      min={0}
                      value={variant.stock}
                      onChange={(e) => {
                        const next = [...variants];
                        next[index] = {
                          ...next[index],
                          stock: Number(e.target.value),
                        };
                        setVariants(next);
                      }}
                      className="w-full border rounded-xl p-2.5 text-xs bg-white focus:ring-2 focus:ring-blue-500 outline-none font-bold"
                    />
                  </div>

                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <button
                      type="button"
                      onClick={() => addVariantAfter(index)}
                      className="bg-blue-50 text-blue-600 p-2.5 rounded-xl hover:bg-blue-100 transition border border-blue-100"
                      title="افزودن ردیف بعدی"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const next = [...variants];
                        next.splice(index, 1);
                        setVariants(next);
                      }}
                      className="bg-red-50 text-red-500 p-2.5 rounded-xl hover:bg-red-100 transition border border-red-100"
                      title="حذف تنوع"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* بخش مشخصات محصول */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-gray-800">مشخصات محصول</h2>
            <p className="text-[11px] text-zinc-400">
              ویژگی‌هایی مثل جنس، قواره، نحوه شستشو و... که در صفحه محصول به صورت جدول نمایش داده می‌شوند.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              setSpecifications([
                ...specifications,
                { id: crypto.randomUUID(), name: "", value: "" },
              ])
            }
            className="bg-blue-50 text-blue-600 hover:bg-blue-100 px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition"
          >
            <Plus className="h-4 w-4" />
            <span>افزودن مشخصه</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-zinc-400 font-semibold ml-1">افزودن سریع:</span>
          {CLOTHING_SPEC_PRESETS.map((preset) => {
            const exists = specifications.some((s) => s.name.trim() === preset);
            return (
              <button
                key={preset}
                type="button"
                disabled={exists}
                onClick={() => addPresetSpec(preset)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition ${
                  exists
                    ? "bg-zinc-100 text-zinc-400 border-zinc-200 cursor-default"
                    : "bg-white text-zinc-600 border-zinc-200 hover:border-blue-400 hover:text-blue-600 cursor-pointer"
                }`}
              >
                {exists ? `✓ ${preset}` : `+ ${preset}`}
              </button>
            );
          })}
        </div>

        {specifications.length === 0 ? (
          <div className="border border-dashed border-zinc-200 rounded-2xl p-6 text-center text-xs text-zinc-400 bg-zinc-50/50">
            هنوز مشخصه‌ای ثبت نشده است. از دکمه‌های بالا برای افزودن مشخصات استفاده کنید.
          </div>
        ) : (
          <div className="space-y-2.5">
            {specifications.map((spec, index) => (
              <div
                key={spec.id || index}
                className="flex flex-col sm:flex-row gap-3 items-end bg-zinc-50 border border-zinc-200 p-3.5 rounded-2xl animate-fade-in"
              >
                <div className="w-full sm:w-56">
                  <label className="block text-[10px] font-bold text-zinc-500 mb-1">
                    عنوان مشخصه (مثال: جنس)
                  </label>
                  <input
                    required
                    value={spec.name}
                    placeholder="مثال: جنس"
                    onChange={(e) => {
                      const next = [...specifications];
                      next[index] = { ...next[index], name: e.target.value };
                      setSpecifications(next);
                    }}
                    className="w-full border rounded-xl p-2.5 text-xs bg-white focus:ring-2 focus:ring-blue-500 outline-none font-semibold"
                  />
                </div>

                <div className="flex-1 w-full">
                  <label className="block text-[10px] font-bold text-zinc-500 mb-1">
                    مقدار (مثال: ۱۰۰٪ نخ پنبه)
                  </label>
                  <input
                    required
                    value={spec.value}
                    placeholder="مثال: ۱۰۰٪ نخ پنبه"
                    onChange={(e) => {
                      const next = [...specifications];
                      next[index] = { ...next[index], value: e.target.value };
                      setSpecifications(next);
                    }}
                    className="w-full border rounded-xl p-2.5 text-xs bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>

                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <button
                    type="button"
                    disabled={index === 0}
                    onClick={() => moveSpec(index, -1)}
                    className="bg-white border border-zinc-200 text-zinc-600 p-2.5 rounded-xl hover:bg-zinc-100 disabled:opacity-35 transition"
                    title="انتقال به بالا"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={index === specifications.length - 1}
                    onClick={() => moveSpec(index, 1)}
                    className="bg-white border border-zinc-200 text-zinc-600 p-2.5 rounded-xl hover:bg-zinc-100 disabled:opacity-35 transition"
                    title="انتقال به پایین"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => addSpecAfter(index)}
                    className="bg-blue-50 text-blue-600 p-2.5 rounded-xl hover:bg-blue-100 transition border border-blue-100"
                    title="افزودن مشخصه بعدی"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = [...specifications];
                      next.splice(index, 1);
                      setSpecifications(next);
                    }}
                    className="bg-red-50 text-red-500 p-2.5 rounded-xl hover:bg-red-100 transition border border-red-100"
                    title="حذف مشخصه"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-4 text-gray-800">تصاویر محصول</h2>
        <input
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => {
            const files = Array.from(e.target.files || []);
            const previews = files.map((file) => ({
              id: crypto.randomUUID(),
              url: URL.createObjectURL(file),
              file,
            }));
            setImages((prev) => [...prev, ...previews]);
          }}
          className="w-full border-2 border-dashed rounded-xl p-6 cursor-pointer hover:bg-gray-50 transition"
        />

        <div className="mt-5">
          <ImageManager initialImages={images} onChange={setImages} />
        </div>
      </section>

      {/* تنظیمات انتشار و محصول ویژه */}
      <section className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-8 pt-2">
        <label
          htmlFor="isActive"
          className="flex items-center gap-3 text-gray-700 select-none cursor-pointer text-sm font-medium"
        >
          <input
            type="checkbox"
            name="isActive"
            id="isActive"
            defaultChecked={product ? product.isActive : true}
            className="h-5 w-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
          />
          <span>محصول فعال و آماده نمایش در سایت باشد</span>
        </label>

        <label
          htmlFor="featured"
          className="flex items-center gap-3 text-gray-700 select-none cursor-pointer text-sm font-medium"
        >
          <input
            type="checkbox"
            name="featured"
            id="featured"
            defaultChecked={product ? Boolean(product.featured) : false}
            className="h-5 w-5 rounded border-gray-300 text-amber-500 focus:ring-amber-500"
          />
          <span>نمایش به عنوان محصول ویژه</span>
        </label>
      </section>

      {/* دکمه‌های انصراف و ثبت */}
      <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-3 border-t pt-6">
        <Link
          href="/admin/products"
          className="px-6 py-3 rounded-xl border border-zinc-200 text-zinc-600 hover:bg-zinc-50 text-sm font-semibold text-center transition"
        >
          انصراف
        </Link>

        <button
          type="submit"
          disabled={isPending || isOfferInvalid || isOfferDateInvalid}
          className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm px-8 py-3 rounded-xl disabled:bg-gray-400 disabled:cursor-not-allowed transition cursor-pointer"
        >
          {isPending
            ? isEditMode
              ? "در حال ذخیره تغییرات..."
              : "در حال ایجاد محصول..."
            : isEditMode
              ? "ذخیره تغییرات"
              : "ایجاد محصول"}
        </button>
      </div>
    </form>
  );
}