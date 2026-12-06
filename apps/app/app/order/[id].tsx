import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { getBrowserClient } from '@repo/database';
import { formatTHB } from '@repo/shared';

interface OrderDetail {
  id: string; order_number: string; status: string; payment_status: string;
  pickup_date: string; return_date: string; days_count: number;
  subtotal: number; total_amount: number; deposit_amount: number;
  voucher_code: string | null; pickup_location: string | null;
  vehicles: { make: string; model: string; year: number; license_plate: string; category: string };
  merchants: { business_name: string; address: string | null; phone: string | null };
  deposits: { amount: number; status: string }[];
}

export default function OrderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [order, setOrder] = useState<OrderDetail | null>(null);

  useEffect(() => {
    (async () => {
      const client = getBrowserClient();
      const { data: { session } } = await client.auth.getSession();
      if (!session) return;
      fetch('/api/v1/orders/' + id, { headers: { Authorization: 'Bearer ' + session.access_token } })
        .then(r => r.json())
        .then(j => { if (j.success) setOrder(j.data); })
        .catch(() => {});
    })();
  }, [id]);

  if (!order) return <View style={styles.center}><Text>加载中...</Text></View>;

  const canPickup = order.status === 'confirmed';
  const canReturn = order.status === 'picked_up' || order.status === 'in_progress';

  return (
    <ScrollView style={styles.container}>
      <View style={styles.body}>
        <View style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.name}>{order.vehicles.make} {order.vehicles.model}</Text>
            <Text style={styles.status}>{order.status}</Text>
          </View>
          <Text style={styles.sub}>{order.vehicles.license_plate} · {order.merchants.business_name}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>取车凭证码</Text>
          <Text style={styles.voucher}>{order.voucher_code}</Text>
          <Text style={styles.hint}>取车/还车时出示此码给工作人员扫码</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>订单信息</Text>
          <View style={styles.infoRow}><Text style={styles.infoLabel}>订单号</Text><Text>{order.order_number}</Text></View>
          <View style={styles.infoRow}><Text style={styles.infoLabel}>租期</Text><Text>{order.pickup_date} → {order.return_date}（{order.days_count}天）</Text></View>
          <View style={styles.infoRow}><Text style={styles.infoLabel}>取车点</Text><Text>{order.pickup_location || order.merchants.address || '-'}</Text></View>
          {order.merchants.phone ? <View style={styles.infoRow}><Text style={styles.infoLabel}>联系电话</Text><Text>{order.merchants.phone}</Text></View> : null}
        </View>

        <View style={styles.card}>
          <View style={styles.infoRow}><Text style={styles.totalLabel}>车费合计</Text><Text style={styles.totalAmount}>{formatTHB(order.total_amount)}</Text></View>
          <View style={styles.infoRow}><Text style={styles.infoLabel}>押金（另收）</Text><Text>{formatTHB(order.deposit_amount)}</Text></View>
          {order.deposits[0] && (
            <View style={styles.infoRow}><Text style={styles.infoLabel}>押金状态</Text><Text>{order.deposits[0].status}</Text></View>
          )}
        </View>

        {(canPickup || canReturn) && (
          <TouchableOpacity style={styles.scanBtn} onPress={() => router.push('/scan')}>
            <Text style={styles.scanBtnText}>{canPickup ? '扫码取车' : '扫码还车'}</Text>
          </TouchableOpacity>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  body: { padding: 16, gap: 12 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 14 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { fontSize: 18, fontWeight: '600' },
  status: { color: '#2563eb', fontWeight: '600' },
  sub: { color: '#64748b', marginTop: 2 },
  label: { fontWeight: '600', color: '#334155', marginBottom: 4 },
  voucher: { fontSize: 24, fontWeight: '700', fontFamily: 'monospace', color: '#2563eb' },
  hint: { color: '#94a3b8', fontSize: 12, marginTop: 4 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  infoLabel: { color: '#64748b' },
  totalLabel: { fontWeight: '600', fontSize: 15 },
  totalAmount: { fontWeight: '700', fontSize: 17, color: '#2563eb' },
  scanBtn: { backgroundColor: '#2563eb', padding: 16, borderRadius: 10, alignItems: 'center', marginTop: 8 },
  scanBtnText: { color: '#fff', fontWeight: '600', fontSize: 16 },
});
