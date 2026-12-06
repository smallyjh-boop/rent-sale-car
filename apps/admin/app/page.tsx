export default function AdminHome() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-16">
      <h1 className="text-2xl font-bold">平台管理后台 · Admin</h1>
      <ul className="mt-6 space-y-2 text-slate-600">
        <li>· 商户审核</li>
        <li>· 订单监控 / 纠纷仲裁</li>
        <li>· 结算管理</li>
        <li>· 广告位管理</li>
        <li>· 数据看板</li>
      </ul>
      <p className="mt-8 text-sm text-slate-500">Week 4 实现</p>
    </main>
  );
}
