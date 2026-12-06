export type UserRole = 'user' | 'merchant' | 'admin' | 'super_admin';
export type MerchantStatus = 'pending' | 'approved' | 'suspended' | 'rejected';
export type VehicleCategory = 'motorcycle' | 'car';
export type VehicleStatus = 'active' | 'inactive' | 'maintenance' | 'rented';
export type OrderStatus =
  | 'pending_payment' | 'confirmed' | 'picked_up' | 'in_progress'
  | 'returned' | 'completed' | 'cancelled' | 'disputed' | 'refunded';
export type PaymentStatus = 'unpaid' | 'paid' | 'deposit_held' | 'deposit_returned' | 'refunded';
export type PaymentType = 'rental' | 'deposit' | 'insurance' | 'refund';
export type TxStatus = 'pending' | 'completed' | 'failed' | 'refunded';
export type DepositStatus = 'held' | 'partially_returned' | 'returned' | 'forfeited' | 'disputed';
export type HandoverType = 'pickup' | 'return';
export type AdType = 'homepage_banner' | 'category_featured' | 'search_top' | 'city_page';
export type AdStatus = 'active' | 'expired' | 'pending';
export type ReferralStatus = 'pending' | 'credited' | 'expired';

export interface User {
  id: string; email: string; phone: string | null;
  full_name: string; avatar_url: string | null;
  role: UserRole; locale: string;
  referral_code: string | null; referred_by: string | null;
  created_at: string; updated_at: string;
}

export interface Merchant {
  id: string; user_id: string;
  business_name: string; business_name_en: string | null;
  business_license: string | null;
  logo_url: string | null; cover_image_url: string | null;
  description: string | null; city: string;
  address: string | null;
  address_lat: number | null; address_lng: number | null;
  phone: string | null; line_id: string | null;
  status: MerchantStatus; commission_rate: number;
  is_featured: boolean; rating_avg: number; review_count: number;
  balance_due: number; approved_at: string | null;
  created_at: string; updated_at: string;
}

export interface Vehicle {
  id: string; merchant_id: string;
  category: VehicleCategory; sub_category: string | null;
  make: string; model: string; year: number;
  license_plate: string; color: string | null;
  engine_cc: number | null;
  transmission: 'auto' | 'manual' | null;
  seats: number; fuel_type: string;
  daily_rate: number; weekly_rate: number | null; monthly_rate: number | null;
  deposit_amount: number; status: VehicleStatus;
  images: string[]; features: string[]; mileage: number;
  insurance_expiry: string | null; registration_expiry: string | null;
  created_at: string; updated_at: string;
}

export interface VehicleAvailability {
  id: string; vehicle_id: string; date: string;
  is_available: boolean;
  locked_by_order: string | null; locked_until: string | null;
}

export interface Order {
  id: string; order_number: string;
  user_id: string; vehicle_id: string; merchant_id: string;
  pickup_date: string; return_date: string;
  pickup_location: string | null; return_location: string | null;
  days_count: number; daily_rate: number; subtotal: number;
  insurance_fee: number; delivery_fee: number; discount_amount: number;
  total_amount: number; deposit_amount: number;
  commission_rate: number; commission_amount: number; merchant_payout: number;
  status: OrderStatus; payment_status: PaymentStatus;
  voucher_code: string | null; notes: string | null; cancelled_reason: string | null;
  created_at: string; updated_at: string;
}

export interface Payment {
  id: string; order_id: string; payment_type: PaymentType;
  amount: number; currency: string;
  payment_method: string | null; omise_charge_id: string | null;
  status: TxStatus; raw_response: unknown;
  paid_at: string | null; created_at: string;
}

export interface Deposit {
  id: string; order_id: string; amount: number;
  status: DepositStatus; deduction_amount: number;
  deduction_reason: string | null;
  pickup_photos: string[]; return_photos: string[];
  held_at: string | null; returned_at: string | null; created_at: string;
}

export interface HandoverRecord {
  id: string; order_id: string; type: HandoverType;
  mileage: number | null; fuel_level: number | null;
  damages: string[]; photos: string[];
  user_signature_url: string | null; staff_signature_url: string | null;
  recorded_by: string | null; created_at: string;
}

export interface Review {
  id: string; order_id: string;
  user_id: string; merchant_id: string; vehicle_id: string | null;
  rating_vehicle: number | null; rating_service: number | null; rating_overall: number;
  comment: string | null; images: string[];
  reply: string | null; replied_at: string | null; created_at: string;
}

export interface Notification {
  id: string; user_id: string; type: string;
  title: string; body: string | null; data: unknown;
  is_read: boolean; created_at: string;
}

export interface Settlement {
  id: string; merchant_id: string;
  period_start: string; period_end: string;
  order_count: number; gross_amount: number;
  commission_amount: number; net_amount: number;
  status: 'pending' | 'paid' | 'failed';
  paid_at: string | null; omise_transfer_id: string | null; created_at: string;
}
