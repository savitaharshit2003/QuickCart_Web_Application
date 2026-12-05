import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  DARK_STORES,
  SEED_ADDRESSES,
  SEED_CATEGORIES,
  SEED_INVENTORY,
  SEED_ORDERS,
  SEED_PRODUCTS,
} from '../data/seed';
import type {
  Address,
  CartItem,
  Category,
  DarkStore,
  Order,
  OrderLineItem,
  Product,
  StockConflictItem,
  StoreInventory,
} from '../types/domain';
import {
  calculateBill,
  getNextOrderStatus,
  getStatusStageNote,
  resolveDarkStoreByPin,
  validateCoupon,
} from './billing';
import { broadcastStateSync } from './sync';

export const STORAGE_KEY = 'quickdash-state-v1';

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'info' | 'success' | 'warning' | 'danger';
}

export interface PendingZoneSwitch {
  targetPinCode: string;
  targetStoreId: string;
  targetStoreName: string;
  conflicts: StockConflictItem[];
}

export type PlaceOrderResult =
  | { ok: true; orderId: string }
  | { ok: false; reason: string; conflicts?: StockConflictItem[] };

interface AppState {
  // Persisted domain state
  activePinCode: string;
  darkStores: DarkStore[];
  categories: Category[];
  products: Product[];
  inventory: StoreInventory;
  cart: Record<string, CartItem>;
  appliedCouponCode: string | null;
  addresses: Address[];
  selectedAddressId: string | null;
  orders: Order[];
  recentSearches: string[];

  // Transient UI state (excluded from persistence)
  isCartOpen: boolean;
  isPinModalOpen: boolean;
  isCheckoutOpen: boolean;
  activeProductId: string | null;
  pendingZoneSwitch: PendingZoneSwitch | null;
  checkoutConflicts: StockConflictItem[] | null;
  toasts: ToastMessage[];

