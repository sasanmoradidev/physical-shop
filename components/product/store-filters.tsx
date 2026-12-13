"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  SlidersHorizontal,
  X,
  ChevronDown,
  RotateCcw,
  Check,
  Loader2,
} from "lucide-react";

export type FilterBrand = {
  id: string;
  name: string;
  slug: string;
};

export type FilterColor = {
  name: string;
  code: string;
};

export type ActiveStoreFilters = {
  q?: string;
  category?: string;
  categoryName?: string;
  brands: string[];
  sizes: string[];
  colors: string[];
  minPrice?: number;
  maxPrice?: number;
  inStock: boolean;
};

type FilterProps = {
  brands: FilterBrand[];
  sizes: string[];
  colors: FilterColor[];
  priceRange: { min: number; max: number };
  activeFilters: ActiveStoreFilters;
  totalProducts: number;
};

function countActiveFilters(f: ActiveStoreFilters): number {
  let count = 0;
  count += f.brands.length;
  count += f.sizes.length;
  count += f.colors.length;
  if (f.inStock) count += 1;
  if (f.minPrice !== undefined || f.maxPrice !== undefined) count += 1;
  return count;
}

function FilterContent({
  brands,
  sizes,
  colors,
  priceRange,
  activeFilters,
  onNavigate,
  isPending,
}: Omit<FilterProps, "totalProducts"> & {
  onNavigate: (params: URLSearchParams) => void;
  isPending: boolean;
}) {
  const searchParams = useSearchParams();

  const [minPrice, setMinPrice] = useState(
    activeFilters.minPrice !== undefined ? String(activeFilters.minPrice) : ""
  );
  const [maxPrice, setMaxPrice] = useState(
    activeFilters.maxPrice !== undefined ? String(activeFilters.maxPrice) : ""
  );

  const [openSections, setOpenSections] = useState({
    size: true,
    color: true,
    brand: true,
    price: true,
  });

  useEffect(() => {
    setMinPrice(
      activeFilters.minPrice !== undefined ? String(activeFilters.minPrice) : ""
    );
    setMaxPrice(
      activeFilters.maxPrice !== undefined ? String(activeFilters.maxPrice) : ""
    );
  }, [activeFilters.minPrice, activeFilters.maxPrice]);

  function toggleSection(key: keyof typeof openSections) {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  function updateParams(mutate: (params: URLSearchParams) => void) {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("page"); // با هر تغییر فیلتر به صفحه ۱ برگرد
    mutate(params);
    onNavigate(params);
  }

  function toggleMultiValue(key: "size" | "color" | "brand", value: string) {
    updateParams((params) => {
      const current = (params.get(key) || "")
        .split(",")
        .map((v) => v.trim())
        .filter(Boolean);
      const exists = current.includes(value);
      const next = exists
        ? current.filter((v) => v !== value)
        : [...current, value];

      if (next.length > 0) params.set(key, next.join(","));
      else params.delete(key);
    });
  }

  function toggleInStock() {
    updateParams((params) => {
      if (activeFilters.inStock) params.delete("inStock");
      else params.set("inStock", "1");
    });
  }

  function applyPriceRange(e: React.FormEvent) {
    e.preventDefault();
    updateParams((params) => {
      const minVal = Number(minPrice);
      const maxVal = Number(maxPrice);

      if (minPrice.trim() !== "" && !Number.isNaN(minVal) && minVal > 0) {
        params.set("minPrice", String(Math.floor(minVal)));
      } else {
        params.delete("minPrice");
      }

      if (maxPrice.trim() !== "" && !Number.isNaN(maxVal) && maxVal > 0) {
        params.set("maxPrice", String(Math.floor(maxVal)));
      } else {
        params.delete("maxPrice");
      }
    });
  }

  function clearAllFilters() {
    updateParams((params) => {
      params.delete("brand");
      params.delete("size");
      params.delete("color");
      params.delete("minPrice");
      params.delete("maxPrice");
      params.delete("inStock");
    });
  }

  const activeCount = countActiveFilters(activeFilters);

  return (
    <div className="space-y-5 text-xs">
      {/* هدر فیلترها */}
      <div className="flex items-center justify-between pb-3 border-b border-zinc-100">
        <div className="flex items-center gap-2 font-extrabold text-sm text-zinc-900">
          <SlidersHorizontal className="h-4 w-4 text-brand" />
          <span>فیلترها</span>
          {isPending && (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-brand" />
          )}
        </div>

        {activeCount > 0 && (
          <button
            type="button"
            onClick={clearAllFilters}
            className="inline-flex items-center gap-1 text-[11px] font-bold text-red-500 hover:text-red-600 transition cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
            <span>حذف فیلترها</span>
          </button>
        )}
      </div>

      {/* سوییچ فقط کالاهای موجود */}
      <label className="flex items-center justify-between py-2 px-3 rounded-xl bg-zinc-50 border border-zinc-100 cursor-pointer select-none">
        <span className="font-bold text-zinc-700">فقط کالاهای موجود</span>
        <button
          type="button"
          role="switch"
          aria-checked={activeFilters.inStock}
          onClick={toggleInStock}
          className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
            activeFilters.inStock ? "bg-brand" : "bg-zinc-300"
          }`}
        >
          <span
            className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
              activeFilters.inStock ? "-translate-x-6" : "-translate-x-1"
            }`}
          />
        </button>
      </label>

      {/* فیلتر سایز */}
      {sizes.length > 0 && (
        <div className="border-t border-zinc-100 pt-4 space-y-3">
          <button
            type="button"
            onClick={() => toggleSection("size")}
            className="w-full flex items-center justify-between font-extrabold text-zinc-800 cursor-pointer"
          >
            <span>سایز</span>
            <ChevronDown
              className={`h-4 w-4 text-zinc-400 transition-transform ${
                openSections.size ? "rotate-180" : ""
              }`}
            />
          </button>

          {openSections.size && (
            <div className="flex flex-wrap gap-2">
              {sizes.map((size) => {
                const isSelected = activeFilters.sizes.includes(size);
                return (
                  <button
                    key={size}
                    type="button"
                    onClick={() => toggleMultiValue("size", size)}
                    className={`min-h-9 min-w-10 px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                      isSelected
                        ? "border-brand bg-brand-soft text-brand ring-1 ring-brand"
                        : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400"
                    }`}
                  >
                    {size}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* فیلتر رنگ */}
      {colors.length > 0 && (
        <div className="border-t border-zinc-100 pt-4 space-y-3">
          <button
            type="button"
            onClick={() => toggleSection("color")}
            className="w-full flex items-center justify-between font-extrabold text-zinc-800 cursor-pointer"
          >
            <span>رنگ</span>
            <ChevronDown
              className={`h-4 w-4 text-zinc-400 transition-transform ${
                openSections.color ? "rotate-180" : ""
              }`}
            />
          </button>

          {openSections.color && (
            <div className="flex flex-wrap gap-2">
              {colors.map((color) => {
                const isSelected = activeFilters.colors.includes(color.name);
                return (
                  <button
                    key={color.name}
                    type="button"
                    onClick={() => toggleMultiValue("color", color.name)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[11px] font-bold border transition cursor-pointer ${
                      isSelected
                        ? "border-brand bg-brand-soft text-brand ring-1 ring-brand"
                        : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400"
                    }`}
                  >
                    <span
                      className="h-3.5 w-3.5 rounded-full border border-zinc-300 shrink-0 shadow-inner"
                      style={{ backgroundColor: color.code || "#a1a1aa" }}
                    />
                    <span>{color.name}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* فیلتر برند */}
      {brands.length > 0 && (
        <div className="border-t border-zinc-100 pt-4 space-y-3">
          <button
            type="button"
            onClick={() => toggleSection("brand")}
            className="w-full flex items-center justify-between font-extrabold text-zinc-800 cursor-pointer"
          >
            <span>برند</span>
            <ChevronDown
              className={`h-4 w-4 text-zinc-400 transition-transform ${
                openSections.brand ? "rotate-180" : ""
              }`}
            />
          </button>

          {openSections.brand && (
            <div className="space-y-1.5 max-h-48 overflow-y-auto pl-1">
              {brands.map((brand) => {
                const isSelected = activeFilters.brands.includes(brand.slug);
                return (
                  <button
                    key={brand.id}
                    type="button"
                    onClick={() => toggleMultiValue("brand", brand.slug)}
                    className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs transition cursor-pointer ${
                      isSelected
                        ? "bg-brand-soft/70 text-brand font-bold"
                        : "text-zinc-600 hover:bg-zinc-50 font-medium"
                    }`}
                  >
                    <span>{brand.name}</span>
                    <span
                      className={`h-4 w-4 rounded flex items-center justify-center border ${
                        isSelected
                          ? "bg-brand border-brand text-white"
                          : "border-zinc-300 bg-white"
                      }`}
                    >
                      {isSelected && <Check className="h-3 w-3" />}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* فیلتر محدوده قیمت */}
      <div className="border-t border-zinc-100 pt-4 space-y-3">
        <button
          type="button"
          onClick={() => toggleSection("price")}
          className="w-full flex items-center justify-between font-extrabold text-zinc-800 cursor-pointer"
        >
          <span>محدوده قیمت (تومان)</span>
          <ChevronDown
            className={`h-4 w-4 text-zinc-400 transition-transform ${
              openSections.price ? "rotate-180" : ""
            }`}
          />
        </button>

        {openSections.price && (
          <form onSubmit={applyPriceRange} className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] text-zinc-400 mb-1">
                  از (تومان)
                </label>
                <input
                  type="number"
                  min={0}
                  dir="ltr"
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                  placeholder={
                    priceRange.min > 0
                      ? priceRange.min.toLocaleString("en-US")
                      : "0"
                  }
                  className="w-full px-2.5 py-2 border border-zinc-200 rounded-xl bg-zinc-50/40 focus:bg-white focus:border-brand outline-none text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] text-zinc-400 mb-1">
                  تا (تومان)
                </label>
                <input
                  type="number"
                  min={0}
                  dir="ltr"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  placeholder={
                    priceRange.max > 0
                      ? priceRange.max.toLocaleString("en-US")
                      : "5000000"
                  }
                  className="w-full px-2.5 py-2 border border-zinc-200 rounded-xl bg-zinc-50/40 focus:bg-white focus:border-brand outline-none text-xs font-mono"
                />
              </div>
            </div>

            {priceRange.max > 0 && (
              <p className="text-[10px] text-zinc-400">
                بازه کالاها: {priceRange.min.toLocaleString("fa-IR")} تا{" "}
                {priceRange.max.toLocaleString("fa-IR")} تومان
              </p>
            )}

            <button
              type="submit"
              disabled={isPending}
              className="w-full py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-bold transition cursor-pointer disabled:opacity-50"
            >
              اعمال محدوده قیمت
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

/* سایدبار دسکتاپ */
export function StoreFiltersSidebar(props: FilterProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleNavigate(params: URLSearchParams) {
    const query = params.toString();
    startTransition(() => {
      router.push(query ? `/products?${query}` : "/products", { scroll: false });
    });
  }

  return (
    <aside className="hidden lg:block lg:sticky lg:top-28 bg-white border border-zinc-200/80 rounded-2xl p-5 shadow-2xs">
      <FilterContent
        {...props}
        onNavigate={handleNavigate}
        isPending={isPending}
      />
    </aside>
  );
}

/* دکمه + کشوی فیلتر موبایل */
export function MobileFiltersDrawer(props: FilterProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const activeCount = countActiveFilters(props.activeFilters);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function handleNavigate(params: URLSearchParams) {
    const query = params.toString();
    startTransition(() => {
      router.push(query ? `/products?${query}` : "/products", { scroll: false });
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="lg:hidden inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-zinc-200 bg-white text-xs font-bold text-zinc-700 hover:border-brand transition cursor-pointer"
      >
        <SlidersHorizontal className="h-4 w-4 text-brand" />
        <span>فیلترها</span>
        {activeCount > 0 && (
          <span className="min-w-5 h-5 px-1.5 rounded-full bg-brand text-white text-[10px] font-extrabold inline-flex items-center justify-center">
            {activeCount.toLocaleString("fa-IR")}
          </span>
        )}
      </button>

      {open && (
        <div className="lg:hidden fixed inset-0 z-50 flex justify-end">
          {/* پس‌زمینه تیره */}
          <div
            onClick={() => setOpen(false)}
            className="fixed inset-0 bg-black/45 backdrop-blur-[1px]"
          />

          {/* بدنه کشو */}
          <div className="relative z-10 w-full max-w-sm bg-white h-full flex flex-col shadow-2xl animate-fade-in">
            <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-100 shrink-0">
              <span className="font-extrabold text-sm text-zinc-900">
                فیلتر محصولات
              </span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="بستن فیلترها"
                className="p-1.5 rounded-xl bg-zinc-100 text-zinc-600 hover:text-zinc-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              <FilterContent
                {...props}
                onNavigate={handleNavigate}
                isPending={isPending}
              />
            </div>

            <div className="p-4 border-t border-zinc-100 bg-white shrink-0">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="w-full h-11 rounded-xl bg-brand hover:bg-brand-hover text-brand-foreground font-bold text-xs shadow-sm transition flex items-center justify-center gap-2"
              >
                {isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>در حال اعمال...</span>
                  </>
                ) : (
                  <span>
                    مشاهده {props.totalProducts.toLocaleString("fa-IR")} کالا
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/* چیپ‌های فیلترهای فعال بالای لیست کالاها */
export function ActiveFilterChips({
  activeFilters,
  brands,
}: {
  activeFilters: ActiveStoreFilters;
  brands: FilterBrand[];
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  function removeFilter(mutate: (params: URLSearchParams) => void) {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("page");
    mutate(params);
    const query = params.toString();
    router.push(query ? `/products?${query}` : "/products", { scroll: false });
  }

  function removeFromMulti(key: "brand" | "size" | "color", val: string) {
    removeFilter((params) => {
      const next = (params.get(key) || "")
        .split(",")
        .map((v) => v.trim())
        .filter((v) => v && v !== val);
      if (next.length > 0) params.set(key, next.join(","));
      else params.delete(key);
    });
  }

  const chips: { key: string; label: string; onRemove: () => void }[] = [];

  if (activeFilters.q) {
    chips.push({
      key: "q",
      label: `جستجو: ${activeFilters.q}`,
      onRemove: () => removeFilter((p) => p.delete("q")),
    });
  }

  if (activeFilters.category) {
    chips.push({
      key: "category",
      label: `دسته: ${activeFilters.categoryName || activeFilters.category}`,
      onRemove: () => removeFilter((p) => p.delete("category")),
    });
  }

  if (activeFilters.inStock) {
    chips.push({
      key: "inStock",
      label: "فقط کالاهای موجود",
      onRemove: () => removeFilter((p) => p.delete("inStock")),
    });
  }

  for (const s of activeFilters.sizes) {
    chips.push({
      key: `size-${s}`,
      label: `سایز: ${s}`,
      onRemove: () => removeFromMulti("size", s),
    });
  }

  for (const c of activeFilters.colors) {
    chips.push({
      key: `color-${c}`,
      label: `رنگ: ${c}`,
      onRemove: () => removeFromMulti("color", c),
    });
  }

  for (const slug of activeFilters.brands) {
    const brandName = brands.find((b) => b.slug === slug)?.name || slug;
    chips.push({
      key: `brand-${slug}`,
      label: `برند: ${brandName}`,
      onRemove: () => removeFromMulti("brand", slug),
    });
  }

  if (
    activeFilters.minPrice !== undefined ||
    activeFilters.maxPrice !== undefined
  ) {
    const label =
      activeFilters.minPrice !== undefined &&
      activeFilters.maxPrice !== undefined
        ? `قیمت: ${activeFilters.minPrice.toLocaleString("fa-IR")} تا ${activeFilters.maxPrice.toLocaleString("fa-IR")} تومان`
        : activeFilters.minPrice !== undefined
          ? `قیمت از ${activeFilters.minPrice.toLocaleString("fa-IR")} تومان`
          : `قیمت تا ${activeFilters.maxPrice!.toLocaleString("fa-IR")} تومان`;

    chips.push({
      key: "price",
      label,
      onRemove: () =>
        removeFilter((p) => {
          p.delete("minPrice");
          p.delete("maxPrice");
        }),
    });
  }

  if (chips.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {chips.map((chip) => (
        <button
          key={chip.key}
          type="button"
          onClick={chip.onRemove}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-brand-soft/80 text-brand border border-brand/20 text-[11px] font-bold hover:bg-brand-soft transition cursor-pointer"
        >
          <span>{chip.label}</span>
          <X className="h-3 w-3" />
        </button>
      ))}
    </div>
  );
}