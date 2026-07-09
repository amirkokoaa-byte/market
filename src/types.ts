export type OfferType = 'percentage' | 'fixed' | 'buy_x_get_y';
export type TargetType = 'product' | 'category' | 'all';

export interface Offer {
  id: string;
  name: string;
  type: OfferType;
  targetType: TargetType;
  targetId?: string;
  value?: number;
  buyQuantity?: number;
  getQuantity?: number;
  startDate: string;
  endDate: string;
  active: boolean;
}

export interface ActivityLog {
  id: string;
  userId: string;
  action: string;
  details: string;
  timestamp: string;
}

export type Role = 'admin' | 'manager' | 'supervisor' | 'employee' | 'hr' | 'delivery';

export interface AppConfig {
  appName: string;
  settingsPassword?: string;
  hardware?: {
    printerEnabled: boolean;
    cashDrawerEnabled: boolean;
    scaleBarcodePrefix: string; // usually '2' or '20'
  };
  loyaltySystem?: {
    active: boolean;
    pointsEarnRate: number; // e.g. every 100 EGP
    pointsValue: number; // = 1 EGP discount
  };
}

export interface User {
  id: string;
  name: string;
  username: string;
  password?: string; // Storing plain text for simplicity in local demo, but ideally hashed
  role: Role;
  baseSalary?: number;
  nationalId?: string;
  hireDate?: string;
  photoUrl?: string;
  createdAt: string;
  allowedPaths?: string[];
}

export interface AttendanceRecord {
  id: string;
  userId: string;
  date: string;
  checkIn?: string;
  checkOut?: string;
  status: 'present' | 'absent' | 'late' | 'excused' | 'sick_leave' | 'annual_leave';
}

export interface SalaryDeduction {
  id: string;
  userId: string;
  amount: number;
  reason: string;
  date: string;
  type: 'shortage' | 'absence' | 'advance' | 'penalty' | 'other';
}

export interface SalaryBonus {
  id: string;
  userId: string;
  amount: number;
  reason: string;
  date: string;
}

export interface Supplier {
  id: string;
  name: string;
  phone: string;
  company?: string;
  balance: number; // Positive means we owe them, negative means they owe us
  createdAt: string;
  allowedPaths?: string[];
}

export interface PurchaseItem {
  productId: string;
  quantity: number;
  unitCost: number;
  total: number;
}

export interface PurchaseInvoice {
  id: string;
  supplierId: string;
  items: PurchaseItem[];
  subTotal: number;
  discount: number;
  total: number;
  paidAmount: number;
  paymentMethod: 'cash' | 'card' | 'debt';
  date: string;
}

export interface ProductBatch {
  id: string;
  quantity: number;
  expiryDate: string;
}

export interface DamageRecord {
  id: string;
  productId: string;
  batchId?: string;
  quantity: number;
  unitCost: number;
  reason: string;
  date: string;
  userId: string;
}

export interface StocktakeItem {
  productId: string;
  systemQuantity: number;
  actualQuantity: number;
  difference: number;
  valueDifference: number; // calculated as difference * costPrice
}

export interface StocktakeSession {
  id: string;
  userId: string;
  date: string;
  status: 'draft' | 'completed';
  items: StocktakeItem[];
  totalShortageValue: number;
  totalSurplusValue: number;
}

export interface Product {
  id: string;
  barcode: string;
  name: string;
  categoryId: string;
  purchasePrice: number;
  salePrice: number;
  stock: number;
  minStock: number;
  hasExpiryDate?: boolean;
  expiryDate?: string;
  batches?: ProductBatch[];
  createdAt: string;
  allowedPaths?: string[];
  updatedAt: string;
}

export interface Category {
  id: string;
  name: string;
  description?: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  address?: string;
  debt: number; // For tracking unpaid amounts
  creditLimit?: number; // For tracking allowed debt
  points?: number; // Loyalty points balance
  createdAt: string;
  allowedPaths?: string[];
}

export interface Sale {
  id: string;
  customerId?: string; // Optional for walk-in customers
  userId?: string; // The cashier who made the sale
  items: SaleItem[];
  subTotal: number;
  discount: number;
  total: number;
  paidAmount: number;
  paymentMethod: 'cash' | 'card' | 'debt';
  date: string;
  isDelivery?: boolean;
  customerName?: string;
  customerPhone?: string;
  customerAddress?: string;
  deliveryFee?: number;
  deliveryStatus?: 'processing' | 'on_the_way' | 'delivered' | 'settled' | 'cancelled';
  deliveryBoyId?: string;
  pointsRedeemed?: number;
  pointsEarned?: number;
  pointsDiscountAmount?: number;
}

export interface SaleItem {
  productId: string;
  quantity: number;
  unitPrice: number;
  unitCost?: number;
  total: number;
}

export interface ReturnItem {
  productId: string;
  quantity: number;
  unitPrice: number;
  unitCost?: number;
  total: number;
}

export interface SaleReturn {
  id: string;
  saleId: string;
  userId?: string; 
  items: ReturnItem[];
  totalAmount: number;
  date: string;
  refundMethod: 'cash' | 'card';
}

export interface PurchaseReturnItem {
  productId: string;
  quantity: number;
  unitCost: number;
  total: number;
}

export interface PurchaseReturn {
  id: string;
  purchaseInvoiceId: string;
  supplierId: string;
  items: PurchaseReturnItem[];
  totalAmount: number;
  date: string;
  refundMethod: 'cash' | 'debt';
}

export interface Shift {
  id: string;
  userId: string;
  startTime: string;
  endTime?: string;
  initialCash: number;
  expectedCash?: number;
  actualCash?: number;
  difference?: number;
  status: 'open' | 'closed';
}

export interface Expense {
  id: string;
  category: string;
  amount: number;
  description: string;
  date: string;
  userId: string;
}

export interface SafeTransaction {
  id: string;
  type: 'in' | 'out';
  amount: number;
  description: string;
  source: 'shift_close' | 'supplier_payment' | 'expense' | 'manual' | 'cash_purchase' | 'cash_return' | 'customer_payment';
  referenceId?: string;
  date: string;
  userId: string;
}

