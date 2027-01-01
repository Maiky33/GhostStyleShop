-- Recreate OrderStatus: fulfillment only (preparación until admin changes it)
ALTER TABLE "orders" ALTER COLUMN "status" DROP DEFAULT;

CREATE TYPE "OrderStatus_new" AS ENUM ('PREPARING', 'SHIPPED', 'DELIVERED', 'CANCELLED');

ALTER TABLE "orders"
  ALTER COLUMN "status" TYPE "OrderStatus_new"
  USING (
    CASE "status"::text
      WHEN 'SHIPPED' THEN 'SHIPPED'
      WHEN 'DELIVERED' THEN 'DELIVERED'
      WHEN 'CANCELLED' THEN 'CANCELLED'
      ELSE 'PREPARING'
    END::"OrderStatus_new"
  );

DROP TYPE "OrderStatus";

ALTER TYPE "OrderStatus_new" RENAME TO "OrderStatus";

ALTER TABLE "orders" ALTER COLUMN "status" SET DEFAULT 'PREPARING';

CREATE TYPE "PaymentStatus" AS ENUM ('PENDING', 'CONFIRMED', 'FAILED');

ALTER TABLE "orders"
  ADD COLUMN "order_number" VARCHAR(20),
  ADD COLUMN "payment_status" "PaymentStatus" NOT NULL DEFAULT 'PENDING',
  ADD COLUMN "payment_reference" VARCHAR(100),
  ADD COLUMN "payment_confirmed_at" TIMESTAMPTZ(6),
  ADD COLUMN "customer_name" VARCHAR(150) NOT NULL DEFAULT '',
  ADD COLUMN "customer_email" VARCHAR(255) NOT NULL DEFAULT '',
  ADD COLUMN "customer_phone" VARCHAR(20);

UPDATE "orders" AS o
SET
  "order_number" = 'GS-LEGACY-' || UPPER(SUBSTRING(o."id"::text, 1, 8)),
  "customer_email" = COALESCE(u."email", ''),
  "customer_name" = TRIM(BOTH FROM COALESCE(u."first_name", '') || ' ' || COALESCE(u."last_name", '')),
  "customer_phone" = u."phone"
FROM "users" AS u
WHERE u."id" = o."user_id";

UPDATE "orders"
SET "order_number" = 'GS-LEGACY-' || UPPER(SUBSTRING("id"::text, 1, 8))
WHERE "order_number" IS NULL;

UPDATE "orders"
SET "payment_method" = CASE
  WHEN "payment_method" ILIKE '%pse%' OR "payment_method" ILIKE '%transfer%' THEN 'pse'
  ELSE 'card'
END;

ALTER TABLE "orders" ALTER COLUMN "payment_method" TYPE VARCHAR(20);

ALTER TABLE "orders" ALTER COLUMN "order_number" SET NOT NULL;
ALTER TABLE "orders" ALTER COLUMN "customer_name" DROP DEFAULT;
ALTER TABLE "orders" ALTER COLUMN "customer_email" DROP DEFAULT;

CREATE UNIQUE INDEX "orders_order_number_key" ON "orders"("order_number");
CREATE INDEX "orders_user_id_created_at_idx" ON "orders"("user_id", "created_at");
