/** 支付方式 */
export type PaymentMethodType =
  | 'credit_card'
  | 'promptpay'
  | 'bank_transfer_platform'
  | 'bank_transfer_merchant'
  | 'cash_merchant';

export type PaymentScope = 'online' | 'offline';

export type PaymentMode = 'online_full' | 'split' | 'offline_full';

export interface PaymentMethodDef {
  code: PaymentMethodType;
  scope: PaymentScope;
  labelZh: string;
  labelTh: string;
  labelEn: string;
  /** 支付网关手续费率（0 = 无手续费） */
  feeRate: number;
}

export const PAYMENT_METHODS: PaymentMethodDef[] = [
  { code: 'credit_card',          scope: 'online',  labelZh: '信用卡',      labelTh: 'บัตรเครดิต',    labelEn: 'Credit card',  feeRate: 0.03 },
  { code: 'promptpay',            scope: 'online',  labelZh: 'PromptPay',   labelTh: 'พร้อมเพย์',     labelEn: 'PromptPay',    feeRate: 0.01 },
  { code: 'bank_transfer_platform', scope: 'online', labelZh: '银行转账',    labelTh: 'โอนผ่านธนาคาร', labelEn: 'Bank transfer', feeRate: 0 },
  { code: 'bank_transfer_merchant', scope: 'offline', labelZh: '转账给车行',  labelTh: 'โอนให้ร้าน',    labelEn: 'Transfer to shop', feeRate: 0 },
  { code: 'cash_merchant',        scope: 'offline', labelZh: '现金付车行',   labelTh: 'เงินสดที่ร้าน',  labelEn: 'Cash to shop', feeRate: 0 },
];

export function getPaymentMethodsByScope(scope: PaymentScope): PaymentMethodDef[] {
  return PAYMENT_METHODS.filter(m => m.scope === scope);
}

/** 小额全额线上阈值（泰铢） */
export const ONLINE_FULL_THRESHOLD = 3000;

export interface SplitPaymentInput {
  /** 租车费小计（不含押金） */
  subtotal: number;
  /** 押金 */
  deposit: number;
  /** 佣金率 */
  commissionRate: number;
}

export interface SplitPaymentResult {
  commission: number;
  /** 线上收取（佣金 + 押金） */
  onlineAmount: number;
  /** 线下收取（余款付商户） */
  offlineAmount: number;
  /** 订单总额（租车费 + 押金） */
  totalAmount: number;
  mode: PaymentMode;
  /** 线上支付手续费（按默认信用卡计，用于提示用户） */
  estimatedOnlineFee: number;
}

/**
 * 计算订单拆单金额
 *
 * 规则：
 * - 小额（总额 < 3000）：全额线上
 * - 大额：线上 = 佣金 + 押金，线下 = 余款
 *
 * 核心逻辑：线上收取的金额始终 >= 佣金，确保平台佣金永不落空。
 */
export function calcSplitPayment(input: SplitPaymentInput): SplitPaymentResult {
  const { subtotal, deposit, commissionRate } = input;
  const commission = round2(subtotal * commissionRate);
  const totalAmount = round2(subtotal + deposit);

  if (totalAmount < ONLINE_FULL_THRESHOLD) {
    return {
      commission,
      onlineAmount: totalAmount,
      offlineAmount: 0,
      totalAmount,
      mode: 'online_full',
      estimatedOnlineFee: round2(totalAmount * 0.03),
    };
  }

  const onlineAmount = round2(commission + deposit);
  const offlineAmount = round2(totalAmount - onlineAmount);

  return {
    commission,
    onlineAmount,
    offlineAmount,
    totalAmount,
    mode: 'split',
    estimatedOnlineFee: round2(onlineAmount * 0.03),
  };
}

/**
 * 全额线下模式（熟客/商户自带客户）
 * 平台不代收车费，但佣金仍需通过月度账单或预付额度收取
 */
export function calcOfflineFullPayment(input: SplitPaymentInput): SplitPaymentResult {
  const { subtotal, deposit, commissionRate } = input;
  const commission = round2(subtotal * commissionRate);
  const totalAmount = round2(subtotal + deposit);

  return {
    commission,
    onlineAmount: 0,
    offlineAmount: totalAmount,
    totalAmount,
    mode: 'offline_full',
    estimatedOnlineFee: 0,
  };
}

/** 阶梯佣金档位 */
export interface CommissionTier {
  minOrders: number;
  maxOrders: number | null;
  rate: number;
  labelZh: string;
}

export const COMMISSION_TIERS: CommissionTier[] = [
  { minOrders: 0,  maxOrders: 9,    rate: 0.15, labelZh: '新商户' },
  { minOrders: 10, maxOrders: 29,   rate: 0.13, labelZh: '稳定商户' },
  { minOrders: 30, maxOrders: 59,   rate: 0.11, labelZh: '优质商户' },
  { minOrders: 60, maxOrders: null, rate: 0.09, labelZh: '战略伙伴' },
];

/** 按近30天订单数获取佣金率 */
export function getCommissionRateByOrderCount(monthlyOrders: number): number {
  const tier = COMMISSION_TIERS.find(
    t => monthlyOrders >= t.minOrders && (t.maxOrders === null || monthlyOrders <= t.maxOrders),
  );
  return tier?.rate ?? 0.15;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