  // UI actions
  setCartOpen: (open: boolean) => void;
  setPinModalOpen: (open: boolean) => void;
  setCheckoutOpen: (open: boolean) => void;
  setActiveProductId: (productId: string | null) => void;
  dismissZoneSwitch: () => void;
  clearCheckoutConflicts: () => void;
  pushToast: (text: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;
  addRecentSearch: (term: string) => void;

  // Location & zone actions
  requestPinCodeChange: (
    pinCode: string,
    mode?: 'check' | 'auto-adjust'
  ) => { serviceable: boolean; needsConfirmation: boolean };
  confirmZoneSwitchAutoAdjust: () => void;

  // Cart & coupon actions
  addToCart: (productId: string, variantId: string) => void;
  updateCartQty: (variantId: string, nextQty: number) => void;
  removeFromCart: (variantId: string) => void;
  clearCart: () => void;
  applyCoupon: (code: string) => { ok: boolean; message: string };
  removeCoupon: () => void;

  // Address actions
  addAddress: (address: Omit<Address, 'id'>) => Address;
  updateAddress: (address: Address) => void;
  deleteAddress: (id: string) => void;
  selectAddress: (id: string) => void;

  // Atomic checkout
  placeOrder: (addressId: string) => PlaceOrderResult;

  // Admin actions
  upsertProduct: (product: Product) => void;
  deleteProduct: (productId: string) => void;
  updateStock: (darkStoreId: string, variantId: string, qty: number) => void;
  advanceOrderStatus: (orderId: string) => boolean;
  resetDemoData: () => void;
}

const RIDERS = [
  { name: 'Karthik Gowda', phone: '+91 98450 22119' },
  { name: 'Ramesh Nair', phone: '+91 98450 77881' },
  { name: 'Vikram Singh', phone: '+91 98112 44092' },
  { name: 'Deepak Verma', phone: '+91 99001 65320' },
];

function computeStockConflicts(
  cart: Record<string, CartItem>,
  products: Product[],
  storeInventory: Record<string, number>
): StockConflictItem[] {
  const conflicts: StockConflictItem[] = [];
  for (const item of Object.values(cart)) {
    const availableQty = storeInventory[item.variantId] ?? 0;
    if (availableQty < item.quantity) {
      const product = products.find((p) => p.id === item.productId);
      const variant = product?.variants.find((v) => v.id === item.variantId);
      conflicts.push({
        productId: item.productId,
        variantId: item.variantId,
        productName: product?.name ?? 'Unknown Item',
        variantLabel: variant?.label ?? item.variantId,
        requestedQty: item.quantity,
        availableQty,
      });
    }
  }
  return conflicts;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      activePinCode: '560034',
      darkStores: DARK_STORES,
      categories: SEED_CATEGORIES,
      products: SEED_PRODUCTS,
      inventory: SEED_INVENTORY,
      cart: {},
      appliedCouponCode: null,
      addresses: SEED_ADDRESSES,
      selectedAddressId: SEED_ADDRESSES[0]?.id ?? null,
      orders: SEED_ORDERS,
      recentSearches: ['Milk', 'Tomato', 'Maggi', 'Eggs'],

      isCartOpen: false,
      isPinModalOpen: false,
      isCheckoutOpen: false,
      activeProductId: null,
      pendingZoneSwitch: null,
      checkoutConflicts: null,
      toasts: [],

      setCartOpen: (open) => set({ isCartOpen: open }),
      setPinModalOpen: (open) => set({ isPinModalOpen: open }),
      setCheckoutOpen: (open) => set({ isCheckoutOpen: open }),
      setActiveProductId: (productId) => set({ activeProductId: productId }),
      dismissZoneSwitch: () => set({ pendingZoneSwitch: null }),
      clearCheckoutConflicts: () => set({ checkoutConflicts: null }),

      pushToast: (text, tone = 'info') => {
        const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        set((state) => ({
          toasts: [...state.toasts.slice(-2), { id, text, tone }],
        }));
        setTimeout(() => {
          set((state) => ({
            toasts: state.toasts.filter((t) => t.id !== id),
          }));
        }, 3200);
      },

      dismissToast: (id) =>
        set((state) => ({
          toasts: state.toasts.filter((t) => t.id !== id),
        })),

      addRecentSearch: (term) => {
        const cleaned = term.trim();
        if (cleaned.length < 2) return;
        set((state) => ({
          recentSearches: [
            cleaned,
            ...state.recentSearches.filter(
              (s) => s.toLowerCase() !== cleaned.toLowerCase()
            ),
          ].slice(0, 6),
        }));
      },

      requestPinCodeChange: (pinCode, mode = 'check') => {
        const normalized = pinCode.trim();
        const state = get();
        const targetStore = resolveDarkStoreByPin(normalized, state.darkStores);

        if (!targetStore) {
          set({ activePinCode: normalized, pendingZoneSwitch: null });
          state.pushToast(`Pin code ${normalized} is currently unserviceable`, 'warning');
          return { serviceable: false, needsConfirmation: false };
        }

        const currentStore = resolveDarkStoreByPin(state.activePinCode, state.darkStores);
        const cartItems = Object.values(state.cart);

        if (
          mode === 'check' &&
          cartItems.length > 0 &&
          currentStore?.id !== targetStore.id
        ) {
          const targetInv = state.inventory[targetStore.id] ?? {};
          const conflicts = computeStockConflicts(state.cart, state.products, targetInv);
          if (conflicts.length > 0) {
            set({
              pendingZoneSwitch: {
                targetPinCode: normalized,
                targetStoreId: targetStore.id,
                targetStoreName: targetStore.name,
                conflicts,
              },
            });
            return { serviceable: true, needsConfirmation: true };
          }
        }

        if (mode === 'auto-adjust') {
          const targetInv = state.inventory[targetStore.id] ?? {};
          const adjustedCart: Record<string, CartItem> = {};
          for (const item of cartItems) {
            const avail = targetInv[item.variantId] ?? 0;
            if (avail > 0) {
              adjustedCart[item.variantId] = {
                ...item,
                quantity: Math.min(item.quantity, avail),
              };
            }
          }
          set({
            activePinCode: normalized,
            cart: adjustedCart,
            pendingZoneSwitch: null,
          });
          broadcastStateSync();
          state.pushToast(
            `Switched to ${targetStore.name} (${targetStore.etaMinutes} mins)`,
            'success'
          );
          return { serviceable: true, needsConfirmation: false };
        }

        set({ activePinCode: normalized, pendingZoneSwitch: null });
        state.pushToast(
          `Delivering from ${targetStore.name} in ${targetStore.etaMinutes} mins`,
          'success'
        );
        return { serviceable: true, needsConfirmation: false };
      },

      confirmZoneSwitchAutoAdjust: () => {
        const pending = get().pendingZoneSwitch;
        if (!pending) return;
        get().requestPinCodeChange(pending.targetPinCode, 'auto-adjust');
      },

      addToCart: (productId, variantId) => {
        const state = get();
        const store = resolveDarkStoreByPin(state.activePinCode, state.darkStores);
        if (!store) {
          state.pushToast('Please select a serviceable pin code first', 'warning');
          set({ isPinModalOpen: true });
          return;
        }
        const stock = state.inventory[store.id]?.[variantId] ?? 0;
        const currentQty = state.cart[variantId]?.quantity ?? 0;
        const product = state.products.find((p) => p.id === productId);
        const variant = product?.variants.find((v) => v.id === variantId);
        const maxAllowed = Math.min(stock, variant?.maxPerOrder ?? stock);

        if (stock <= 0) {
          state.pushToast('This item is out of stock at your dark store', 'danger');
          return;
        }
        if (currentQty >= maxAllowed) {
          state.pushToast(
            `Only ${maxAllowed} unit${maxAllowed > 1 ? 's' : ''} available at ${store.name}`,
            'warning'
          );
          return;
        }

        set((prev) => ({
          cart: {
            ...prev.cart,
            [variantId]: {
              productId,
              variantId,
              quantity: currentQty + 1,
            },
          },
        }));
      },

      updateCartQty: (variantId, nextQty) => {
        const state = get();
        const existing = state.cart[variantId];
        if (!existing) return;

        if (nextQty <= 0) {
          const nextCart = { ...state.cart };
          delete nextCart[variantId];
          set({ cart: nextCart });
          return;
        }

        const store = resolveDarkStoreByPin(state.activePinCode, state.darkStores);
        const stock = store ? state.inventory[store.id]?.[variantId] ?? 0 : 0;
        const product = state.products.find((p) => p.id === existing.productId);
        const variant = product?.variants.find((v) => v.id === variantId);
        const maxAllowed = Math.min(stock, variant?.maxPerOrder ?? stock);

        if (maxAllowed <= 0) {
          const nextCart = { ...state.cart };
          delete nextCart[variantId];
          set({ cart: nextCart });
          state.pushToast('Item removed because it went out of stock', 'warning');
          return;
        }

        if (nextQty > maxAllowed) {
          set((prev) => ({
            cart: {
              ...prev.cart,
              [variantId]: { ...existing, quantity: maxAllowed },
            },
          }));
          state.pushToast(
            `Maximum available stock is ${maxAllowed} at this dark store`,
            'warning'
          );
          return;
        }

        set((prev) => ({
          cart: {
            ...prev.cart,
            [variantId]: { ...existing, quantity: nextQty },
          },
        }));
      },

      removeFromCart: (variantId) => {
        set((prev) => {
          const nextCart = { ...prev.cart };
          delete nextCart[variantId];
          return { cart: nextCart };
        });
      },

      clearCart: () => set({ cart: {}, appliedCouponCode: null }),

      applyCoupon: (code) => {
        const state = get();
        const store = resolveDarkStoreByPin(state.activePinCode, state.darkStores);
        const bill = calculateBill(
          Object.values(state.cart),
          state.products,
          store,
          null
        );
        const result = validateCoupon(code, bill.itemOfferTotal);
        if (!result.valid || !result.coupon) {
          return { ok: false, message: result.reason ?? 'Coupon cannot be applied' };
        }
        set({ appliedCouponCode: result.coupon.code });
        state.pushToast(`Coupon ${result.coupon.code} applied!`, 'success');
        return {
          ok: true,
          message: `Saved ₹${result.discount} with ${result.coupon.code}`,
        };
      },

      removeCoupon: () => set({ appliedCouponCode: null }),

      addAddress: (addressInput) => {
        const newAddr: Address = {
          ...addressInput,
          id: `addr-${Date.now().toString(36)}`,
        };
        set((state) => {
          const base = newAddr.isDefault
            ? state.addresses.map((a) => ({ ...a, isDefault: false }))
            : state.addresses;
          return {
            addresses: [newAddr, ...base],
            selectedAddressId: newAddr.id,
          };
        });
        return newAddr;
      },

      updateAddress: (updated) => {
        set((state) => ({
          addresses: state.addresses.map((a) => {
            if (a.id === updated.id) return updated;
            return updated.isDefault ? { ...a, isDefault: false } : a;
          }),
        }));
      },

      deleteAddress: (id) => {
        set((state) => {
          const remaining = state.addresses.filter((a) => a.id !== id);
          const nextSelected =
            state.selectedAddressId === id
              ? remaining[0]?.id ?? null
              : state.selectedAddressId;
          return { addresses: remaining, selectedAddressId: nextSelected };
        });
      },

      selectAddress: (id) => set({ selectedAddressId: id }),

      placeOrder: (addressId) => {
        // Rehydrate from localStorage first in case an Admin tab decremented stock concurrently
        try {
          const raw = localStorage.getItem(STORAGE_KEY);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed?.state?.inventory) {
              set({ inventory: parsed.state.inventory });
            }
          }
        } catch {
          // Ignore storage parse issues and continue with in-memory state
        }

