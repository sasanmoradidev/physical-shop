import {
  Product,
  ProductImage,
  ProductVariant,
  ProductSpecification,
} from "@prisma/client";

type ProductWithRelations = Product & {
  images: ProductImage[];
  variants: ProductVariant[];
  specifications?: ProductSpecification[];
};

export function serializeProduct(product: ProductWithRelations) {
  return {
    id: product.id,
    title: product.title,
    slug: product.slug,
    description: product.description,
    stock: product.stock,
    categoryId: product.categoryId,
    featured: product.featured,
    isActive: product.isActive,

    price: Number(product.price),
    offerPrice: product.offerPrice ? Number(product.offerPrice) : null,

    offerStartsAt: product.offerStartsAt,
    offerEndsAt: product.offerEndsAt,

    sku: product.sku ?? null,
    brandId: product.brandId ?? null,

    images: product.images.map((img) => ({
      id: img.id,
      url: img.url,
      order: img.order,
    })),

    variants: product.variants
      ? product.variants.map((v) => ({
          id: v.id,
          name: v.name,
          size: v.size ?? "",
          color: v.color ?? "",
          colorCode: v.colorCode ?? "",
          sku: v.sku ?? "",
          stock: v.stock,
          price: v.price ? Number(v.price) : null,
        }))
      : [],

    specifications: product.specifications
      ? product.specifications.map((s) => ({
          id: s.id,
          name: s.name,
          value: s.value,
          order: s.order,
        }))
      : [],
  };
}