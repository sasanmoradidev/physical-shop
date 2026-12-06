import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { Authority, Status } = await req.json();

    if (!Authority) {
      return NextResponse.json({ error: "Payment failed" }, { status: 400 });
    }

    const order = await prisma.order.findFirst({
      where: { authority: Authority },
      include: {
        paymentMethod: true,
        items: true,
      },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    if (order.status === "PAID") {
      return NextResponse.json({ ok: true, message: "Order already paid" });
    }

    // اگر کاربر در صفحه درگاه «انصراف» زد یا پرداخت ناموفق بود -> سفارش فوری لغو می‌شود
    if (Status !== "OK") {
      await prisma.order.updateMany({
        where: { id: order.id, status: "PENDING" },
        data: { status: "CANCELLED" },
      });
      return NextResponse.json({ error: "Payment cancelled" }, { status: 400 });
    }

    if (order.status !== "PENDING") {
      return NextResponse.json({ error: "Order is not payable" }, { status: 400 });
    }

    // ۱. کسر اتمیک موجودی قبل از تایید نهایی با زرین‌پال (جلوگیری از فروش بیش از موجودی و جلوگیری از درخواست تکراری هم‌زمان)
    let stockReserved = false;
    try {
      await prisma.$transaction(async (tx) => {
        const claimed = await tx.order.updateMany({
          where: { id: order.id, status: "PENDING" },
          data: { status: "AWAITING_VERIFICATION" },
        });

        if (claimed.count === 0) {
          throw new Error("ALREADY_PROCESSED");
        }

        for (const item of order.items) {
          if (item.variantId) {
            const vRes = await tx.productVariant.updateMany({
              where: { id: item.variantId, stock: { gte: item.quantity } },
              data: { stock: { decrement: item.quantity } },
            });
            if (vRes.count === 0) {
              throw new Error("OUT_OF_STOCK");
            }
          }

          const pRes = await tx.product.updateMany({
            where: { id: item.productId, stock: { gte: item.quantity } },
            data: { stock: { decrement: item.quantity } },
          });
          if (pRes.count === 0) {
            throw new Error("OUT_OF_STOCK");
          }
        }
      });
      stockReserved = true;
    } catch (err) {
      if (err instanceof Error && err.message === "ALREADY_PROCESSED") {
        const latest = await prisma.order.findUnique({ where: { id: order.id } });
        if (latest?.status === "PAID") {
          return NextResponse.json({ ok: true, message: "Order already paid" });
        }
        return NextResponse.json({ error: "Order is already being processed" }, { status: 400 });
      }

      // موجودی در حین پرداخت تمام شده -> سفارش لغو و verify زرین‌پال صدا زده نمی‌شود (مبلغ خودکار به حساب مشتری برمی‌گردد)
      await prisma.order.updateMany({
        where: { id: order.id, status: "PENDING" },
        data: { status: "CANCELLED" },
      });

      return NextResponse.json(
        {
          error:
            "متاسفانه موجودی کالا در حین پرداخت به اتمام رسید. مبلغ کسرشده به صورت خودکار به حساب شما بازگردانده می‌شود.",
        },
        { status: 400 }
      );
    }

    // ۲. تایید نهایی تراکنش با درگاه زرین‌پال
    const activeMerchantId =
      order.paymentMethod?.merchantId || process.env.ZARINPAL_MERCHANT_ID;

    let verified = false;
    let refId = "";

    try {
      const response = await fetch(
        "https://sandbox.zarinpal.com/pg/v4/payment/verify.json",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            merchant_id: activeMerchantId,
            authority: Authority,
            amount: Number(order.totalPrice), // ⚠️ موقع اتصال درگاه واقعی، واحد ریال/تومان چک شود
          }),
        }
      );

      if (response.ok) {
        const data = await response.json();
        const code = data?.data?.code;
        if (code === 100 || code === 101) {
          verified = true;
          refId = String(data.data.ref_id || "");
        }
      }
    } catch (gatewayError) {
      console.error("Gateway verify error:", gatewayError);
    }

    if (verified) {
      await prisma.order.update({
        where: { id: order.id },
        data: {
          status: "PAID",
          refId,
          paidAt: new Date(),
        },
      });
      return NextResponse.json({ ok: true });
    }

    // اگر تایید درگاه ناموفق بود -> موجودی کسرشده برگردانده و سفارش لغو شود
    if (stockReserved) {
      await prisma.$transaction(async (tx) => {
        await tx.order.update({
          where: { id: order.id },
          data: { status: "CANCELLED" },
        });
        for (const item of order.items) {
          if (item.variantId) {
            await tx.productVariant.updateMany({
              where: { id: item.variantId },
              data: { stock: { increment: item.quantity } },
            });
          }
          await tx.product.updateMany({
            where: { id: item.productId },
            data: { stock: { increment: item.quantity } },
          });
        }
      });
    }

    return NextResponse.json({ error: "Verification failed" }, { status: 400 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Server Error" }, { status: 500 });
  }
}