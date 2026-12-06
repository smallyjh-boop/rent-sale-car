export default function MerchantHome() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-16">
      <h1 className="text-2xl font-bold">商户后台 · Merchant Dashboard</h1>
      <ul className="mt-6 space-y-2 text-slate-600">
        <li>· 车队管理 / Fleet</li>
        <li>· 库存日历 / Availability</li>
        <li>· 订单处理 / Orders</li>
        <li>· 交接单 / Handover</li>
        <li>· 结算 / Settlements</li>
      </ul>
      <p className="mt-8 text-sm text-slate-500">Week 3 实现</p>
    </main>
  );
}
