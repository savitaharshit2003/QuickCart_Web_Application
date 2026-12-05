export interface DarkStore {
  id: string;
  name: string;
  zoneLabel: string;
  city: string;
  pinCodes: string[];
  etaMinutes: number;
  deliveryFee: number;
  freeDeliveryThreshold: number;
  handlingFee: number;
}

export interface Subcategory {
  id: string;
  name: string;
  slug: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  icon: string;
  accentBg: string;
  subcategories: Subcategory[];
}

export interface ProductVariant {
  id: string;
  label: string;
  mrp: number;
  offerPrice: number;
  maxPerOrder?: number;
}

export interface Product {
  id: string;
  name: string;
  brand: string;
  categoryId: string;
  subcategoryId: string;
  description: string;
  badge?: string;
  emoji: string;
  imageBg: string;
  imageUrl?: string;
  tags: string[];
  variants: ProductVariant[];
}

/** Map of darkStoreId -> (variantId -> availableQty) */
export type StoreInventory = Record<string, Record<string, number>>;

export interface CartItem {
  productId: string;
  variantId: string;
  quantity: number;
}

export interface Address {
  id: string;
  label: 'Home' | 'Work' | 'Other';
  recipientName: string;
  phone: string;
  line1: string;
  landmark: string;
  pinCode: string;
  isDefault: boolean;
}

export type OrderStatus = 'Placed' | 'Packed' | 'Out for Delivery' | 'Delivered';

export interface OrderLineItem {
  productId: string;
  variantId: string;
  productName: string;
  brand: string;
  variantLabel: string;
  mrp: number;
  offerPrice: number;
  quantity: number;
  emoji: string;
  imageUrl?: string;
}

export interface Coupon {
  code: string;
  description: string;
  type: 'flat' | 'percent';
  value: number;
  minOrderValue: number;
  maxDiscount?: number;
}

export interface BillBreakdown {
  itemMrpTotal: number;
  itemOfferTotal: number;
  productSavings: number;
  deliveryFee: number;
  handlingFee: number;
  couponCode: string | null;
  couponDiscount: number;
  totalSavings: number;
  grandTotal: number;
  amountForFreeDelivery: number;
  freeDeliveryThreshold: number;
}

export interface OrderStatusEvent {
  status: OrderStatus;
  timestamp: string;
  note: string;
}

export interface Order {
  id: string;
  createdAt: string;
  darkStoreId: string;
  darkStoreName: string;
  etaMinutes: number;
  address: Address;
  items: OrderLineItem[];
  bill: BillBreakdown;
  status: OrderStatus;
  statusTimeline: OrderStatusEvent[];
  riderName: string;
  riderPhone: string;
}

export interface StockConflictItem {
  productId: string;
  variantId: string;
  productName: string;
  variantLabel: string;
  requestedQty: number;
  availableQty: number;
}
