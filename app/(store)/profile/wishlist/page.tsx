import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/rbac-server";
import {
  WishlistGrid,
  type WishlistProductItem,
} from "@/components/profile/wishlist-grid";

export default async function WishlistPage() {
  const user = await requireAuth("/profile/wishlist");

  const wishlistItems = await prisma.wishlistItem.findMany({
    where: {
      userId: user.id,
      product: { isActive: true },
    },
    orderBy: { createdAt: "desc" },
    include: {
      product: {
        include: {
          images: { orderBy: { order: "asc" }, take: 1 },
        },
      },
    },
  });

  const safeItems: WishlistProductItem[] = wishlistItems.map((item) => ({
    id: item.id,
    productId: item.productId,
    title: item.product.title,
    slug: item.product.slug,
    price: Number(item.product.price),
    offerPrice: item.product.offerPrice ? Number(item.product.offerPrice) : null,
    offerStartsAt: item.product.offerStartsAt
      ? item.product.offerStartsAt.toISOString()
      : null,
    offerEndsAt: item.product.offerEndsAt
      ? item.product.offerEndsAt.toISOString()
      : null,
    stock: item.product.stock,
    image: item.product.images[0]?.url || "/placeholder.png",
  }));

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="space-y-1 pb-4 border-b border-zinc-100">
        <h1 className="text-2xl font-bold text-zinc-900 tracking-tight">
          علاقه‌مندی‌های من
        </h1>
        <p className="text-xs text-zinc-400">
          محصولات ذخیره‌شده شما برای دسترسی و خرید سریع‌تر ({safeItems.length.toLocaleString("fa-IR")} کالا)
        </p>
      </div>

      <WishlistGrid initialItems={safeItems} />
    </div>
  );
}