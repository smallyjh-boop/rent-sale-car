import { request } from './http';
import type { VehicleSearchParams } from '@repo/shared';
import type { Vehicle, Merchant, Order, Review, Notification } from '@repo/database';

export interface SearchResult {
  vehicles: (Vehicle & {
    merchant: Pick<Merchant, 'id' | 'business_name' | 'business_name_en' | 'city' | 'rating_avg' | 'review_count'>;
  })[];
  total: number;
  page: number;
  limit: number;
}

export interface CreateOrderInput {
  vehicleId: string;
  pickupDate: string;
  returnDate: string;
  pickupLocation?: string;
  returnLocation?: string;
  notes?: string;
}

export const api = {
  searchVehicles(params: VehicleSearchParams) {
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') q.set(k, String(v));
    });
    return request<SearchResult>(`/vehicles?${q.toString()}`);
  },

  getVehicle(id: string) {
    return request<Vehicle & { merchant: Merchant }>(`/vehicles/${id}`);
  },

  getVehicleAvailability(id: string, from?: string, to?: string) {
    const q = new URLSearchParams();
    if (from) q.set('from', from);
    if (to) q.set('to', to);
    return request<{ date: string; is_available: boolean }[]>(`/vehicles/${id}/availability?${q}`);
  },

  createOrder(input: CreateOrderInput) {
    return request<Order>('/orders', { method: 'POST', body: input });
  },

  getMyOrders() {
    return request<Order[]>('/orders');
  },

  getOrder(id: string) {
    return request<Order & { vehicle: Vehicle; merchant: Merchant }>(`/orders/${id}`);
  },

  cancelOrder(id: string, reason?: string) {
    return request<{ refundAmount: number }>(`/orders/${id}/cancel`, { method: 'POST', body: { reason } });
  },

  reviewOrder(id: string, body: {
    ratingVehicle?: number; ratingService?: number; ratingOverall: number; comment?: string;
  }) {
    return request<Review>(`/orders/${id}/review`, { method: 'POST', body });
  },

  getNotifications() {
    return request<Notification[]>('/notifications');
  },

  readNotification(id: string) {
    return request<void>(`/notifications/${id}/read`, { method: 'POST' });
  },
};
