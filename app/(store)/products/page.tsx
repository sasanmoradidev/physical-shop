import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ProductCard } from "@/theme/product/ProductCard";
import { ProductSortBar } from "@/components/product/product-sort-bar";
import { ProductPagination } from "@/components/product/product-pagination";
import {
  StoreFiltersSidebar,
  MobileFiltersDrawer,
  ActiveFilterChips,
} from "@/components/product/store-filters";
import { getSiteConfig } from "@/lib/site-config";
import { Metadata } from "next";

type Props = {
  searchParams: Promise<{
    page?: string;
    q?: string;
    category?: string;
    sort?: string;
    brand?: string;
    size?: string;
    color?: string;
    minPrice?: string;
    maxPrice?: string;
    inStock?: string;
  }>;
};

const PAGE_SIZE = 16;

const STANDARD_SIZE_ORDER = [
  "XXS",
  "XS",
  "S",
  "M",
  "L",
  "XL",
  "XXL",
  "2XL",
  "3XL",
  "4XL",
  "5XL",
  "FREE",
  "فری سایز",
];

function sortSizes(sizes: string[]): string[] {
  return [...sizes].sort((a, b) => {
    const aUpper = a.toUpperCase();
    const bUpper = b.toUpperCase();
    const aIdx = STANDARD_SIZE_ORDER.indexOf(aUpper);
    const bIdx = STANDARD_SIZE_ORDER.indexOf(bUpper);
    if (aIdx !== -1 && bIdx !== -1) return aIdx - bIdx;
    if (aIdx !== -1) return -1;
    if (bIdx !== -1) return 1;

    const aNum = Number(a);
    const bNum = Number(b);
    if (!Number.isNaN(aNum) && !Number.isNaN(bNum)) return aNum - bNum;

    return a.localeCompare(b, "fa");
  });
}

function parseListParam(val?: string): string[] {
  if (!val) return [];
  return val
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);
}

function parsePositiveNumber(val?: string): number | undefined {
  if (!val || val.trim() === "") return undefined;
  const n = Number(val);
  return !Number.isNaN(n) && n >= 0 ? Math.floor(n) : undefined;
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const [{ category, q, page }, siteConfig] = await Promise.all([
    searchParams,
    getSiteConfig(),
  ]);

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const canonicalUrl = new URL(`${baseUrl}/products`);

  let title = `محصولات | ${siteConfig.name}`;
  const description = siteConfig.description;

  if (category) {
    canonicalUrl.searchParams.set("category", category);
    title = `خرید محصولات ${category.replace("-", " ")} | ${siteConfig.name}`;
  }
  if (q) {
    canonicalUrl.searchParams.set("q", q);
    title = `جستجوی ${q} | ${siteConfig.name}`;
  }
  if (page && page !== "1") {
    canonicalUrl.searchParams.set("page", page);
    title = `${title} - صفحه ${page}`;
  }

  return {
    title,
    description,
    alternates: { canonical: canonicalUrl.toString() },
  };
}

