import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requirePagePermission } from "@/lib/rbac-server";
import ProductForm from "@/components/admin/product-form";
import { Button } from "@/components/ui/button";
import { ArrowRight, ShoppingBag } from "lucide-react";

export default async function NewProductPage() {
  await requirePagePermission("MANAGE_PRODUCTS");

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
            <h1 className="text-2xl font-bold text-zinc-900 tracking-tight">ایجاد محصول جدید</h1>
            <p className="text-xs text-zinc-400 mt-1">اطلاعات، تنوع‌ها، مشخصات و تصاویر محصول جدید را ثبت کنید.</p>
          </div>
        </div>

        <Button variant="outline" size="sm" asChild className="w-fit rounded-xl border-zinc-200 text-zinc-700 h-9 px-4">
          <Link href="/admin/products" className="flex items-center gap-2 text-xs font-semibold">
            <ArrowRight className="h-4 w-4" />
            <span>بازگشت به محصولات</span>
          </Link>
        </Button>
      </div>

      <ProductForm categories={categories} brands={brands} />
    </div>
  );
}