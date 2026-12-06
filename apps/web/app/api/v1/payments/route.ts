import type { NextRequest } from 'next/server';
import { getUserFromRequest } from '@repo/database';
import { calcSplitPayment, calcOfflineFullPayment, PAYMENT_METHODS } from '@repo/shared';
import type { PaymentMethodType } from '@repo/shared';
import { sb } from '@/lib/server/supabase';
import { ok, fail, errUnhandled } from '@/lib/api/response';
import { createOnlineCharge, holdDeposit, getGatewayMode } from '@/lib/server/payment';

interface PayBody {
  orderId: string;
  method: PaymentMethodType;
  /** 仅 bank_transfer_platform 时：凭证图片 URL */
  slipUrl?: string;
}

export async function POST(req: NextRequest) {
  try {
    const user = await getUserFromRequest(sb(), req);
    if (!user) return fail(401, 'UNAUTHORIZED', '请先登录');

    const body = (await req.json()) as PayBody;
    if (!body.orderId || !body.method) return fail(400, 'MISSING_FIELDS', 'orderId, method 必填');

    const methodDef = PAYMENT_METHODS.find(m => m.code === body.method);
    if (!methodDef) return fail(400, 'INVALID_METHOD', '不支持的支付方式');
    if (methodDef.scope !== 'online') return fail(400, 'WRONG_SCOPE', '线下支付方式不在此接口处理');

    const { data: order } = await sb()
      .from('orders')
      .select('id, user_id, status, subtotal, deposit_amount, commission_rate, total_amount, online_amount, offline_amount, payment_mode')
      .eq('id', body.orderId)
      .single();

    if (!order) return fail(404, 'NOT_FOUND', '订单不存在');
    if (order.user_id !== user.id) return fail(403, 'FORBIDDEN', '无权支付此订单');
    if (order.status !== 'pending_payment') return fail(400, 'INVALID_STATUS', '订单状态不可支付');

    // 计算拆单（若订单已有金额则以订单为准）
    const split = calcSplitPayment({
      subtotal: Number(order.subtotal),
      deposit: Number(order.deposit_amount),
      commissionRate: Number(order.commission_rate),
    });
    const payAmount = Number(order.online_amount) > 0 ? Number(order.online_amount) : split.onlineAmount;

    // ---- 银行转账（到平台）：走凭证核验流程 ----
    if (body.method === 'bank_transfer_platform') {
      if (!body.slipUrl) return fail(400, 'MISSING_SLIP', '银行转账需上传凭证图片');

      const { data: payment, error: pErr } = await sb()
        .from('order_payments')
        .insert({
          order_id: order.id,
          scope: 'online',
          method: body.method,
          amount: payAmount,
          status: 'pending',
          slip_url: body.slipUrl,
          gateway: 'manual_slip',
        })
        .select()
        .single();

      if (pErr) return fail(400, 'CREATE_FAILED', pErr.message);

      // 进入人工核验队列
      await sb().from('offline_payment_verifications').insert({
        order_payment_id: payment.id,
        order_id: order.id,
        submitted_by: user.id,
        slip_url: body.slipUrl,
        amount: payAmount,
        status: 'pending',
      });

      return ok({
        orderId: order.id,
        status: 'awaiting_verification',
        message: '转账凭证已提交，等待平台核验（通常 1 小时内）',
        amount: payAmount,
      });
    }

    // ---- 信用卡 / PromptPay：走网关 ----
    const charge = await createOnlineCharge({ orderId: order.id, amount: payAmount });

    if (!charge.success) {
      await sb().from('order_payments').insert({
        order_id: order.id, scope: 'online', method: body.method,
        amount: payAmount, status: 'failed',
        gateway: charge.mode, gateway_charge_id: charge.chargeId,
      });
      return fail(402, 'PAYMENT_FAILED', charge.message);
    }

    // 记录租车费支付
    await sb().from('order_payments').insert({
      order_id: order.id, scope: 'online', method: body.method,
      amount: payAmount, status: 'completed',
      gateway: charge.mode, gateway_charge_id: charge.chargeId,
      paid_at: new Date().toISOString(),
    });

    // 冻结押金（拆单模式下押金已含在线上金额，需单独记录冻结）
    let depositChargeId: string | null = null;
    if (Number(order.deposit_amount) > 0) {
      const dep = await holdDeposit({ orderId: order.id, amount: Number(order.deposit_amount) });
      if (dep.success) {
        depositChargeId = dep.chargeId;
        await sb().from('deposits').upsert({
          order_id: order.id,
          amount: order.deposit_amount,
          status: 'held',
          held_at: new Date().toISOString(),
        }, { onConflict: 'order_id' });
      }
    }

    // 更新订单：确认 + 记录佣金台账
    await sb().from('orders')
      .update({ status: 'confirmed', payment_status: 'paid' })
      .eq('id', order.id);

    // 记录佣金（线上定金模式：佣金已含在线上款中，立即标记已收）
    await sb().rpc('record_commission', {
      p_order_id: order.id,
      p_channel: 'online_deposit',
    });

    // 通知
    await sb().from('notifications').insert({
      user_id: user.id,
      type: 'payment',
      title: '支付成功',
      body: '订单已确认，线上已付 ' + payAmount + ' 泰铢' +
        (split.offlineAmount > 0 ? '，取车时需向车行支付 ' + split.offlineAmount + ' 泰铢' : ''),
      data: { order_id: order.id },
    });

    return ok({
      orderId: order.id,
      mode: getGatewayMode(),
      paymentMode: split.mode,
      onlinePaid: payAmount,
      offlineToPay: split.offlineAmount,
      depositChargeId,
      message: '支付成功，订单已确认',
    });
  } catch (e) { return errUnhandled(e); }
}
