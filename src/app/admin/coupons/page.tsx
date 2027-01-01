import { CouponsManager } from "@/components/admin/coupons-manager";
import { listAdminCoupons } from "@/services/admin-coupon.service";

export default async function AdminCouponsPage() {
  const initial = await listAdminCoupons({ page: 1 });

  return <CouponsManager initial={initial} />;
}
