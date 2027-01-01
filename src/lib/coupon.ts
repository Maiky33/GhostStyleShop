export type CouponQuote = {
  code: string;
  discount: number;
  type: "PERCENT" | "FIXED";
  value: number;
};

export function couponDiscount(input: {
  type: "PERCENT" | "FIXED";
  value: number;
  subtotal: number;
}) {
  if (input.subtotal <= 0) {
    return 0;
  }

  const amount =
    input.type === "PERCENT"
      ? Math.round((input.subtotal * input.value) / 100)
      : Math.round(input.value);

  return Math.max(0, Math.min(amount, input.subtotal));
}

export function checkoutTotal(subtotal: number, shipping: number, discount: number) {
  return Math.max(0, subtotal - discount) + shipping;
}
