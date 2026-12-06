import type { NextRequest } from 'next/server';
import { getUserFromRequest } from '@repo/database';
import { calcRentalPrice, calcSplitPayment, calcDays } from '@repo/shared';
import { sb } from '@/lib/server/supabase';
import { ok, fail, errUnhandled } from '@/lib/api/response';
import { generateOrderNumber } from '@/lib/server/order-number';

interface CreateOrderBody {
  vehicleId: string;
  pickupDate: string;
  returnDate: string;
  pickupLocation?: string;
  returnLocation?: string;
  notes?: string;
  /** 支付模式：split（默认）/ online_full / offline_full */
  preferredMode?: 'split' | 'online_full' | 'offline_full';
}

interface VehicleWithMerchant {
  id: string;
  merchant_id: string;
  daily_rate: number;
  weekly_rate: number | null;
  monthly_rate: number | null;
  deposit_amount: number;
  status: string;
  merchants: { commission_rate: number; status: string };
}

export async function POST(req: NextRequest) {
  try {
    const user = await getUserFromRequest(sb(), req);
    if (!user) return fail(401, 'UNAUTHORIZED', '请先登录');

    const body = (await req.json()) as CreateOrderBody;
    if (!body.vehicleId || !body.pickupDate || !body.returnDate) {
      return fail(400, 'MISSING_FIELDS', 'vehicleId, pickupDate, returnDate 必填');
    }

    const days = calcDays(new Date(body.pickupDate), new Date(body.returnDate));
    if (days <= 0) return fail(400, 'INVALID_DATES', 'returnDate 必须晚于 pickupDate');

    const { data: vehicle, error: vErr } = await sb()
      .from('vehicles')
      .select('id, merchant_id, daily_rate, weekly_rate, monthly_rate, deposit_amount, status, merchants(commission_rate, status)')
      .eq('id', body.vehicleId)
      .single();

    if (vErr || !vehicle) return fail(404, 'VEHICLE_NOT_FOUND', '车辆不存在');

    const v = vehicle as unknown as VehicleWithMerchant;
    if (v.status !== 'active') return fail(400, 'VEHICLE_INACTIVE', '车辆暂不可预订');
    if (v.merchants.status !== 'approved') return fail(400, 'MERCHANT_NOT_APPROVED', '租车行未审核');

    const subtotal = calcRentalPrice({
      dailyRate: v.daily_rate,
      weeklyRate: v.weekly_rate,
      monthlyRate: v.monthly_rate,
      days,
    });

    // 佣金率：优先用商户自定义，否则用默认
    const commissionRate = v.merchants.commission_rate;

    // 计算拆单
    const split = calcSplitPayment({
      subtotal,
      deposit: v.deposit_amount,
      commissionRate,
    });

    const orderNumber = await generateOrderNumber();
    const voucherCode = 'VCH' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 6).toUpperCase();

    const { data: order, error: oErr } = await sb()
      .from('orders')
      .insert({
        order_number: orderNumber,
        user_id: user.id,
        vehicle_id: v.id,
        merchant_id: v.merchant_id,
        pickup_date: body.pickupDate,
        return_date: body.returnDate,
        pickup_location: body.pickupLocation ?? null,
        return_location: body.returnLocation ?? null,
        days_count: days,
        daily_rate: v.daily_rate,
        subtotal,
        total_amount: split.totalAmount,
        deposit_amount: v.deposit_amount,
        commission_rate: commissionRate,
        commission_amount: split.commission,
        merchant_payout: subtotal - split.commission,
        // 拆单字段
        online_amount: split.onlineAmount,
        offline_amount: split.offlineAmount,
        payment_mode: split.mode,
        status: 'pending_payment',
        payment_status: 'unpaid',
        voucher_code: voucherCode,
        notes: body.notes ?? null,
      })
      .select()
      .single();

    if (oErr) {
      if (oErr.message.includes('VEHICLE_UNAVAILABLE'))
        return fail(409, 'VEHICLE_UNAVAILABLE', '该车辆在所选日期已被预订');
      return fail(400, 'CREATE_FAILED', oErr.message);
    }

    // 返回订单 + 拆单明细，前端据此展示支付方式
    return ok({
      order,
      paymentBreakdown: {
        subtotal,
        deposit: v.deposit_amount,
        commission: split.commission,
        onlineAmount: split.onlineAmount,
        offlineAmount: split.offlineAmount,
        totalAmount: split.totalAmount,
        mode: split.mode,
        estimatedOnlineFee: split.estimatedOnlineFee,
      },
    });
  } catch (e) {
    return errUnhandled(e);
  }
}

export async function GET(req: NextRequest) {
  try {
    const user = await getUserFromRequest(sb(), req);
    if (!user) return fail(401, 'UNAUTHORIZED', '请先登录');

    const { data, error } = await sb()
      .from('orders')
      .select('*, vehicles(make, model, year, images, category), merchants(business_name, business_name_en)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) return fail(400, 'QUERY_FAILED', error.message);
    return ok(data ?? []);
  } catch (e) {
    return errUnhandled(e);
  }
}
