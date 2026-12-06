import type { Messages } from './th';

export const zh: Messages = {
  common: {
    search: '搜索', book: '立即预订', cancel: '取消', confirm: '确认',
    loading: '加载中...', perDay: '/ 天', deposit: '押金',
    total: '合计', from: '起', reviews: '条评价', noResults: '未找到结果',
  },
  nav: { home: '首页', vehicles: '车辆', orders: '我的订单', account: '我的' },
  search: {
    title: '泰北租车与摩托车预订', city: '城市', category: '车型',
    pickupDate: '取车日期', returnDate: '还车日期', priceRange: '价格区间',
  },
  order: {
    status: {
      pending_payment: '待支付', confirmed: '已确认', picked_up: '已取车',
      in_progress: '使用中', returned: '已还车', completed: '已完成',
      cancelled: '已取消', disputed: '争议中', refunded: '已退款',
    },
  },
};
