import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

type Props = {
  currentPage: number;
  totalPages: number;
  baseUrl: string;
  searchParams: Record<string, string | undefined>;
};

export function ProductPagination({
  currentPage,
  totalPages,
  baseUrl,
  searchParams,
}: Props) {
  if (totalPages <= 1) return null;

  const getPageLink = (pageNumber: number) => {
    const params = new URLSearchParams();
    params.set("page", String(pageNumber));
    for (const [key, value] of Object.entries(searchParams)) {
      if (key === "page" || !value) continue;
      params.set(key, value);
    }
    return `${baseUrl}?${params.toString()}`;
  };

  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);

  return (
    <div className="flex items-center justify-center gap-2 mt-10">
      <Button
        variant="outline"
        size="icon"
        disabled={currentPage <= 1}
        asChild={currentPage > 1}
        className="rounded-xl h-9 w-9 border-zinc-200"
      >
        {currentPage > 1 ? (
          <Link href={getPageLink(currentPage - 1)}>
            <ChevronRight className="h-4 w-4" />
          </Link>
        ) : (
          <ChevronRight className="h-4 w-4" />
        )}
      </Button>

      {pages.map((pageNumber) => {
        const isActive = pageNumber === currentPage;
        return (
          <Button
            key={pageNumber}
            variant={isActive ? "default" : "outline"}
            size="sm"
            asChild={!isActive}
            className={`h-9 w-9 rounded-xl font-bold text-xs ${
              isActive
                ? "bg-blue-600 text-white shadow-sm"
                : "border-zinc-200 text-zinc-600 hover:bg-zinc-50"
            }`}
          >
            {!isActive ? (
              <Link href={getPageLink(pageNumber)}>
                {pageNumber.toLocaleString("fa-IR")}
              </Link>
            ) : (
              <span>{pageNumber.toLocaleString("fa-IR")}</span>
            )}
          </Button>
        );
      })}

      <Button
        variant="outline"
        size="icon"
        disabled={currentPage >= totalPages}
        asChild={currentPage < totalPages}
        className="rounded-xl h-9 w-9 border-zinc-200"
      >
        {currentPage < totalPages ? (
          <Link href={getPageLink(currentPage + 1)}>
            <ChevronLeft className="h-4 w-4" />
          </Link>
        ) : (
          <ChevronLeft className="h-4 w-4" />
        )}
      </Button>
    </div>
  );
}