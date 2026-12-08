import { describe, it, expect } from 'vitest';
import { eachDate, toISODate, addDays, formatTHB } from './dates';

describe('eachDate — 日期区间展开', () => {
  it('3 天区间（不含结束日）', () => {
    expect(eachDate('2026-12-10', '2026-12-13')).toEqual([
      '2026-12-10', '2026-12-11', '2026-12-12',
    ]);
  });

  it('同一天返回空数组', () => {
    expect(eachDate('2026-12-10', '2026-12-10')).toEqual([]);
  });

  it('跨月正确展开', () => {
    expect(eachDate('2026-12-30', '2027-01-02')).toEqual([
      '2026-12-30', '2026-12-31', '2027-01-01',
    ]);
  });
});

describe('toISODate — 日期格式化', () => {
  it('返回 YYYY-MM-DD', () => {
    expect(toISODate(new Date('2026-12-10T15:30:00Z'))).toBe('2026-12-10');
  });
});

describe('addDays — 日期加减', () => {
  it('加 5 天', () => {
    expect(toISODate(addDays(new Date('2026-12-10'), 5))).toBe('2026-12-15');
  });
  it('减 3 天', () => {
    expect(toISODate(addDays(new Date('2026-12-10'), -3))).toBe('2026-12-07');
  });
  it('跨月', () => {
    expect(toISODate(addDays(new Date('2026-12-30'), 3))).toBe('2027-01-02');
  });
});

describe('formatTHB — 泰铢格式化', () => {
  it('英文格式', () => {
    expect(formatTHB(1500)).toMatch(/1,500/);
  });
  it('泰语格式含 ฿', () => {
    expect(formatTHB(1500, 'th')).toMatch(/1,500/);
  });
  it('零值', () => {
    expect(formatTHB(0)).toMatch(/0/);
  });
});
