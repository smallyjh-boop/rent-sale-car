const thDict = {
  common: {
    search: 'ค้นหา', book: 'จอง', cancel: 'ยกเลิก', confirm: 'ยืนยัน',
    loading: 'กำลังโหลด...', perDay: '/ วัน', deposit: 'เงินมัดจำ',
    total: 'รวม', from: 'เริ่มต้น', reviews: 'รีวิว', noResults: 'ไม่พบผลลัพธ์',
  },
  nav: { home: 'หน้าแรก', vehicles: 'รถ', orders: 'การจองของฉัน', account: 'บัญชี' },
  search: {
    title: 'จองรถและมอเตอร์ไซค์ในภาคเหนือ', city: 'เมือง', category: 'ประเภทรถ',
    pickupDate: 'วันที่รับรถ', returnDate: 'วันที่คืนรถ', priceRange: 'ช่วงราคา',
  },
  order: {
    status: {
      pending_payment: 'รอชำระเงิน', confirmed: 'ยืนยันแล้ว', picked_up: 'รับรถแล้ว',
      in_progress: 'กำลังใช้งาน', returned: 'คืนรถแล้ว', completed: 'เสร็จสิ้น',
      cancelled: 'ยกเลิกแล้ว', disputed: 'มีข้อพิพาท', refunded: 'คืนเงินแล้ว',
    },
  },
};

export type Messages = typeof thDict;
export const th: Messages = thDict;
