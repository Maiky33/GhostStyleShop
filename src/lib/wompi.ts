import { createHash } from "node:crypto";

export function isWompiEnabled() {
  return Boolean(
    process.env.NEXT_PUBLIC_WOMPI_PUBLIC_KEY?.trim() &&
      process.env.WOMPI_INTEGRITY_SECRET?.trim(),
  );
}

export function wompiPublicKey() {
  return process.env.NEXT_PUBLIC_WOMPI_PUBLIC_KEY?.trim() ?? "";
}

export function wompiAmountInCents(totalCop: number) {
  return Math.round(totalCop * 100);
}

export function wompiIntegritySignature(input: {
  reference: string;
  amountInCents: number;
  currency?: string;
}) {
  const secret = process.env.WOMPI_INTEGRITY_SECRET?.trim();

  if (!secret) {
    return null;
  }

  const currency = input.currency ?? "COP";
  const raw = `${input.reference}${input.amountInCents}${currency}${secret}`;

  return createHash("sha256").update(raw).digest("hex");
}

function nestedValue(source: unknown, path: string) {
  return path.split(".").reduce<unknown>((current, key) => {
    if (current && typeof current === "object" && key in current) {
      return (current as Record<string, unknown>)[key];
    }

    return undefined;
  }, source);
}

export function verifyWompiEventSignature(event: {
  data?: unknown;
  timestamp?: number;
  signature?: { checksum?: string; properties?: string[] };
}) {
  const secret = process.env.WOMPI_EVENTS_SECRET?.trim();
  const checksum = event.signature?.checksum;
  const properties = event.signature?.properties;
  const timestamp = event.timestamp;

  if (!secret || !checksum || !properties || typeof timestamp !== "number") {
    return false;
  }

  const concatenated =
    properties.map((property) => String(nestedValue(event.data, property) ?? "")).join("") +
    String(timestamp) +
    secret;

  const expected = createHash("sha256").update(concatenated).digest("hex");

  return expected === checksum;
}
