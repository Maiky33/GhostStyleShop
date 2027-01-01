ALTER TABLE "cart_items" ADD COLUMN "size" VARCHAR(20) NOT NULL DEFAULT 'M';
ALTER TABLE "cart_items" ADD COLUMN "color" VARCHAR(40) NOT NULL DEFAULT 'Negro';

DROP INDEX "uq_cart_items_cart_product";

CREATE UNIQUE INDEX "uq_cart_items_cart_product_variant" ON "cart_items"("cart_id", "product_id", "size", "color");

ALTER TABLE "order_items" ADD COLUMN "size" VARCHAR(20);
ALTER TABLE "order_items" ADD COLUMN "color" VARCHAR(40);
