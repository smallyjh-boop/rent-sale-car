import { describe, it, expect } from 'vitest';
import { calcRentalPrice, calcCommission, calcRefundRate, calcDays } from './pricing';

describe('calcRentalPrice — 阶梯计价', () => {
  const base = { dailyRate: 280, weeklyRate: 1680, monthlyRate: 5200 };

  it('按日计价（不足7天）', () => {
    expect(calcRentalPrice({ ...base, days: 1 })).toBe(280);
    expect(calcRentalPrice({ ...base, days: 5 })).toBe(1400);
  });

  it('满7天按周租', () => {
    expect(calcRentalPrice({ ...base, days: 7 })).toBe(1680);
    expect(calcRentalPrice({ ...base, days: 14 })).toBe(3360);
  });

  it('满30天按月租', () => {
    expect(calcRentalPrice({ ...base, days: 30 })).toBe(5200);
    expect(calcRentalPrice({ ...base, days: 60 })).toBe(10400);
  });

  it('月租 + 余数组合（35天 = 1月 + 5天）', () => {
    expect(calcRentalPrice({ ...base, days: 35 })).toBe(5200 + 1400);
  });

  it('无周租/月租时全部按日计价', () => {
    expect(calcRentalPrice({ dailyRate: 300, days: 10 })).toBe(3000);
  });

  it('0 天或负数返回 0', () => {
    expect(calcRentalPrice({ ...base, days: 0 })).toBe(0);
    expect(calcRentalPrice({ ...base, days: -1 })).toBe(0);
  });
});

describe('calcCommission — 佣金计算', () => {
  it('15% 佣金', () => {
    expect(calcCommission(1000, 0.15)).toEqual({ commission: 150, payout: 850 });
  });

  it('12% 佣金', () => {
    expect(calcCommission(2000, 0.12)).toEqual({ commission: 240, payout: 1760 });
  });

  it('9% 佣金（战略伙伴）', () => {
    expect(calcCommission(10000, 0.09)).toEqual({ commission: 900, payout: 9100 });
  });

  it('佣金 + 商户收入 = 总额', () => {
    const r = calcCommission(3333.33, 0.15);
    expect(Math.round((r.commission + r.payout) * 100) / 100).toBe(3333.33);
  });
});

describe('calcRefundRate — 取消退款政策', () => {
  const pickup = new Date('2026-12-10T12:00:00Z');

  it('24小时前取消：全额退款', () => {
    expect(calcRefundRate(pickup, new Date('2026-12-09T12:00:00Z'))).toBe(1);
    expect(calcRefundRate(pickup, new Date('2026-12-01T00:00:00Z'))).toBe(1);
  });

  it('24小时内取消：退 50%', () => {
    expect(calcRefundRate(pickup, new Date('2026-12-10T00:00:00Z'))).toBe(0.5);
  });

  it('已过取车时间：不退', () => {
    expect(calcRefundRate(pickup, new Date('2026-12-11T00:00:00Z'))).toBe(0);
  });
});

describe('calcDays — 租期天数', () => {
  it('3 天租期', () => {
    expect(calcDays(new Date('2026-12-10'), new Date('2026-12-13'))).toBe(3);
  });

  it('同一天返回 0', () => {
    expect(calcDays(new Date('2026-12-10'), new Date('2026-12-10'))).toBe(0);
  });

  it('跨月正确计算', () => {
    expect(calcDays(new Date('2026-12-28'), new Date('2027-01-03'))).toBe(6);
  });
});
