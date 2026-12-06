import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { getBrowserClient } from '@repo/database';
import { formatTHB, calcDays, calcRentalPrice } from '@repo/shared';

interface V {
  id: string; make: string; model: string; year: number;
  daily_rate: number; weekly_rate: number | null; monthly_rate: number | null;
  deposit_amount: number;
  merchants: { business_name: string };
}

export default function BookingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [v, setV] = useState<V | null>(null);
  const [pickupDate, setPickupDate] = useState('');
  const [returnDate, setReturnDate] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch('/api/v1/vehicles/' + id)
      .then(r => r.json())
      .then(j => { if (j.success) setV(j.data); })
      .catch(() => {});
  }, [id]);

  const days = pickupDate && returnDate ? calcDays(new Date(pickupDate), new Date(returnDate)) : 0;
  const subtotal = v && days > 0
    ? calcRentalPrice({ dailyRate: v.daily_rate, weeklyRate: v.weekly_rate, monthlyRate: v.monthly_rate, days })
    : 0;

  async function book() {
    if (!v || !pickupDate || !returnDate || !phone) return;
    setLoading(true);
    try {
      const client = getBrowserClient();
      const { data: { session } } = await client.auth.getSession();
      if (!session) { Alert.alert('请先登录'); router.push('/(tabs)/profile'); return; }

      const res = await fetch('/api/v1/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + session.access_token,
        },
        body: JSON.stringify({ vehicleId: v.id, pickupDate, returnDate, phone }),
      });
      const j = await res.json();
      if (!j.success) throw new Error(j.error?.message ?? '预订失败');

      Alert.alert('预订成功', '订单号 ' + j.data.order_number, [
        { text: '查看订单', onPress: () => router.push('/(tabs)/orders') },
      ]);
    } catch (e) {
      Alert.alert('预订失败', e instanceof Error ? e.message : '未知错误');
    }
    setLoading(false);
  }

  if (!v) return <View style={styles.center}><Text>加载中...</Text></View>;

  return (
    <ScrollView style={styles.container}>
      <View style={styles.body}>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{v.make} {v.model}</Text>
          <Text style={styles.shop}>{v.merchants.business_name}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>取车日期</Text>
          <TextInput style={styles.input} placeholder="YYYY-MM-DD" value={pickupDate} onChangeText={setPickupDate} />
          <Text style={styles.label}>还车日期</Text>
          <TextInput style={styles.input} placeholder="YYYY-MM-DD" value={returnDate} onChangeText={setReturnDate} />
          <Text style={styles.label}>联系电话</Text>
          <TextInput style={styles.input} placeholder="+66..." value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
        </View>

        {days > 0 && (
          <View style={styles.summary}>
            <View style={styles.row}><Text>租期</Text><Text>{days} 天</Text></View>
            <View style={styles.row}><Text>日租</Text><Text>{formatTHB(v.daily_rate)}</Text></View>
            <View style={[styles.row, styles.totalRow]}><Text style={styles.totalLabel}>合计</Text><Text style={styles.totalAmount}>{formatTHB(subtotal)}</Text></View>
            <Text style={styles.deposit}>押金 ฿{v.deposit_amount}（取车时收取）</Text>
          </View>
        )}

        <TouchableOpacity style={styles.button} onPress={book} disabled={days <= 0 || loading}>
          <Text style={styles.buttonText}>{loading ? '处理中...' : '确认预订'}</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  body: { padding: 16, gap: 12 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 14 },
  cardTitle: { fontSize: 18, fontWeight: '600' },
  shop: { color: '#64748b', marginTop: 2 },
  label: { fontWeight: '600', color: '#334155', marginTop: 8, marginBottom: 4 },
  input: { borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 8, padding: 10, fontSize: 14 },
  summary: { backgroundColor: '#f1f5f9', borderRadius: 12, padding: 14, gap: 6 },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  totalRow: { borderTopWidth: 1, borderTopColor: '#cbd5e1', paddingTop: 6, marginTop: 4 },
  totalLabel: { fontWeight: '600', fontSize: 16 },
  totalAmount: { fontWeight: '700', fontSize: 18, color: '#2563eb' },
  deposit: { color: '#64748b', fontSize: 12 },
  button: { backgroundColor: '#2563eb', padding: 16, borderRadius: 10, alignItems: 'center', marginTop: 8 },
  buttonText: { color: '#fff', fontWeight: '600', fontSize: 16 },
});