        const state = get();
        const darkStore = resolveDarkStoreByPin(state.activePinCode, state.darkStores);
        if (!darkStore) {
          return { ok: false, reason: 'Active pin code is not serviceable.' };
        }

        const address = state.addresses.find((a) => a.id === addressId);
        if (!address) {
          return { ok: false, reason: 'Please select a delivery address.' };
        }

        const addressStore = resolveDarkStoreByPin(address.pinCode, state.darkStores);
        if (!addressStore || addressStore.id !== darkStore.id) {
          return {
            ok: false,
            reason: `Address pin code (${address.pinCode}) does not match active zone (${state.activePinCode}). Please switch your delivery zone or pick an address in ${darkStore.zoneLabel}.`,
          };
        }

        const cartItems = Object.values(state.cart);
        if (cartItems.length === 0) {
          return { ok: false, reason: 'Your cart is empty.' };
        }

        const storeInv = state.inventory[darkStore.id] ?? {};
        const conflicts = computeStockConflicts(state.cart, state.products, storeInv);

        // All-or-nothing atomic guard
        if (conflicts.length > 0) {
          set({ checkoutConflicts: conflicts });
          return {
            ok: false,
            reason: 'Some items in your cart have insufficient stock at this dark store.',
            conflicts,
          };
        }

