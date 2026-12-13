import Link from "next/link";
import { ArrowUpDown } from "lucide-react";

type Props = {
  searchParams: Record<string, string | undefined>;
  baseUrl?: string;
  totalProducts?: number;
};

const SORT_OPTIONS = [
  { value: "newest", label: "جدیدترین" },
  { value: "price_asc", label: "ارزان‌ترین" },
  { value: "price_desc", label: "گران‌ترین" },
] as const;

export function ProductSortBar({
  searchParams,
  baseUrl = "/products",
  totalProducts,
}: Props) {
  const activeSort = searchParams.sort || "newest";

  const getSortHref = (sortValue: string) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(searchParams)) {
      if (key === "page" || key === "sort" || !value) continue;
      params.set(key, value);
    }
    if (sortValue !== "newest") {
      params.set("sort", sortValue);
    }
    const query = params.toString();
    return query ? `${baseUrl}?${query}` : baseUrl;
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 flex-1">
      <div className="flex flex-wrap items-center gap-2 sm:gap-3">
        <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-500 ml-1">
          <ArrowUpDown className="h-4 w-4 text-zinc-400" />
          <span className="hidden sm:inline">مرتب‌سازی:</span>
        </div>

        <div className="flex flex-wrap items-center gap-1 sm:gap-2">
          {SORT_OPTIONS.map((option) => {
            const isActive = activeSort === option.value;
            return (
              <Link
                key={option.value}
                href={getSortHref(option.value)}
                className={`px-3 py-1.5 rounded-xl text-xs transition border ${
                  isActive
                    ? "bg-brand-soft text-brand border-brand/20 font-bold"
                    : "bg-transparent text-zinc-500 border-transparent hover:bg-zinc-50 hover:text-zinc-900 font-medium"
                }`}
              >
                {option.label}
              </Link>
            );
          })}
        </div>
      </div>

      {totalProducts !== undefined && (
        <span className="hidden sm:inline text-xs font-semibold text-zinc-400">
          {totalProducts.toLocaleString("fa-IR")} کالا
        </span>
      )}
    </div>
  );
}