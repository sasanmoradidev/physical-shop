import { redirect } from "next/navigation";
import { ClearCart } from "@/components/cart/clear-cart";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ShoppingBag,
  ArrowLeft,
} from "lucide-react";

type Props = {
  searchParams: Promise<{
    Authority?: string;
    Status?: string;
  }>;
};

type VerifyResponse = {
  ok?: boolean;
  refId?: string;
  reason?: string;
  itemTitle?: string;
  error?: string;
};

export default async function PaymentCallbackPage({ searchParams }: Props) {
  const { Authority, Status } = await searchParams;

  if (!Authority) {
    redirect("/");
  }

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  const response = await fetch(`${baseUrl}/api/payment/verify`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ Authority, Status }),
    cache: "no-store",
  });

  const data: VerifyResponse = await response.json().catch(() => ({}));
  const isSuccess = response.ok && data.ok === true;

  const isOutOfStock = data.reason === "OUT_OF_STOCK";
  const isCancelledByUser = data.reason === "CANCELLED" || Status !== "OK";

  return (
    <div className="container mx-auto px-4 py-20 max-w-lg animate-fade-in">
      {isSuccess ? (
        <Card className="border-zinc-100 shadow-md rounded-3xl overflow-hidden bg-white text-center">
          <CardContent className="p-8 sm:p-10 flex flex-col items-center justify-center space-y-6">
            <ClearCart />

            <div className="h-20 w-20 rounded-full bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center text-3xl shadow-inner">
              <CheckCircle2 className="h-10 w-10 animate-bounce" />
            </div>

            <div className="space-y-2">
              <h1 className="text-2xl font-bold text-zinc-950">
                پرداخت با موفقیت انجام شد
              </h1>
              <p className="text-xs text-zinc-400 leading-relaxed">
                تراکنش شما با موفقیت تایید شد و سفارش شما ثبت گردید. به زودی فرآیند آماده‌سازی و ارسال مرسوله آغاز خواهد شد.
              </p>
            </div>

            <div className="w-full bg-zinc-50 border border-zinc-100/80 p-4 rounded-2xl flex items-center justify-between text-xs">
              <span className="text-zinc-400">
                {data.refId ? "کد رهگیری پرداخت (RefID):" : "شناسه تراکنش (Authority):"}
              </span>
              <span className="font-mono font-bold text-zinc-800 tracking-tight select-all">
                {data.refId || Authority.slice(-10).toUpperCase()}
              </span>
            </div>

            <div className="w-full flex flex-col sm:flex-row gap-3 pt-4 border-t border-zinc-100">
              <Button
                asChild
                className="w-full sm:flex-1 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm sm:text-xs h-12 flex items-center justify-center gap-2"
              >
                <Link href="/profile/orders">
                  <ShoppingBag className="h-4 w-4" />
                  <span>مشاهده سفارش‌های من</span>
                </Link>
              </Button>

              <Button
                variant="outline"
                asChild
                className="w-full sm:flex-1 rounded-xl border-zinc-200 text-zinc-700 font-bold text-sm sm:text-xs h-12 flex items-center justify-center gap-2"
              >
                <Link href="/">
                  <span>بازگشت به سایت</span>
                  <ArrowLeft className="h-4 w-4" />
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : isOutOfStock ? (
        <Card className="border-amber-100 shadow-md rounded-3xl overflow-hidden bg-white text-center">
          <CardContent className="p-8 sm:p-10 flex flex-col items-center justify-center space-y-6">
            <div className="h-20 w-20 rounded-full bg-amber-50 border border-amber-100 text-amber-600 flex items-center justify-center shadow-inner">
              <AlertTriangle className="h-10 w-10" />
            </div>

            <div className="space-y-2.5">
              <h1 className="text-2xl font-bold text-amber-700">
                خرید انجام نشد (عدم موجودی کافی)
              </h1>
              <p className="text-xs text-zinc-600 leading-relaxed">
                {data.error ||
                  "متأسفانه موجودی کالای انتخابی شما در حین پرداخت به اتمام رسید و سفارش ثبت نشد."}
              </p>
            </div>

            <div className="w-full bg-amber-50/70 border border-amber-200/70 p-4 rounded-2xl text-right space-y-1.5">
              <p className="text-xs font-bold text-amber-900">
                وضعیت مبلغ پرداختی شما:
              </p>
              <p className="text-[11px] text-amber-800 leading-relaxed">
                به دلیل تایید نشدن خرید، هیچ وجهی از طرف فروشگاه برداشت نشده است. در صورتی که مبلغی از حساب بانکی شما کسر شده باشد، به صورت خودکار طی چند دقیقه تا حداکثر ۷۲ ساعت به حساب شما بازگردانده می‌شود.
              </p>
            </div>

            <div className="w-full bg-zinc-50 border border-zinc-100/80 p-4 rounded-2xl flex items-center justify-between text-xs">
              <span className="text-zinc-400">شناسه تراکنش (Authority):</span>
              <span className="font-mono font-bold text-zinc-800 tracking-tight select-all">
                {Authority.slice(-10).toUpperCase()}
              </span>
            </div>

            <div className="w-full flex flex-col sm:flex-row gap-3 pt-4 border-t border-zinc-100">
              <Button
                asChild
                className="w-full sm:flex-1 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white font-bold text-sm sm:text-xs h-12 flex items-center justify-center gap-2"
              >
                <Link href="/cart">
                  <span>بازگشت به سبد خرید</span>
                  <ArrowLeft className="h-4 w-4" />
                </Link>
              </Button>

              <Button
                variant="outline"
                asChild
                className="w-full sm:flex-1 rounded-xl border-zinc-200 text-zinc-700 font-bold text-sm sm:text-xs h-12 flex items-center justify-center"
              >
                <Link href="/profile/orders">
                  <span>مشاهده سفارش‌های من</span>
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card className="border-zinc-100 shadow-md rounded-3xl overflow-hidden bg-white text-center">
          <CardContent className="p-8 sm:p-10 flex flex-col items-center justify-center space-y-6">
            <div className="h-20 w-20 rounded-full bg-red-50 border border-red-100 text-red-600 flex items-center justify-center text-3xl shadow-inner animate-pulse">
              <XCircle className="h-10 w-10" />
            </div>

            <div className="space-y-2">
              <h1 className="text-2xl font-bold text-red-600">
                {isCancelledByUser ? "پرداخت لغو شد" : "پرداخت ناموفق بود!"}
              </h1>
              <p className="text-xs text-zinc-500 leading-relaxed">
                {data.error ||
                  (isCancelledByUser
                    ? "تراکنش توسط شما لغو شد و سفارش ثبت نگردید. هیچ مبلغی از حساب شما کسر نشده است."
                    : "خطایی در تایید تراکنش با درگاه پرداخت رخ داده است. در صورت کسر مبلغ، وجه پرداختی به صورت خودکار به حساب شما بازگردانده می‌شود.")}
              </p>
            </div>

            {!isCancelledByUser && (
              <div className="w-full bg-zinc-50 border border-zinc-100/80 p-4 rounded-2xl flex items-center justify-between text-xs">
                <span className="text-zinc-400">شناسه تراکنش (Authority):</span>
                <span className="font-mono font-bold text-zinc-800 tracking-tight select-all">
                  {Authority.slice(-10).toUpperCase()}
                </span>
              </div>
            )}

            <div className="w-full flex flex-col sm:flex-row gap-3 pt-4 border-t border-zinc-100">
              <Button
                asChild
                className="w-full sm:flex-1 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white font-bold text-sm sm:text-xs h-12 flex items-center justify-center"
              >
                <Link href="/profile/orders">
                  <span>پیگیری در سفارش‌های من</span>
                </Link>
              </Button>

              <Button
                variant="outline"
                asChild
                className="w-full sm:flex-1 rounded-xl border-zinc-200 text-zinc-700 font-bold text-sm sm:text-xs h-12 flex items-center justify-center gap-2"
              >
                <Link href="/cart">
                  <span>بازگشت به سبد خرید</span>
                  <ArrowLeft className="h-4 w-4" />
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}