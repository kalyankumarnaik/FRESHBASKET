export enum UserRole {
  CUSTOMER = 'CUSTOMER',
  ADMIN = 'ADMIN',
  SUPER_ADMIN = 'SUPER_ADMIN',
  WAREHOUSE_MANAGER = 'WAREHOUSE_MANAGER',
  PICKER = 'PICKER',
  RIDER = 'RIDER',
  SUPPORT = 'SUPPORT',
  PROCUREMENT = 'PROCUREMENT',
}

export enum OrderStatus {
  ORDER_PLACED = 'ORDER_PLACED',
  PAYMENT_CONFIRMED = 'PAYMENT_CONFIRMED',
  ORDER_ACCEPTED = 'ORDER_ACCEPTED',
  PICKING_IN_PROGRESS = 'PICKING_IN_PROGRESS',
  QUALITY_CHECK = 'QUALITY_CHECK',
  PACKED = 'PACKED',
  RIDER_ASSIGNED = 'RIDER_ASSIGNED',
  OUT_FOR_DELIVERY = 'OUT_FOR_DELIVERY',
  DELIVERED = 'DELIVERED',
  CANCELLED = 'CANCELLED',
  FAILED_DELIVERY = 'FAILED_DELIVERY',
}

export enum PaymentMethod {
  RAZORPAY = 'RAZORPAY',
  COD = 'COD',
  UPI = 'UPI',
  CARD = 'CARD',
  NETBANKING = 'NETBANKING',
  WALLET = 'WALLET',
}

export enum PaymentStatus {
  PENDING = 'PENDING',
  AUTHORIZED = 'AUTHORIZED',
  CAPTURED = 'CAPTURED',
  FAILED = 'FAILED',
  REFUNDED = 'REFUNDED',
  PARTIALLY_REFUNDED = 'PARTIALLY_REFUNDED',
}

export enum DeliveryStatus {
  ASSIGNED = 'ASSIGNED',
  REACHED_WAREHOUSE = 'REACHED_WAREHOUSE',
  PICKED_UP = 'PICKED_UP',
  IN_TRANSIT = 'IN_TRANSIT',
  ARRIVED = 'ARRIVED',
  DELIVERED = 'DELIVERED',
  FAILED = 'FAILED',
}

export enum InventoryMovementType {
  PURCHASE_RECEIVE = 'PURCHASE_RECEIVE',
  ORDER_RESERVE = 'ORDER_RESERVE',
  ORDER_RELEASE = 'ORDER_RELEASE',
  ORDER_DEDUCT = 'ORDER_DEDUCT',
  DAMAGE_WRITE_OFF = 'DAMAGE_WRITE_OFF',
  EXPIRED_WRITE_OFF = 'EXPIRED_WRITE_OFF',
  MANUAL_ADJUSTMENT = 'MANUAL_ADJUSTMENT',
  RETURN_RESTOCK = 'RETURN_RESTOCK',
  WEIGHT_RECONCILIATION = 'WEIGHT_RECONCILIATION',
}

export enum QualityInspectionStatus {
  PENDING = 'PENDING',
  PASSED = 'PASSED',
  GRADE_A = 'GRADE_A',
  GRADE_B = 'GRADE_B',
  REJECTED = 'REJECTED',
}

export enum PurchaseOrderStatus {
  DRAFT = 'DRAFT',
  ORDERED = 'ORDERED',
  PARTIALLY_RECEIVED = 'PARTIALLY_RECEIVED',
  RECEIVED = 'RECEIVED',
  CANCELLED = 'CANCELLED',
}

export enum SubscriptionFrequency {
  DAILY = 'DAILY',
  ALTERNATE_DAYS = 'ALTERNATE_DAYS',
  WEEKLY = 'WEEKLY',
  BIWEEKLY = 'BIWEEKLY',
}

export enum SubscriptionStatus {
  ACTIVE = 'ACTIVE',
  PAUSED = 'PAUSED',
  CANCELLED = 'CANCELLED',
}

export enum DiscountType {
  PERCENTAGE = 'PERCENTAGE',
  FIXED = 'FIXED',
  FREE_DELIVERY = 'FREE_DELIVERY',
}

export enum SupportTicketStatus {
  OPEN = 'OPEN',
  IN_PROGRESS = 'IN_PROGRESS',
  RESOLVED = 'RESOLVED',
  CLOSED = 'CLOSED',
}

export enum SupportPriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  URGENT = 'URGENT',
}

export interface ApiMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  meta?: ApiMeta;
  timestamp: string;
}