        const bill = calculateBill(
          cartItems,
          state.products,
          darkStore,
          state.appliedCouponCode
        );

        const lineItems: OrderLineItem[] = cartItems.map((item) => {
          const product = state.products.find((p) => p.id === item.productId)!;
          const variant = product.variants.find((v) => v.id === item.variantId)!;
          return {
            productId: product.id,
            variantId: variant.id,
            productName: product.name,
            brand: product.brand,
            variantLabel: variant.label,
            mrp: variant.mrp,
            offerPrice: variant.offerPrice,
            quantity: item.quantity,
            emoji: product.emoji,
            imageUrl: product.imageUrl,
          };
        });

        const now = new Date().toISOString();
        const orderId = `QD-${Math.floor(100000 + Math.random() * 900000)}`;
        const rider = RIDERS[Math.floor(Math.random() * RIDERS.length)];

        const newOrder: Order = {
          id: orderId,
          createdAt: now,
          darkStoreId: darkStore.id,
          darkStoreName: darkStore.name,
          etaMinutes: darkStore.etaMinutes,
          address,
          items: lineItems,
          bill,
          status: 'Placed',
          statusTimeline: [
            {
              status: 'Placed',
              timestamp: now,
              note: getStatusStageNote('Placed', darkStore.name),
            },
          ],
          riderName: rider.name,
          riderPhone: rider.phone,
        };

