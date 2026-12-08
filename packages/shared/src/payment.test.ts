import { describe, it, expect } from 'vitest';
import {
  calcSplitPayment, calcOfflineFullPayment,
  getCommissionRateByOrderCount, getPaymentMethodsByScope,
  ONLINE_FULL_THRESHOLD, COMMISSION_TIERS,
} from './payment';

describe('calcSplitPayment — 拆单逻辑', () => {
  it('小额订单（总额 < 3000）：全额线上', () => {
    const r = calcSplitPayment({ subtotal: 280, deposit: 2000, commissionRate: 0.15 });
    expect(r.totalAmount).toBe(2280);
    expect(r.mode).toBe('online_full');
    expect(r.onlineAmount).toBe(2280);
    expect(r.offlineAmount).toBe(0);
  });

  it('阈值边界（恰好 3000）：走拆单', () => {
    const r = calcSplitPayment({ subtotal: 1000, deposit: 2000, commissionRate: 0.15 });
    expect(r.totalAmount).toBe(3000);
    expect(r.mode).toBe('split');
  });

  it('中额订单：线上 = 佣金 + 押金', () => {
    const r = calcSplitPayment({ subtotal: 840, deposit: 3000, commissionRate: 0.15 });
    expect(r.commission).toBe(126);
    expect(r.totalAmount).toBe(3840);
    expect(r.onlineAmount).toBe(3126);
    expect(r.offlineAmount).toBe(714);
    expect(r.mode).toBe('split');
  });

  it('大额订单（汽车月租）', () => {
    const r = calcSplitPayment({ subtotal: 22000, deposit: 8000, commissionRate: 0.12 });
    expect(r.commission).toBe(2640);
    expect(r.totalAmount).toBe(30000);
    expect(r.onlineAmount).toBe(10640);
    expect(r.offlineAmount).toBe(19360);
  });

  it('线上 + 线下 恒等于订单总额', () => {
    for (const c of [
      { subtotal: 100, deposit: 0, commissionRate: 0.15 },
      { subtotal: 840, deposit: 3000, commissionRate: 0.15 },
      { subtotal: 22000, deposit: 8000, commissionRate: 0.12 },
      { subtotal: 50000, deposit: 15000, commissionRate: 0.09 },
    ]) {
      const r = calcSplitPayment(c);
      expect(Math.round((r.onlineAmount + r.offlineAmount) * 100) / 100).toBe(r.totalAmount);
    }
  });

  it('核心保证：线上金额始终 >= 佣金', () => {
    for (const c of [
      { subtotal: 100, deposit: 0, commissionRate: 0.15 },
      { subtotal: 280, deposit: 3000, commissionRate: 0.15 },
      { subtotal: 840, deposit: 3000, commissionRate: 0.15 },
      { subtotal: 5200, deposit: 3000, commissionRate: 0.15 },
      { subtotal: 22000, deposit: 8000, commissionRate: 0.12 },
      { subtotal: 50000, deposit: 15000, commissionRate: 0.09 },
    ]) {
      const r = calcSplitPayment(c);
      expect(r.onlineAmount).toBeGreaterThanOrEqual(r.commission);
    }
  });

  it('拆单显著降低支付手续费', () => {
    const r = calcSplitPayment({ subtotal: 22000, deposit: 8000, commissionRate: 0.12 });
    const fullFee = r.totalAmount * 0.03;
    expect(r.estimatedOnlineFee).toBeLessThan(fullFee);
    expect(fullFee - r.estimatedOnlineFee).toBeGreaterThan(500);
  });
});

describe('calcOfflineFullPayment — 全额线下', () => {
  it('线上 0，线下全额，佣金走台账', () => {
    const r = calcOfflineFullPayment({ subtotal: 10000, deposit: 5000, commissionRate: 0.15 });
    expect(r.commission).toBe(1500);
    expect(r.onlineAmount).toBe(0);
    expect(r.offlineAmount).toBe(15000);
    expect(r.mode).toBe('offline_full');
  });
});

describe('getCommissionRateByOrderCount — 阶梯佣金', () => {
  it('0-9 单：15%', () => {
    expect(getCommissionRateByOrderCount(0)).toBe(0.15);
    expect(getCommissionRateByOrderCount(9)).toBe(0.15);
  });
  it('10-29 单：13%', () => {
    expect(getCommissionRateByOrderCount(10)).toBe(0.13);
    expect(getCommissionRateByOrderCount(29)).toBe(0.13);
  });
  it('30-59 单：11%', () => {
    expect(getCommissionRateByOrderCount(30)).toBe(0.11);
    expect(getCommissionRateByOrderCount(59)).toBe(0.11);
  });
  it('60+ 单：9%', () => {
    expect(getCommissionRateByOrderCount(60)).toBe(0.09);
    expect(getCommissionRateByOrderCount(1000)).toBe(0.09);
  });
  it('阶梯档位单调递减', () => {
    for (let i = 1; i < COMMISSION_TIERS.length; i++) {
      expect(COMMISSION_TIERS[i]!.rate).toBeLessThan(COMMISSION_TIERS[i - 1]!.rate);
    }
  });
});

describe('getPaymentMethodsByScope — 支付方式', () => {
  it('线上 3 种', () => {
    const online = getPaymentMethodsByScope('online');
    expect(online).toHaveLength(3);
    expect(online.map(m => m.code)).toContain('credit_card');
    expect(online.map(m => m.code)).toContain('promptpay');
    expect(online.map(m => m.code)).toContain('bank_transfer_platform');
  });

  it('线下 2 种，且零手续费', () => {
    const offline = getPaymentMethodsByScope('offline');
    expect(offline).toHaveLength(2);
    offline.forEach(m => expect(m.feeRate).toBe(0));
  });

  it('银行转账到平台零手续费', () => {
    const bt = getPaymentMethodsByScope('online').find(m => m.code === 'bank_transfer_platform');
    expect(bt?.feeRate).toBe(0);
  });
});