export interface ApiErrorResponse {
  success: false;
  statusCode: number;
  message: string;
  errors?: string[];
  path?: string;
  timestamp: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface AuthUser {
  id: string;
  email: string;
  phone?: string | null;
  fullName: string;
  role: UserRole;
  avatarUrl?: string | null;
  isActive: boolean;
}

export interface CitySummary {
  id: string;
  name: string;
  slug: string;
  state: string;
  isActive: boolean;
  minOrderValue: number;
  baseDeliveryFee: number;
  freeDeliveryAbove: number;
  estimatedMinMinutes: number;
  estimatedMaxMinutes: number;
}

export interface ProductVariantDTO {
  id: string;
  label: string;
  weightGrams: number;
  price: number;
  originalPrice: number;
  sku: string;
  isWeightedProduce: boolean;
  availableStock: number;
  inStock: boolean;
}

export interface FreshnessPassportDTO {
  batchNumber: string;
  supplierName: string;
  procuredAt: string;
  receivedAt: string;
  inspectedAt?: string | null;
  qualityStatus: QualityInspectionStatus;
  warehouseName: string;
  cityName: string;
  freshnessNotes?: string | null;
  bestBefore?: string | null;
}

export interface ProductCardDTO {
  id: string;
  name: string;
  slug: string;
  shortDescription: string;
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  primaryImage: string;
  primaryImageAlt: string;
  minPrice: number;
  originalPrice: number;
  discountPercent: number;
  rating: number;
  reviewCount: number;
  isFeatured: boolean;
  isBestSeller: boolean;
  isSeasonal: boolean;
  isDealOfDay: boolean;
  isOrganic: boolean;
  freshnessLabel?: string | null;
  originInfo?: string | null;
  inStock: boolean;
  variants: ProductVariantDTO[];
}

export interface CartSummaryDTO {
  id: string;
  items: Array<{
    id: string;
    productId: string;
    productName: string;
    productSlug: string;
    imageUrl: string;
    variantId: string;
    variantLabel: string;
    weightGrams: number;
    quantity: number;
    unitPrice: number;
    originalUnitPrice: number;
    lineTotal: number;
    availableStock: number;
    isWeightedProduce: boolean;
  }>;
  itemCount: number;
  subtotal: number;
  productDiscount: number;
  couponCode?: string | null;
  couponDiscount: number;
  deliveryFee: number;
  taxAmount: number;
  grandTotal: number;
  freeDeliveryRemaining: number;
}

export interface OrderTimelineEvent {
  status: OrderStatus;
  note?: string | null;
  createdAt: string;
  actorRole?: string | null;
}

export interface SocketEvents {
  'order:updated': {
    orderId: string;
    orderNumber: string;
    status: OrderStatus;
    updatedAt: string;
    note?: string;
  };
  'warehouse:new-order': {
    orderId: string;
    orderNumber: string;
    warehouseId: string;
    itemCount: number;
    createdAt: string;
  };
  'rider:assigned': {
    orderId: string;
    orderNumber: string;
    riderId: string;
    deliveryId: string;
    warehouseName: string;
  };
  'inventory:low-stock': {
    warehouseId: string;
    productName: string;
    variantLabel: string;
    availableQty: number;
    reorderLevel: number;
  };
}

export const ORDER_STATUS_SEQUENCE: OrderStatus[] = [
  OrderStatus.ORDER_PLACED,
  OrderStatus.PAYMENT_CONFIRMED,
  OrderStatus.ORDER_ACCEPTED,
  OrderStatus.PICKING_IN_PROGRESS,
  OrderStatus.QUALITY_CHECK,
  OrderStatus.PACKED,
  OrderStatus.RIDER_ASSIGNED,
  OrderStatus.OUT_FOR_DELIVERY,
  OrderStatus.DELIVERED,
];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  [OrderStatus.ORDER_PLACED]: 'Order placed',
  [OrderStatus.PAYMENT_CONFIRMED]: 'Payment confirmed',
  [OrderStatus.ORDER_ACCEPTED]: 'Order accepted',
  [OrderStatus.PICKING_IN_PROGRESS]: 'Picking in progress',
  [OrderStatus.QUALITY_CHECK]: 'Quality check',
  [OrderStatus.PACKED]: 'Packed',
  [OrderStatus.RIDER_ASSIGNED]: 'Rider assigned',
  [OrderStatus.OUT_FOR_DELIVERY]: 'Out for delivery',
  [OrderStatus.DELIVERED]: 'Delivered',
  [OrderStatus.CANCELLED]: 'Cancelled',
  [OrderStatus.FAILED_DELIVERY]: 'Failed delivery',
};
