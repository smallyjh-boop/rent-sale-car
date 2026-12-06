/**
 * 支付服务层
 *
 * 支持三种支付模式：
 * - online_full：全额线上（小额）
 * - split：拆单（线上收佣金+押金，线下收余款）
 * - offline_full：全额线下（佣金走台账）
 *
 * 网关双模式：未配置 OMISE_SECRET_KEY 时走 mock。
 */
import { sb } from './supabase';

export type PaymentMode = 'mock' | 'omise';

export function getGatewayMode(): PaymentMode {
  return process.env.OMISE_SECRET_KEY ? 'omise' : 'mock';
}

export interface ChargeResult {
  success: boolean;
  chargeId: string;
  mode: PaymentMode;
  message: string;
}

/** 线上扣款（信用卡 / PromptPay） */
export async function createOnlineCharge(params: {
  orderId: string;
  amount: number;
  currency?: string;
}): Promise<ChargeResult> {
  const mode = getGatewayMode();

  if (mode === 'mock') {
    return {
      success: true,
      chargeId: 'mock_chrg_' + Date.now().toString(36),
      mode: 'mock',
      message: '模拟支付成功（未配置 Omise 密钥）',
    };
  }

  const res = await fetch('https://api.omise.co/charges', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Basic ' + Buffer.from(process.env.OMISE_SECRET_KEY + ':').toString('base64'),
    },
    body: JSON.stringify({
      amount: Math.round(params.amount * 100),
      currency: (params.currency ?? 'THB').toLowerCase(),
      description: 'Order ' + params.orderId,
      metadata: { order_id: params.orderId },
    }),
  });

  const json = await res.json() as { id?: string; status?: string; message?: string };
  if (!res.ok || json.status !== 'successful') {
    return { success: false, chargeId: json.id ?? '', mode, message: json.message ?? '支付失败' };
  }
  return { success: true, chargeId: json.id ?? '', mode, message: '支付成功' };
}

/** 押金冻结（Omise capture:false；mock 直接成功） */
export async function holdDeposit(params: {
  orderId: string;
  amount: number;
}): Promise<ChargeResult> {
  const mode = getGatewayMode();
  if (mode === 'mock') {
    return {
      success: true,
      chargeId: 'mock_deposit_' + Date.now().toString(36),
      mode: 'mock',
      message: '模拟押金冻结',
    };
  }

  const res = await fetch('https://api.omise.co/charges', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Basic ' + Buffer.from(process.env.OMISE_SECRET_KEY + ':').toString('base64'),
    },
    body: JSON.stringify({
      amount: Math.round(params.amount * 100),
      currency: 'thb',
      capture: false,
      description: 'Deposit for order ' + params.orderId,
      metadata: { order_id: params.orderId, type: 'deposit' },
    }),
  });

  const json = await res.json() as { id?: string };
  if (!res.ok) return { success: false, chargeId: '', mode, message: '押金冻结失败' };
  return { success: true, chargeId: json.id ?? '', mode, message: '押金已冻结' };
}

/** 押金释放 / 部分扣除 */
export async function releaseDeposit(params: {
  chargeId: string;
  deductionAmount?: number;
}): Promise<ChargeResult> {
  const mode = getGatewayMode();
  if (mode === 'mock') {
    return { success: true, chargeId: params.chargeId, mode, message: '模拟押金释放' };
  }

  const captureAmount = params.deductionAmount ? Math.round(params.deductionAmount * 100) : 0;
  const res = await fetch(`https://api.omise.co/charges/${params.chargeId}/capture`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Basic ' + Buffer.from(process.env.OMISE_SECRET_KEY + ':').toString('base64'),
    },
    body: JSON.stringify({ amount: captureAmount }),
  });

  if (!res.ok) return { success: false, chargeId: params.chargeId, mode, message: '押金释放失败' };
  return { success: true, chargeId: params.chargeId, mode, message: '押金已处理' };
}

/**
 * Slip 凭证核验（泰国银行转账凭证）
 * 未配置 SLIP_API_KEY 时返回 needsManualReview=true
 */
export interface SlipVerifyResult {
  verified: boolean;
  needsManualReview: boolean;
  transactionRef?: string;
  amount?: number;
  message: string;
}

export async function verifySlip(params: {
  slipUrl: string;
  expectedAmount: number;
}): Promise<SlipVerifyResult> {
  const apiKey = process.env.SLIP_API_KEY;

  if (!apiKey) {
    return {
      verified: false,
      needsManualReview: true,
      message: '未配置 Slip 核验服务，需人工审核',
    };
  }

  try {
    // 兼容 EasySlip / SlipOK 的通用调用格式
    const res = await fetch('https://developer.easyslip.com/api/v1/verify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + apiKey,
      },
      body: JSON.stringify({ payload: params.slipUrl }),
    });
    const json = await res.json() as {
      status?: number;
      message?: string;
      data?: { amount?: { amount?: number }; transRef?: string };
    };

    if (json.status !== 200 || !json.data) {
      return { verified: false, needsManualReview: true, message: json.message ?? '核验失败' };
    }

    const amount = json.data.amount?.amount ?? 0;
    const amountMatches = Math.abs(amount - params.expectedAmount) < 1;

    return {
      verified: amountMatches,
      needsManualReview: !amountMatches,
      transactionRef: json.data.transRef,
      amount,
      message: amountMatches ? '凭证核验通过' : `金额不符：凭证 ${amount}，应为 ${params.expectedAmount}`,
    };
  } catch (e) {
    return {
      verified: false,
      needsManualReview: true,
      message: '核验服务异常，转人工审核',
    };
  }
}
