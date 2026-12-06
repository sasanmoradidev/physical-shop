import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";
import { hasPermission } from "@/lib/rbac";
import { OrderStatus } from "@prisma/client";

function hasStockDeducted(
  paymentCode: string | null | undefined,
  status: OrderStatus
): boolean {
  if (status === "CANCELLED") return false;
  if (paymentCode === "ONLINE" && status === "PENDING") return false;
  return true;
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const cookieStore = await cookies();
  const token = cookieStore.get("token")?.value;

  if (!token) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const payload = await verifyToken(token);
    if (!hasPermission(payload.role, "MANAGE_ORDERS")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const { id } = await params;

  if (!Object.values(OrderStatus).includes(body.status)) {
    return NextResponse.json({ error: "وضعیت سفارش نامعتبر است" }, { status: 400 });
  }

  const newStatus = body.status as OrderStatus;

  try {
    const updatedOrder = await prisma.$transaction(async (tx) => {
      const existingOrder = await tx.order.findUnique({
        where: { id },
        include: {
          items: true,
          paymentMethod: { select: { code: true } },
        },
      });

      if (!existingOrder) {
        throw new Error("NOT_FOUND");
      }

      if (existingOrder.status === newStatus) {
        return existingOrder;
      }

      const paymentCode = existingOrder.paymentMethod?.code;
      const hadDeducted = hasStockDeducted(paymentCode, existingOrder.status);
      const willDeduct = hasStockDeducted(paymentCode, newStatus);

      // قبلاً کسر شده بود ولی در وضعیت جدید نباید کسر باشد -> بازگشت به انبار
      if (hadDeducted && !willDeduct) {
        for (const item of existingOrder.items) {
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
      }

      // قبلاً کسر نشده بود ولی در وضعیت جدید باید کسر شود -> بررسی و کسر از انبار
      if (!hadDeducted && willDeduct) {
        for (const item of existingOrder.items) {
          if (item.variantId) {
            const vRes = await tx.productVariant.updateMany({
              where: { id: item.variantId, stock: { gte: item.quantity } },
              data: { stock: { decrement: item.quantity } },
            });
            if (vRes.count === 0) {
              throw new Error("موجودی انبار برای تغییر وضعیت این سفارش کافی نیست.");
            }
          }
          const pRes = await tx.product.updateMany({
            where: { id: item.productId, stock: { gte: item.quantity } },
            data: { stock: { decrement: item.quantity } },
          });
          if (pRes.count === 0) {
            throw new Error("موجودی انبار برای تغییر وضعیت این سفارش کافی نیست.");
          }
        }
      }

      return await tx.order.update({
        where: { id },
        data: {
          status: newStatus,
          ...(newStatus === "PAID"
            ? {
                paidAt: existingOrder.paidAt ?? new Date(),
                refId:
                  existingOrder.refId ||
                  existingOrder.receiptTrackingCode ||
                  null,
              }
            : {}),
        },
      });
    });

    return NextResponse.json(updatedOrder);
  } catch (error: unknown) {
    if (error instanceof Error && error.message === "NOT_FOUND") {
      return NextResponse.json({ error: "سفارش یافت نشد" }, { status: 404 });
    }
    const message = error instanceof Error ? error.message : "خطا در تغییر وضعیت";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}