import { z } from 'zod';

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().trim().email('Enter a valid email address'),
  phone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number')
    .optional(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must include an uppercase letter')
    .regex(/[0-9]/, 'Password must include a number'),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const addressSchema = z.object({
  label: z.enum(['Home', 'Work', 'Other']).default('Home'),
  recipientName: z.string().trim().min(2).max(80),
  phone: z.string().trim().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit mobile number'),
  line1: z.string().trim().min(4, 'Enter house/flat and street').max(160),
  line2: z.string().trim().max(160).optional(),
  landmark: z.string().trim().max(100).optional(),
  cityId: z.string().uuid('Select a valid city'),
  pincode: z.string().trim().regex(/^\d{6}$/, 'Enter a valid 6-digit pincode'),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  isDefault: z.boolean().optional(),
});

export const addToCartSchema = z.object({
  productId: z.string().uuid(),
  variantId: z.string().uuid(),
  quantity: z.number().int().min(1).max(25),
});

export const updateCartItemSchema = z.object({
  quantity: z.number().int().min(0).max(25),
});

export const checkoutSchema = z.object({
  addressId: z.string().uuid('Select a delivery address'),
  paymentMethod: z.enum(['RAZORPAY', 'COD', 'UPI', 'CARD', 'NETBANKING', 'WALLET']),
  deliveryInstructions: z.string().trim().max(240).optional(),
  couponCode: z.string().trim().max(32).optional(),
  slotLabel: z.string().trim().max(64).optional(),
});

export const reviewSchema = z.object({
  productId: z.string().uuid(),
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().min(2).max(100).optional(),
  comment: z.string().trim().min(6).max(600),
});

export const supportTicketSchema = z.object({
  orderId: z.string().uuid().optional(),
  subject: z.string().trim().min(4).max(120),
  message: z.string().trim().min(10).max(1500),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).default('MEDIUM'),
});

export const couponApplySchema = z.object({
  code: z.string().trim().min(2).max(32).transform((v) => v.toUpperCase()),
});

export const productCreateSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().min(2).max(140),
  shortDescription: z.string().trim().min(8).max(240),
  description: z.string().trim().min(20).max(2000),
  categoryId: z.string().uuid(),
  originInfo: z.string().trim().max(160).optional(),
  freshnessLabel: z.string().trim().max(120).optional(),
  storageInstructions: z.string().trim().max(300).optional(),
  isFeatured: z.boolean().optional(),
  isBestSeller: z.boolean().optional(),
  isSeasonal: z.boolean().optional(),
  isDealOfDay: z.boolean().optional(),
  isOrganic: z.boolean().optional(),
});

export const inventoryAdjustmentSchema = z.object({
  warehouseId: z.string().uuid(),
  variantId: z.string().uuid(),
  batchId: z.string().uuid().optional(),
  type: z.enum([
    'PURCHASE_RECEIVE',
    'DAMAGE_WRITE_OFF',
    'EXPIRED_WRITE_OFF',
    'MANUAL_ADJUSTMENT',
    'RETURN_RESTOCK',
  ]),
  quantityDelta: z.number().int().refine((v) => v !== 0, 'Quantity delta cannot be zero'),
  reason: z.string().trim().min(4).max(240),
  referenceCode: z.string().trim().max(80).optional(),
});

export const deliveryOtpSchema = z.object({
  otp: z.string().trim().regex(/^\d{4,6}$/, 'Enter the delivery OTP'),
  notes: z.string().trim().max(240).optional(),
});

export const aiAssistantQuerySchema = z.object({
  prompt: z.string().trim().min(2).max(500),
  budget: z.number().positive().max(25000).optional(),
  citySlug: z.string().trim().optional(),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type AddressInput = z.infer<typeof addressSchema>;
export type AddToCartInput = z.infer<typeof addToCartSchema>;
export type CheckoutInput = z.infer<typeof checkoutSchema>;
export type ReviewInput = z.infer<typeof reviewSchema>;
export type SupportTicketInput = z.infer<typeof supportTicketSchema>;
export type ProductCreateInput = z.infer<typeof productCreateSchema>;
export type InventoryAdjustmentInput = z.infer<typeof inventoryAdjustmentSchema>;
export type DeliveryOtpInput = z.infer<typeof deliveryOtpSchema>;
export type AiAssistantQueryInput = z.infer<typeof aiAssistantQuerySchema>;
