import { DARK_STORES, SEED_COUPONS } from '../data/seed';
import type {
  BillBreakdown,
  CartItem,
  Coupon,
  DarkStore,
  OrderStatus,
  Product,
} from '../types/domain';

export function formatINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function calculateDiscountPercent(mrp: number, offerPrice: number): number {
  if (mrp <= 0 || offerPrice >= mrp) return 0;
  return Math.round(((mrp - offerPrice) / mrp) * 100);
}

export function resolveDarkStoreByPin(
  pinCode: string,
  stores: DarkStore[] = DARK_STORES
): DarkStore | null {
  const normalized = pinCode.trim();
  if (!/^\d{6}$/.test(normalized)) return null;
  return stores.find((store) => store.pinCodes.includes(normalized)) ?? null;
}

export function validateCoupon(
  code: string | null,
  itemOfferTotal: number
): { valid: boolean; coupon?: Coupon; discount: number; reason?: string } {
  if (!code) return { valid: false, discount: 0 };
  const normalized = code.trim().toUpperCase();
  const coupon = SEED_COUPONS.find((c) => c.code === normalized);
  if (!coupon) {
    return { valid: false, discount: 0, reason: 'Invalid coupon code' };
  }
  if (itemOfferTotal < coupon.minOrderValue) {
    return {
      valid: false,
      coupon,
      discount: 0,
      reason: `Add ${formatINR(coupon.minOrderValue - itemOfferTotal)} more to apply ${coupon.code}`,
    };
  }
  let discount =
    coupon.type === 'flat'
      ? coupon.value
      : Math.round((itemOfferTotal * coupon.value) / 100);
  if (coupon.maxDiscount !== undefined) {
    discount = Math.min(discount, coupon.maxDiscount);
  }
  discount = Math.min(discount, itemOfferTotal);
  return { valid: true, coupon, discount };
}

export function calculateBill(
  cartItems: CartItem[],
  products: Product[],
  darkStore: DarkStore | null,
  couponCode: string | null
): BillBreakdown {
  let itemMrpTotal = 0;
  let itemOfferTotal = 0;

  for (const item of cartItems) {
    const product = products.find((p) => p.id === item.productId);
    const variant = product?.variants.find((v) => v.id === item.variantId);
    if (!variant) continue;
    itemMrpTotal += variant.mrp * item.quantity;
    itemOfferTotal += variant.offerPrice * item.quantity;
  }

  const productSavings = Math.max(0, itemMrpTotal - itemOfferTotal);
  const freeDeliveryThreshold = darkStore?.freeDeliveryThreshold ?? 199;
  const amountForFreeDelivery =
    itemOfferTotal >= freeDeliveryThreshold
      ? 0
      : Math.max(0, freeDeliveryThreshold - itemOfferTotal);

  const deliveryFee =
    cartItems.length === 0 || itemOfferTotal >= freeDeliveryThreshold
      ? 0
      : darkStore?.deliveryFee ?? 25;

  const handlingFee = cartItems.length === 0 ? 0 : darkStore?.handlingFee ?? 5;

  const couponCheck = validateCoupon(couponCode, itemOfferTotal);
  const couponDiscount = couponCheck.valid ? couponCheck.discount : 0;
  const appliedCode = couponCheck.valid ? couponCheck.coupon?.code ?? null : null;

  const grandTotal = Math.max(
    0,
    itemOfferTotal + deliveryFee + handlingFee - couponDiscount
  );

  const deliverySaved =
    cartItems.length > 0 && deliveryFee === 0 ? darkStore?.deliveryFee ?? 0 : 0;
  const totalSavings = productSavings + couponDiscount + deliverySaved;

  return {
    itemMrpTotal,
    itemOfferTotal,
    productSavings,
    deliveryFee,
    handlingFee,
    couponCode: appliedCode,
    couponDiscount,
    totalSavings,
    grandTotal,
    amountForFreeDelivery,
    freeDeliveryThreshold,
  };
}

export const ORDER_STATUS_SEQUENCE: OrderStatus[] = [
  'Placed',
  'Packed',
  'Out for Delivery',
  'Delivered',
];

export function getNextOrderStatus(current: OrderStatus): OrderStatus | null {
  const idx = ORDER_STATUS_SEQUENCE.indexOf(current);
  if (idx === -1 || idx >= ORDER_STATUS_SEQUENCE.length - 1) return null;
  return ORDER_STATUS_SEQUENCE[idx + 1];
}

export function getStatusStageNote(status: OrderStatus, darkStoreName: string): string {
  switch (status) {
    case 'Placed':
      return `Order confirmed at ${darkStoreName}`;
    case 'Packed':
      return 'Items picked & sealed in insulated delivery bag';
    case 'Out for Delivery':
      return 'Delivery partner is on the way to your doorstep';
    case 'Delivered':
      return 'Order delivered safely at doorstep';
  }
}