        // Single atomic state mutation: decrement stock + create order + clear cart
        set((prev) => {
          const nextStoreInv = { ...(prev.inventory[darkStore.id] ?? {}) };
          for (const item of cartItems) {
            const current = nextStoreInv[item.variantId] ?? 0;
            nextStoreInv[item.variantId] = Math.max(0, current - item.quantity);
          }
          return {
            inventory: {
              ...prev.inventory,
              [darkStore.id]: nextStoreInv,
            },
            orders: [newOrder, ...prev.orders],
            cart: {},
            appliedCouponCode: null,
            checkoutConflicts: null,
            isCheckoutOpen: false,
            isCartOpen: false,
          };
        });

        broadcastStateSync();
        state.pushToast(`Order ${orderId} placed!`, 'success');
        return { ok: true, orderId };
      },

      upsertProduct: (product) => {
        set((state) => {
          const exists = state.products.some((p) => p.id === product.id);
          const nextProducts = exists
            ? state.products.map((p) => (p.id === product.id ? product : p))
            : [product, ...state.products];

          // Ensure every variant has a stock key in each dark store
          const nextInventory: StoreInventory = { ...state.inventory };
          for (const store of state.darkStores) {
            const storeInv = { ...(nextInventory[store.id] ?? {}) };
            for (const variant of product.variants) {
              if (storeInv[variant.id] === undefined) {
                storeInv[variant.id] = 10;
              }
            }
            nextInventory[store.id] = storeInv;
          }

          return { products: nextProducts, inventory: nextInventory };
        });
        broadcastStateSync();
        get().pushToast(`Saved product "${product.name}"`, 'success');
      },

      deleteProduct: (productId) => {
        set((state) => {
          const nextCart = { ...state.cart };
          const target = state.products.find((p) => p.id === productId);
          if (target) {
            for (const v of target.variants) {
              delete nextCart[v.id];
            }
          }
          return {
            products: state.products.filter((p) => p.id !== productId),
            cart: nextCart,
          };
        });
        broadcastStateSync();
        get().pushToast('Product removed from catalog', 'info');
      },

      updateStock: (darkStoreId, variantId, qty) => {
        const clamped = Math.max(0, Math.floor(Number.isFinite(qty) ? qty : 0));
        set((state) => ({
          inventory: {
            ...state.inventory,
            [darkStoreId]: {
              ...(state.inventory[darkStoreId] ?? {}),
              [variantId]: clamped,
            },
          },
        }));
        broadcastStateSync();
      },

      advanceOrderStatus: (orderId) => {
        const state = get();
        const order = state.orders.find((o) => o.id === orderId);
        if (!order) return false;
        const nextStatus = getNextOrderStatus(order.status);
        if (!nextStatus) return false;

        const now = new Date().toISOString();
        set((prev) => ({
          orders: prev.orders.map((o) =>
            o.id === orderId
              ? {
                  ...o,
                  status: nextStatus,
                  statusTimeline: [
                    ...o.statusTimeline,
                    {
                      status: nextStatus,
                      timestamp: now,
                      note: getStatusStageNote(nextStatus, o.darkStoreName),
                    },
                  ],
                }
              : o
          ),
        }));
        broadcastStateSync();
        state.pushToast(`Order ${orderId} moved to ${nextStatus}`, 'success');
        return true;
      },

      resetDemoData: () => {
        set({
          activePinCode: '560034',
          darkStores: DARK_STORES,
          categories: SEED_CATEGORIES,
          products: SEED_PRODUCTS,
          inventory: SEED_INVENTORY,
          cart: {},
          appliedCouponCode: null,
          addresses: SEED_ADDRESSES,
          selectedAddressId: SEED_ADDRESSES[0]?.id ?? null,
          orders: SEED_ORDERS,
          pendingZoneSwitch: null,
          checkoutConflicts: null,
        });
        broadcastStateSync();
        get().pushToast('Demo catalog, stock & orders restored', 'info');
      },
    }),
    {
      name: STORAGE_KEY,
      partialize: (state) => ({
        activePinCode: state.activePinCode,
        darkStores: state.darkStores,
        categories: state.categories,
        products: state.products,
        inventory: state.inventory,
        cart: state.cart,
        appliedCouponCode: state.appliedCouponCode,
        addresses: state.addresses,
        selectedAddressId: state.selectedAddressId,
        orders: state.orders,
        recentSearches: state.recentSearches,
      }),
    }
  )
);
