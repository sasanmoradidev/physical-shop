import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

class OutOfStockError extends Error {
  constructor(public itemTitle: string) {
    super("OUT_OF_STOCK");
  }
}

export async function POST(req: Request) {
  try {
    const { Authority, Status } = await req.json();

    if (!Authority) {
      return NextResponse.json(
        { ok: false, reason: "INVALID", error: "شناسه تراکنش نامعتبر است." },
        { status: 400 }
      );
    }

    const order = await prisma.order.findFirst({
      where: { authority: Authority },
      include: {
        paymentMethod: true,
        items: {
          include: {
            product: { select: { title: true } },
            variant: { select: { name: true } },
          },
        },
      },
    });

    if (!order) {
      return NextResponse.json(
        { ok: false, reason: "NOT_FOUND", error: "سفارش مورد نظر یافت نشد." },
        { status: 404 }
      );
    }

    if (order.status === "PAID") {
      return NextResponse.json({
        ok: true,
        refId: order.refId || undefined,
        message: "Order already paid",
      });
    }

    // اگر کاربر در صفحه درگاه «انصراف» زد -> سفارش فوری لغو می‌شود
    if (Status !== "OK") {
      await prisma.order.updateMany({
        where: { id: order.id, status: "PENDING" },
        data: { status: "CANCELLED" },
      });
      return NextResponse.json(
        {
          ok: false,
          reason: "CANCELLED",
          error:
            "تراکنش در درگاه بانکی توسط شما لغو شد و هیچ مبلغی از حساب شما کسر نشده است.",
        },
        { status: 400 }
      );
    }

    if (order.status !== "PENDING") {
      return NextResponse.json(
        {
          ok: false,
          reason: "NOT_PAYABLE",
          error:
            "این سفارش قبلاً لغو شده یا مهلت پرداخت آن به پایان رسیده است. در صورت کسر مبلغ از حساب شما، وجه به صورت خودکار به حسابتان بازگردانده می‌شود.",
        },
        { status: 400 }
      );
    }

    // ۱. بررسی و کسر اتمیک موجودی انبار قبل از تایید تراکنش با زرین‌پال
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
          const itemTitle = item.variant
            ? `${item.product.title} (${item.variant.name})`
            : item.product.title;

          if (item.variantId) {
            const vRes = await tx.productVariant.updateMany({
              where: { id: item.variantId, stock: { gte: item.quantity } },
              data: { stock: { decrement: item.quantity } },
            });
            if (vRes.count === 0) {
              throw new OutOfStockError(itemTitle);
            }
          }

          const pRes = await tx.product.updateMany({
            where: {
              id: item.productId,
              isActive: true,
              stock: { gte: item.quantity },
            },
            data: { stock: { decrement: item.quantity } },
          });
          if (pRes.count === 0) {
            throw new OutOfStockError(itemTitle);
          }
        }
      });
      stockReserved = true;
    } catch (err) {
      if (err instanceof Error && err.message === "ALREADY_PROCESSED") {
        const latest = await prisma.order.findUnique({ where: { id: order.id } });
        if (latest?.status === "PAID") {
          return NextResponse.json({
            ok: true,
            refId: latest.refId || undefined,
            message: "Order already paid",
          });
        }
        return NextResponse.json(
          {
            ok: false,
            reason: "ALREADY_PROCESSED",
            error: "این تراکنش در حال بررسی است.",
          },
          { status: 400 }
        );
      }

      // موجودی کالا کافی نبود -> سفارش لغو می‌شود و verify زرین‌پال صدا زده نمی‌شود تا مبلغ به حساب مشتری برگردد
      await prisma.order.updateMany({
        where: { id: order.id, status: "PENDING" },
        data: { status: "CANCELLED" },
      });

      const itemTitle = err instanceof OutOfStockError ? err.itemTitle : "";

      return NextResponse.json(
        {
          ok: false,
          reason: "OUT_OF_STOCK",
          itemTitle,
          error: itemTitle
            ? `متأسفانه موجودی کالای «${itemTitle}» کافی نبوده و خرید شما انجام نشد. در صورت کسر مبلغ، وجه پرداختی به صورت خودکار به حساب شما بازگردانده می‌شود.`
            : "متأسفانه موجودی کالا کافی نبوده و خرید شما انجام نشد. در صورت کسر مبلغ، وجه پرداختی به صورت خودکار به حساب شما بازگردانده می‌شود.",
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
      return NextResponse.json({ ok: true, refId });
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

    return NextResponse.json(
      {
        ok: false,
        reason: "GATEWAY_FAILED",
        error:
          "تایید پرداخت با درگاه بانکی ناموفق بود و خرید انجام نشد. در صورت کسر مبلغ، وجه پرداختی به صورت خودکار به حساب شما بازگردانده می‌شود.",
      },
      { status: 400 }
    );
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      {
        ok: false,
        reason: "SERVER_ERROR",
        error:
          "خطایی در بررسی پرداخت رخ داد. در صورت کسر مبلغ، وجه به صورت خودکار به حساب شما بازگردانده می‌شود.",
      },
      { status: 500 }
    );
  }
}