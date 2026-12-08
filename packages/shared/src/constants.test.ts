import { describe, it, expect } from 'vitest';
import { CITIES, VEHICLE_CATEGORIES, CANCELLATION_POLICY, DEFAULT_COMMISSION, INVENTORY_LOCK_MINUTES, REFERRAL } from './constants';

describe('CITIES — 泰北城市', () => {
  it('包含 4 个城市', () => {
    expect(CITIES).toHaveLength(4);
  });
  it('城市代码正确', () => {
    const codes = CITIES.map(c => c.code);
    expect(codes).toContain('chiang_mai');
    expect(codes).toContain('chiang_rai');
    expect(codes).toContain('pai');
    expect(codes).toContain('mae_hong_son');
  });
  it('每个城市有三语名称', () => {
    CITIES.forEach(c => {
      expect(c.name).toBeTruthy();
      expect(c.nameTh).toBeTruthy();
      expect(c.nameZh).toBeTruthy();
    });
  });
});

describe('VEHICLE_CATEGORIES', () => {
  it('包含摩托车和汽车', () => {
    expect(VEHICLE_CATEGORIES.map(v => v.code)).toEqual(['motorcycle', 'car']);
  });
});

describe('业务常量', () => {
  it('取消政策：24小时前免费', () => {
    expect(CANCELLATION_POLICY.freeBeforeHours).toBe(24);
    expect(CANCELLATION_POLICY.partialRefundRate).toBe(0.5);
    expect(CANCELLATION_POLICY.noShowRefundRate).toBe(0);
  });

  it('默认佣金率', () => {
    expect(DEFAULT_COMMISSION.motorcycle).toBe(0.15);
    expect(DEFAULT_COMMISSION.car).toBe(0.12);
  });

  it('库存锁定窗口 15 分钟', () => {
    expect(INVENTORY_LOCK_MINUTES).toBe(15);
  });

  it('推荐奖励', () => {
    expect(REFERRAL.referrerReward).toBe(200);
    expect(REFERRAL.refereeReward).toBe(150);
  });
});
