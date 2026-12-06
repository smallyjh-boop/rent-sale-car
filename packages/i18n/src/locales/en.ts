import type { Messages } from './th';

export const en: Messages = {
  common: {
    search: 'Search', book: 'Book now', cancel: 'Cancel', confirm: 'Confirm',
    loading: 'Loading...', perDay: '/ day', deposit: 'Deposit',
    total: 'Total', from: 'From', reviews: 'reviews', noResults: 'No results found',
  },
  nav: { home: 'Home', vehicles: 'Vehicles', orders: 'My bookings', account: 'Account' },
  search: {
    title: 'Rent cars & motorbikes in Northern Thailand', city: 'City', category: 'Category',
    pickupDate: 'Pick-up date', returnDate: 'Return date', priceRange: 'Price range',
  },
  order: {
    status: {
      pending_payment: 'Awaiting payment', confirmed: 'Confirmed', picked_up: 'Picked up',
      in_progress: 'In use', returned: 'Returned', completed: 'Completed',
      cancelled: 'Cancelled', disputed: 'Disputed', refunded: 'Refunded',
    },
  },
};
