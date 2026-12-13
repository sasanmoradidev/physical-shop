import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { Metadata } from "next";
import Link from "next/link";
import { FileText, ChevronLeft, Home, SlidersHorizontal } from "lucide-react";

import { RelatedProductsSlider } from "@/components/product/related-products-slider";
import { serializeProduct } from "@/lib/mappers/product.mapper";
import { ProductGallery } from "@/components/product/product-gallery";
import { ProductPurchase } from "@/components/product/product-purchase";
import { getFinalPrice } from "@/lib/product-price";
import { getSiteConfig } from "@/lib/site-config";

import { getCurrentUser } from "@/lib/current-user";

type Props = {
  params: Promise<{ slug: string }>;
};

function decodeSlug(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [{ slug: rawSlug }, siteConfig] = await Promise.all([params, getSiteConfig()]);
  const slug = decodeSlug(rawSlug);

  const product = await prisma.product.findFirst({
    where: { slug, isActive: true },
    include: { images: { orderBy: { order: "asc" } }, variants: true },
  });

  if (!product) return { title: `محصول یافت نشد | ${siteConfig.name}` };

  const finalPrice = getFinalPrice({
    price: Number(product.price),
    offerPrice: product.offerPrice ? Number(product.offerPrice) : null,
    offerStartsAt: product.offerStartsAt,
    offerEndsAt: product.offerEndsAt,
  });

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const imageUrl = product.images?.[0]?.url
    ? `${baseUrl}${product.images[0].url}`
    : `${baseUrl}/placeholder.png`;

  return {
    title: `${product.title} | ${siteConfig.name}`,
    description: product.description.slice(0, 150),
    openGraph: {
      title: product.title,
      description: `قیمت: ${finalPrice.toLocaleString("fa-IR")} تومان - ${product.description.slice(0, 100)}...`,
      url: `${baseUrl}/products/${product.slug}`,
      images: [{ url: imageUrl, width: 500, height: 500, alt: product.title }],
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: product.title,
      description: `قیمت: ${finalPrice.toLocaleString("fa-IR")} تومان`,
      images: [imageUrl],
    },
  };
}

