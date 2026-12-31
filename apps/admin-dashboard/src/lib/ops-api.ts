import type { OrderStatus } from '@freshbasket/types';

/** Authenticated REST helper for FreshBasket operational dashboards. */
export const OPS_API_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

export const OPS_SOCKET_URL =
  process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:4000';

/** Standardized JSON fetch wrapper attaching bearer token and surfacing API errors. */
export async function opsFetch<T>(
  path: string,
  token: string | null,
  options: RequestInit = {},
): Promise<T> {
  const res = await fetch(`${OPS_API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...((options.headers as Record<string, string>) || {}),
    },
  });
  const json = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(json?.message || `Request failed (${res.status})`);
  }
  return json.data as T;
}

export interface AdminOrderRow {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  grandTotal: number;
  user?: { fullName: string; email?: string; phone?: string | null };
  warehouse?: { name: string; code: string };
}

export interface InventoryBatchRow {
  id: string;
  batchNumber: string;
  warehouseId: string;
  variantId: string;
  availableQty: number;
  reservedQty: number;
  damagedQty?: number;
  qualityStatus: string;
  isLowStock?: boolean;
  warehouse?: { name: string; code: string };
  variant?: { label: string; product?: { name: string; slug: string } };
}

export interface SupplierRow {
  id: string;
  code: string;
  name: string;
  contactPerson: string;
  phone: string;
  supplierType: string;
  location: string;
  _count?: { inventoryBatches: number; purchaseOrders?: number };
}

export interface CouponRow {
  id: string;
  code: string;
  title: string;
  description: string;
  usedCount: number;
  validUntil: string;
}

export interface CustomerRow {
  id: string;
  fullName: string;
  email: string;
  phone?: string | null;
  createdAt: string;
  _count?: { orders: number; addresses?: number };
}

export interface ForecastReport {
  confidence: string;
  sampleSizeOrders: number;
  disclaimer: string;
  items: Array<{
    productId: string;
    productName: string;
    recordedUnits: number;
    estimatedNext7Days: number;
    recommendedReorderUnits: number;
  }>;
}

export interface AuditLogRow {
  id: string;
  action: string;
  entity: string;
  actorEmail?: string | null;
  createdAt: string;
}
