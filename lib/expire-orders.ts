import "server-only";
import { prisma } from "@/lib/prisma";

const ONLINE_ORDER_TIMEOUT_MS = 15 * 60 * 1000; // ۱۵ دقیقه

/**
 * سفارش‌های آنلاین (ONLINE) که بیش از ۱۵ دقیقه در وضعیت PENDING رها شده‌اند
 * (مثل بستن تب بانک یا زدن دکمه Back) به صورت خودکار لغو می‌شوند.
 * چون در مدل ۱ برای سفارش آنلاینِ PENDING موجودی کم نشده، نیازی به دستکاری انبار نیست.
 */
export async function expireStaleOnlineOrders(userId?: string) {
  const cutoff = new Date(Date.now() - ONLINE_ORDER_TIMEOUT_MS);

  await prisma.order.updateMany({
    where: {
      status: "PENDING",
      createdAt: { lt: cutoff },
      paymentMethod: { code: "ONLINE" },
      ...(userId ? { userId } : {}),
    },
    data: { status: "CANCELLED" },
  });
}