export default async function ProductPage({ params }: Props) {
  const [{ slug: rawSlug }, siteConfig] = await Promise.all([params, getSiteConfig()]);
  const slug = decodeSlug(rawSlug);

  const product = await prisma.product.findFirst({
    where: { slug, isActive: true },
    include: {
      category: true,
      brand: true,
      images: { orderBy: { order: "asc" } },
      variants: true,
      specifications: { orderBy: { order: "asc" } },
    },
  });

  if (!product) notFound();

  const currentUser = await getCurrentUser();
  const wishlistEntry = currentUser
    ? await prisma.wishlistItem.findUnique({
      where: {
        userId_productId: {
          userId: currentUser.id,
          productId: product.id,
        },
      },
      select: { id: true },
    })
    : null;

  const safeProduct = serializeProduct(product);

  const relatedProducts = await prisma.product.findMany({
    where: {
      categoryId: product.categoryId,
      NOT: { id: product.id },
      isActive: true,
    },
    include: {
      images: { orderBy: { order: "asc" } },
      variants: true,
    },
    take: 8,
  });

  const safeRelated = relatedProducts.map(serializeProduct);

  const finalPriceToman = getFinalPrice({
    price: Number(product.price),
    offerPrice: product.offerPrice ? Number(product.offerPrice) : null,
    offerStartsAt: product.offerStartsAt,
    offerEndsAt: product.offerEndsAt,
  });
  const finalPriceIRR = finalPriceToman * 10;

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const imageUrl = product.images?.[0]?.url
    ? `${baseUrl}${product.images[0].url}`
    : `${baseUrl}/placeholder.png`;

  const jsonLd = {
    "@context": "https://schema.org/",
    "@type": "Product",
    name: product.title,
    image: imageUrl,
    description: product.description,
    sku: product.sku || product.id,
    ...(product.brand ? { brand: { "@type": "Brand", name: product.brand.name } } : {}),
    ...(product.specifications.length > 0
      ? {
        additionalProperty: product.specifications.map((s) => ({
          "@type": "PropertyValue",
          name: s.name,
          value: s.value,
        })),
      }
      : {}),
    offers: {
      "@type": "Offer",
      url: `${baseUrl}/products/${product.slug}`,
      priceCurrency: "IRR",
      price: finalPriceIRR,
      priceValidUntil: product.offerEndsAt
        ? product.offerEndsAt.toISOString().split("T")[0]
        : undefined,
      itemCondition: "https://schema.org/NewCondition",
      availability:
        product.stock > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
    },
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "خانه", item: baseUrl },
      { "@type": "ListItem", position: 2, name: "محصولات", item: `${baseUrl}/products` },
      {
        "@type": "ListItem",
        position: 3,
        name: product.category.name,
        item: `${baseUrl}/products?category=${product.category.slug}`,
      },
      {
        "@type": "ListItem",
        position: 4,
        name: product.title,
        item: `${baseUrl}/products/${product.slug}`,
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <div className="container mx-auto py-6 px-4 animate-fade-in space-y-5">
        {/* نوار بالای صفحه: مسیر راهنما (Breadcrumb) + بنر آبی «این کالا را در ۴ قسط بخرید» */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center rounded-xl bg-[#008bff] text-white px-4 py-2 text-xs font-bold shadow-xs select-none">
            <span className="font-black tracking-tight pl-3 border-l border-white/25 leading-4 text-left">
              Snapp!
              <br />
              Pay
            </span>
            <span className="pr-3">این کالا را در ۴ قسط بخرید</span>
          </div>

          <nav className="flex items-center gap-1.5 text-[11px] text-zinc-500 font-medium bg-zinc-50/70 px-3 py-2 rounded-xl border border-zinc-100">
            <Link href="/" className="hover:text-blue-600 transition flex items-center gap-1">
              <Home className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">خانه</span>
            </Link>
            <ChevronLeft className="w-3.5 h-3.5 text-zinc-300" />
            <Link href="/products" className="hover:text-blue-600 transition">
              محصولات
            </Link>
            <ChevronLeft className="w-3.5 h-3.5 text-zinc-300" />
            <Link
              href={`/products?category=${product.category.slug}`}
              className="hover:text-blue-600 transition truncate max-w-[100px] sm:max-w-none"
            >
              {product.category.name}
            </Link>
            <ChevronLeft className="w-3.5 h-3.5 text-zinc-300" />
            <span className="text-zinc-800 font-bold truncate max-w-[140px] sm:max-w-[220px]">
              {product.title}
            </span>
          </nav>
        </div>

        {/* چیدمان ۳ ستونه اصلی: ستون ۱ گالری (۴ واحد) + ستون ۲ و ۳ اطلاعات و باکس خرید (۸ واحد) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start pt-2">
          <div className="lg:col-span-4">
            <ProductGallery images={product.images} productTitle={product.title} />
          </div>

          <div className="lg:col-span-8">
            <ProductPurchase
              product={safeProduct}
              categoryName={product.category.name}
              categorySlug={product.category.slug}
              brandName={product.brand?.name}
              supportPhone={siteConfig.phone}
              supportPhoneDisplay={siteConfig.phoneDisplay}
              initialLiked={Boolean(wishlistEntry)}
            />
          </div>
        </div>
      </div>

      {/* جدول کامل مشخصات فنی محصول */}
      {product.specifications.length > 0 && (
        <div
          id="product-specs"
          className="container mx-auto px-4 mt-10 border-t border-zinc-100 pt-8 space-y-4 scroll-mt-24"
        >
          <h2 className="text-base font-extrabold text-zinc-900 flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-brand" />
            <span>مشخصات کامل محصول</span>
          </h2>

          <div className="rounded-2xl border border-zinc-100 overflow-hidden bg-white">
            <dl className="divide-y divide-zinc-100">
              {product.specifications.map((spec, index) => (
                <div
                  key={spec.id}
                  className={`grid grid-cols-1 sm:grid-cols-4 gap-1 sm:gap-4 px-5 py-3.5 text-xs sm:text-sm ${index % 2 === 0 ? "bg-zinc-50/60" : "bg-white"
                    }`}
                >
                  <dt className="font-semibold text-zinc-500">{spec.name}</dt>
                  <dd className="sm:col-span-3 font-bold text-zinc-800">
                    {spec.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      )}

      {/* توضیحات محصول */}
      <div className="container mx-auto border-t border-zinc-100 mt-8 px-4 pt-6 space-y-2.5">
        <h2 className="text-base font-extrabold text-zinc-900 flex items-center gap-2">
          <FileText className="h-4 w-4 text-zinc-400" />
          <span>توضیحات محصول</span>
        </h2>
        <p className="text-sm text-zinc-500 font-medium leading-7 whitespace-pre-line">
          {product.description}
        </p>
      </div>

      {relatedProducts.length > 0 && (
        <RelatedProductsSlider relatedProducts={safeRelated} />
      )}
    </>
  );
}