export default async function ProductsPage({ searchParams }: Props) {
  const sp = await searchParams;
  const { page, q, category, sort, brand, size, color, minPrice, maxPrice, inStock } = sp;

  const rawPage = Number(page);
  const currentPage = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;

  if (q && q.trim() !== "") {
    const exactSkuMatch = await prisma.product.findFirst({
      where: { sku: q.trim(), isActive: true },
      select: { slug: true },
    });

    if (exactSkuMatch) {
      redirect(`/products/${encodeURIComponent(exactSkuMatch.slug)}`);
    }
  }

  const selectedBrands = parseListParam(brand);
  const selectedSizes = parseListParam(size);
  const selectedColors = parseListParam(color);
  const minPriceNum = parsePositiveNumber(minPrice);
  const maxPriceNum = parsePositiveNumber(maxPrice);
  const onlyInStock = inStock === "1" || inStock === "true";

  // محدوده پایه برای استخراج گزینه‌های فیلتر (بر اساس دسته‌بندی انتخابی)
  const facetScopeWhere: Prisma.ProductWhereInput = {
    isActive: true,
    ...(category
      ? {
          category: {
            OR: [{ slug: category }, { parent: { slug: category } }],
          },
        }
      : {}),
  };

  // شرط کامل فیلتر محصولات
  const now = new Date();
  const andConditions: Prisma.ProductWhereInput[] = [];

  if (q && q.trim() !== "") {
    andConditions.push({
      OR: [
        { title: { contains: q.trim(), mode: "insensitive" } },
        { sku: { contains: q.trim(), mode: "insensitive" } },
      ],
    });
  }

  if (selectedBrands.length > 0) {
    andConditions.push({
      brand: { slug: { in: selectedBrands } },
    });
  }

  if (onlyInStock) {
    andConditions.push({ stock: { gt: 0 } });
  }

  if (selectedSizes.length > 0 || selectedColors.length > 0) {
    const variantWhere: Prisma.ProductVariantWhereInput = {};
    if (selectedSizes.length > 0) variantWhere.size = { in: selectedSizes };
    if (selectedColors.length > 0) variantWhere.color = { in: selectedColors };
    if (onlyInStock) variantWhere.stock = { gt: 0 };

    andConditions.push({
      variants: { some: variantWhere },
    });
  }

  if (minPriceNum !== undefined || maxPriceNum !== undefined) {
    const range: Prisma.DecimalFilter = {
      ...(minPriceNum !== undefined ? { gte: minPriceNum } : {}),
      ...(maxPriceNum !== undefined ? { lte: maxPriceNum } : {}),
    };

    andConditions.push({
      OR: [
        {
          offerPrice: range,
          AND: [
            { OR: [{ offerStartsAt: null }, { offerStartsAt: { lte: now } }] },
            { OR: [{ offerEndsAt: null }, { offerEndsAt: { gte: now } }] },
          ],
        },
        {
          price: range,
          OR: [
            { offerPrice: null },
            { offerStartsAt: { gt: now } },
            { offerEndsAt: { lt: now } },
          ],
        },
      ],
    });
  }

  const where: Prisma.ProductWhereInput = {
    ...facetScopeWhere,
    ...(andConditions.length > 0 ? { AND: andConditions } : {}),
  };

  const orderBy: Prisma.ProductOrderByWithRelationInput =
    sort === "price_asc"
      ? { price: "asc" }
      : sort === "price_desc"
        ? { price: "desc" }
        : { createdAt: "desc" };

  const [
    totalProducts,
    products,
    availableBrands,
    availableVariants,
    priceAgg,
    activeCategoryObj,
  ] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      include: {
        images: { orderBy: { order: "asc" } },
        category: true,
      },
      orderBy,
      skip: (currentPage - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.brand.findMany({
      where: { products: { some: facetScopeWhere } },
      orderBy: { name: "asc" },
      select: { id: true, name: true, slug: true },
    }),
    prisma.productVariant.findMany({
      where: { product: facetScopeWhere },
      select: { size: true, color: true, colorCode: true },
    }),
    prisma.product.aggregate({
      where: facetScopeWhere,
      _min: { price: true },
      _max: { price: true },
    }),
    category
      ? prisma.category.findUnique({
          where: { slug: category },
          select: { name: true },
        })
      : Promise.resolve(null),
  ]);

  // استخراج یکتا و مرتب‌سازی سایزها و رنگ‌ها
  const sizeSet = new Set<string>();
  const colorMap = new Map<string, string>();

  for (const v of availableVariants) {
    if (v.size && v.size.trim()) sizeSet.add(v.size.trim());
    if (v.color && v.color.trim()) {
      const cName = v.color.trim();
      if (!colorMap.has(cName) || (!colorMap.get(cName) && v.colorCode)) {
        colorMap.set(cName, v.colorCode || "#a1a1aa");
      }
    }
  }

  const sizes = sortSizes(Array.from(sizeSet));
  const colors = Array.from(colorMap.entries())
    .map(([name, code]) => ({ name, code }))
    .sort((a, b) => a.name.localeCompare(b.name, "fa"));

  const priceRange = {
    min: priceAgg._min.price ? Number(priceAgg._min.price) : 0,
    max: priceAgg._max.price ? Number(priceAgg._max.price) : 0,
  };

  const activeFilters = {
    q,
    category,
    categoryName: activeCategoryObj?.name,
    brands: selectedBrands,
    sizes: selectedSizes,
    colors: selectedColors,
    minPrice: minPriceNum,
    maxPrice: maxPriceNum,
    inStock: onlyInStock,
  };

  const totalPages = Math.ceil(totalProducts / PAGE_SIZE);

  const filterProps = {
    brands: availableBrands,
    sizes,
    colors,
    priceRange,
    activeFilters,
    totalProducts,
  };

  return (
    <div className="container mx-auto py-8 px-4 space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 tracking-tight">
          {activeCategoryObj ? activeCategoryObj.name : "محصولات"}
        </h1>
        <span className="text-xs font-semibold text-zinc-400 sm:hidden">
          {totalProducts.toLocaleString("fa-IR")} کالا
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* سایدبار فیلتر دسکتاپ */}
        <div className="lg:col-span-3">
          <Suspense fallback={null}>
            <StoreFiltersSidebar {...filterProps} />
          </Suspense>
        </div>

        {/* ستون اصلی محصولات */}
        <div className="lg:col-span-9 space-y-5">
          {/* نوار مرتب‌سازی + دکمه فیلتر موبایل */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 pb-4">
            <Suspense fallback={null}>
              <MobileFiltersDrawer {...filterProps} />
            </Suspense>

            <ProductSortBar
              searchParams={sp}
              baseUrl="/products"
              totalProducts={totalProducts}
            />
          </div>

          {/* چیپ‌های فیلتر فعال */}
          <Suspense fallback={null}>
            <ActiveFilterChips
              activeFilters={activeFilters}
              brands={availableBrands}
            />
          </Suspense>

          {products.length === 0 ? (
            <div className="border border-dashed border-zinc-200 rounded-2xl p-12 text-center text-xs text-zinc-400 bg-zinc-50/30">
              هیچ محصولی مطابق با فیلترهای انتخابی یافت نشد.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
              {products.map((product) => (
                <ProductCard
                  key={product.id}
                  product={{
                    id: product.id,
                    title: product.title,
                    slug: product.slug,
                    price: Number(product.price),
                    images: product.images,
                    stock: product.stock,
                    offerPrice: product.offerPrice
                      ? Number(product.offerPrice)
                      : null,
                    offerStartsAt: product.offerStartsAt,
                    offerEndsAt: product.offerEndsAt,
                  }}
                />
              ))}
            </div>
          )}

          <ProductPagination
            currentPage={currentPage}
            totalPages={totalPages}
            baseUrl="/products"
            searchParams={sp}
          />
        </div>
      </div>
    </div>
  );
}