import type { ProductSpecification } from "@/types/admin";

export function parseSpecifications(value: unknown): ProductSpecification[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.flatMap((item) => {
    if (!item || typeof item !== "object") {
      return [];
    }

    const record = item as Record<string, unknown>;
    const key = typeof record.key === "string" ? record.key.trim() : "";
    const specValue = typeof record.value === "string" ? record.value.trim() : "";

    if (!key && !specValue) {
      return [];
    }

    return [{ key, value: specValue }];
  });
}
