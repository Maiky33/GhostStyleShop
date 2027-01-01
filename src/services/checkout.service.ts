import { AuthError } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { MAX_USER_ADDRESSES } from "@/lib/validations/account";
import type { CheckoutInput } from "@/lib/validations/checkout";
import {
  isWompiEnabled,
  wompiAmountInCents,
  wompiIntegritySignature,
  wompiPublicKey,
} from "@/lib/wompi";
import { getCartSnapshot } from "@/services/cart.service";
import { nextOrderNumber } from "@/services/order.service";
import type { PlaceOrderResult } from "@/types/order";

export async function placeOrder(
  user: { id: string; email: string },
  input: CheckoutInput,
): Promise<PlaceOrderResult> {
  const snapshot = await getCartSnapshot(user.id);

  if (snapshot.items.length === 0) {
    throw new AuthError("Tu carrito está vacío", 409);
  }

  if (input.saveAddress) {
    const count = await prisma.userAddress.count({ where: { userId: user.id } });

    if (count < MAX_USER_ADDRESSES) {
      const hasDefault = await prisma.userAddress.findFirst({
        where: { userId: user.id, isDefault: true },
        select: { id: true },
      });

      await prisma.userAddress.create({
        data: {
          userId: user.id,
          label: "Envío",
          recipientName: input.recipientName,
          phone: input.phone,
          street: input.street,
          city: input.city,
          region: input.region,
          postalCode: input.postalCode?.trim() ? input.postalCode.trim() : null,
          isDefault: !hasDefault,
        },
      });
    }
  }

  const shippingAddress = [
    input.recipientName,
    input.phone,
    input.street,
    `${input.city}, ${input.region}`,
    input.postalCode?.trim() || null,
  ]
    .filter(Boolean)
    .join(" · ");

  const created = await prisma.$transaction(async (tx) => {
    const orderNumber = await nextOrderNumber(tx);

    const order = await tx.order.create({
      data: {
        userId: user.id,
        orderNumber,
        status: "PREPARING",
        paymentStatus: "PENDING",
        paymentMethod: input.paymentMethod,
        total: snapshot.total,
        shippingAddress,
        customerName: input.recipientName,
        customerEmail: user.email,
        customerPhone: input.phone,
        items: {
          create: snapshot.items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            subtotal: item.unitPrice * item.quantity,
            size: item.size,
            color: item.color,
          })),
        },
      },
      select: { orderNumber: true, total: true, paymentMethod: true },
    });

    await tx.cartItem.deleteMany({
      where: { cart: { userId: user.id } },
    });

    return order;
  });

  const amountInCents = wompiAmountInCents(Number(created.total));
  const integrity = wompiIntegritySignature({
    reference: created.orderNumber,
    amountInCents,
  });

  return {
    orderNumber: created.orderNumber,
    wompi:
      isWompiEnabled() && integrity
        ? {
            publicKey: wompiPublicKey(),
            amountInCents,
            currency: "COP",
            reference: created.orderNumber,
            integrity,
            paymentMethod: created.paymentMethod === "pse" ? "PSE" : "CARD",
          }
        : null,
  };
}

export async function applyWompiTransaction(input: {
  reference: string;
  transactionId: string;
  status: string;
}) {
  const paymentStatus =
    input.status === "APPROVED"
      ? "CONFIRMED"
      : input.status === "DECLINED" || input.status === "ERROR" || input.status === "VOIDED"
        ? "FAILED"
        : null;

  if (!paymentStatus) {
    return;
  }

  await prisma.order.updateMany({
    where: {
      orderNumber: input.reference,
      paymentStatus: { not: "CONFIRMED" },
    },
    data: {
      paymentStatus,
      paymentReference: input.transactionId,
      paymentConfirmedAt: paymentStatus === "CONFIRMED" ? new Date() : null,
    },
  });
}
