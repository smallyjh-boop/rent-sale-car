export type Locale = 'th' | 'en' | 'zh';

export interface ApiSuccess<T> {
  success: true;
  data: T;
  pagination?: { page: number; limit: number; total: number };
}

export interface ApiError {
  success: false;
  error: {
    code: string;
    message: string;
    message_th?: string;
    message_en?: string;
    message_zh?: string;
    details?: unknown;
  };
}

export type ApiResponse<T> = ApiSuccess<T> | ApiError;

export interface PaginationParams { page?: number; limit?: number }

export interface VehicleSearchParams extends PaginationParams {
  city?: string;
  category?: 'motorcycle' | 'car';
  subCategory?: string;
  pickupDate?: string;
  returnDate?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: 'price_asc' | 'price_desc' | 'rating' | 'newest';
  q?: string;
}
