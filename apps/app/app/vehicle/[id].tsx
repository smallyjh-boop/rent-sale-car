import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

interface V {
  id: string; make: string; model: string; year: number;
  category: string; daily_rate: number; weekly_rate: number | null; monthly_rate: number | null;
  deposit_amount: number; engine_cc: number | null; transmission: string | null; seats: number;
  features: string[]; color: string | null;
  merchants: { business_name: string; address: string | null; rating_avg: number; review_count: number; phone: string | null };
}

export default function VehicleDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [v, setV] = useState<V | null>(null);

  useEffect(() => {
    fetch('/api/v1/vehicles/' + id)
      .then(r => r.json())
      .then(j => { if (j.success) setV(j.data); })
      .catch(() => {});
  }, [id]);

  if (!v) return <View style={styles.center}><Text>加载中...</Text></View>;

  return (
    <ScrollView style={styles.container}>
      <View style={styles.hero}>
        <Text style={{ fontSize: 48 }}>{v.category === 'motorcycle' ? '🏍️' : '🚗'}</Text>
      </View>
      <View style={styles.body}>
        <Text style={styles.name}>{v.make} {v.model}</Text>
        <Text style={styles.sub}>{v.year} · {v.color ?? ''} {v.engine_cc ? '· ' + v.engine_cc + 'cc' : ''} {v.seats ? '· ' + v.seats + '座' : ''}</Text>

        <View style={styles.stats}>
          <Text style={styles.price}>฿{v.daily_rate}<Text style={styles.per}> / 天</Text></Text>
          <Text style={styles.deposit}>押金 ฿{v.deposit_amount}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>租车行</Text>
          <Text>{v.merchants.business_name}</Text>
          <Text style={styles.rating}>★ {Number(v.merchants.rating_avg).toFixed(1)} ({v.merchants.review_count} 评价)</Text>
          {v.merchants.address ? <Text style={styles.addr}>{v.merchants.address}</Text> : null}
          {v.merchants.phone ? <Text style={styles.addr}>{v.merchants.phone}</Text> : null}
        </View>

        {v.features?.length > 0 && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>配置</Text>
            <Text>{v.features.join(' · ')}</Text>
          </View>
        )}

        <TouchableOpacity style={styles.button} onPress={() => router.push('/booking/' + v.id)}>
          <Text style={styles.buttonText}>立即预订</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  hero: { height: 200, backgroundColor: '#e2e8f0', alignItems: 'center', justifyContent: 'center' },
  body: { padding: 16, gap: 12 },
  name: { fontSize: 22, fontWeight: '700' },
  sub: { color: '#64748b', marginTop: 2 },
  stats: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  price: { fontSize: 26, fontWeight: '700', color: '#2563eb' },
  per: { fontSize: 13, color: '#94a3b8' },
  deposit: { color: '#64748b' },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 14, marginTop: 4 },
  cardTitle: { fontWeight: '600', marginBottom: 4, color: '#334155' },
  rating: { color: '#ca8a04', marginTop: 2 },
  addr: { color: '#64748b', marginTop: 2 },
  button: { backgroundColor: '#2563eb', padding: 16, borderRadius: 10, alignItems: 'center', marginTop: 8 },
  buttonText: { color: '#fff', fontWeight: '600', fontSize: 16 },
});
