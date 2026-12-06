import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { getBrowserClient } from '@repo/database';
import { formatTHB } from '@repo/shared';

interface O {
  id: string; order_number: string; status: string;
  pickup_date: string; return_date: string; days_count: number;
  total_amount: number;
  vehicles: { make: string; model: string; category: string };
}

const STATUS_TONE: Record<string, string> = {
  pending_payment: '#ca8a04', confirmed: '#2563eb', picked_up: '#2563eb',
  in_progress: '#2563eb', completed: '#059669', cancelled: '#dc2626',
};

export default function OrdersScreen() {
  const router = useRouter();
  const [orders, setOrders] = useState<O[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const client = getBrowserClient();
      const { data: { session } } = await client.auth.getSession();
      if (!session) { setLoading(false); return; }
      fetch('/api/v1/orders', { headers: { Authorization: 'Bearer ' + session.access_token } })
        .then(r => r.json())
        .then(j => { if (j.success) setOrders(j.data); setLoading(false); })
        .catch(() => setLoading(false));
    })();
  }, []);

  return (
    <View style={styles.container}>
      {loading ? (
        <Text style={styles.empty}>加载中...</Text>
      ) : orders.length === 0 ? (
        <Text style={styles.empty}>暂无订单</Text>
      ) : (
        <FlatList
          data={orders}
          keyExtractor={o => o.id}
          contentContainerStyle={{ padding: 16, gap: 12 }}
          renderItem={({ item }) => (
            <TouchableOpacity style={styles.card} onPress={() => router.push('/order/' + item.id)}>
              <View style={styles.row}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{item.vehicles.make} {item.vehicles.model}</Text>
                  <Text style={styles.date}>{item.pickup_date} → {item.return_date}（{item.days_count}天）</Text>
                  <Text style={styles.num}>订单号 {item.order_number}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={[styles.status, { color: STATUS_TONE[item.status] ?? '#64748b' }]}>{item.status}</Text>
                  <Text style={styles.amount}>{formatTHB(item.total_amount)}</Text>
                </View>
              </View>
            </TouchableOpacity>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  empty: { textAlign: 'center', marginTop: 80, color: '#64748b' },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 14 },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  name: { fontWeight: '600', fontSize: 15 },
  date: { color: '#64748b', fontSize: 13, marginTop: 2 },
  num: { color: '#94a3b8', fontSize: 11, marginTop: 2 },
  status: { fontWeight: '600', fontSize: 13 },
  amount: { fontWeight: '700', fontSize: 16, color: '#2563eb', marginTop: 2 },
});
