import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requirePagePermission } from "@/lib/rbac-server";
import ProductForm from "@/components/admin/product-form";
import { serializeProduct } from "@/lib/mappers/product.mapper";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ArrowRight, ShoppingBag } from "lucide-react";

type Props = {
  params: Promise<{
    id: string;
  }>;
};

export default async function EditProductPage({ params }: Props) {
  await requirePagePermission("MANAGE_PRODUCTS");
  const { id } = await params;

  const product = await prisma.product.findUnique({
    where: { id },
    include: {
      images: { orderBy: { order: "asc" } },
      variants: true,
      specifications: { orderBy: { order: "asc" } },
    },
  });

  if (!product) {
    notFound();
  }

  const safeProduct = serializeProduct(product);

  const [categories, brands] = await Promise.all([
    prisma.category.findMany({ orderBy: { name: "asc" } }),
    prisma.brand.findMany({ orderBy: { name: "asc" } }),
  ]);

  return (
    <div className="container max-w-5xl mx-auto py-8 px-4 space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-zinc-100">
        <div className="flex items-center gap-3.5">
          <div className="p-3 bg-zinc-50 border border-zinc-100 rounded-2xl text-zinc-700 shadow-sm">
            <ShoppingBag className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-zinc-900 tracking-tight">ویرایش محصول</h1>
            <p className="text-xs text-zinc-400 mt-1">تغییرات قیمت، موجودی، تنوع‌ها و مشخصات محصول را ذخیره کنید.</p>
          </div>
        </div>

        <Button variant="outline" size="sm" asChild className="w-fit rounded-xl border-zinc-200 text-zinc-700 h-9 px-4">
          <Link href="/admin/products" className="flex items-center gap-2 text-xs font-semibold">
            <ArrowRight className="h-4 w-4" />
            <span>بازگشت به محصولات</span>
          </Link>
        </Button>
      </div>

      <ProductForm categories={categories} brands={brands} product={safeProduct} />
    </div>
  );
}