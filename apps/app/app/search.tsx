import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Image } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';

interface V {
  id: string; make: string; model: string; year: number;
  daily_rate: number; deposit_amount: number; category: string;
  images: string[];
  merchants: { business_name: string; rating_avg: number; review_count: number };
}

export default function SearchScreen() {
  const router = useRouter();
  const sp = useLocalSearchParams();
  const [items, setItems] = useState<V[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const qs = new URLSearchParams();
    Object.entries(sp).forEach(([k, v]) => { if (v) qs.set(k, String(v)); });
    qs.set('limit', '30');
    fetch('/api/v1/vehicles?' + qs.toString())
      .then(r => r.json())
      .then(j => { if (j.success) setItems(j.data); setLoading(false); })
      .catch(() => setLoading(false));
  }, [sp]);

  return (
    <View style={styles.container}>
      {loading ? (
        <Text style={styles.empty}>加载中...</Text>
      ) : items.length === 0 ? (
        <Text style={styles.empty}>未找到符合条件的车辆</Text>
      ) : (
        <FlatList
          data={items}
          keyExtractor={v => v.id}
          contentContainerStyle={{ padding: 16, gap: 12 }}
          renderItem={({ item }) => (
            <TouchableOpacity style={styles.card} onPress={() => router.push('/vehicle/' + item.id)}>
              <View style={styles.thumb}>
                {item.images?.length > 0
                  ? <Image source={{ uri: item.images[0] }} style={styles.img} />
                  : <Text style={{ fontSize: 28 }}>{item.category === 'motorcycle' ? '🏍️' : '🚗'}</Text>}
              </View>
              <View style={styles.info}>
                <Text style={styles.name}>{item.make} {item.model}</Text>
                <Text style={styles.shop}>{item.merchants?.business_name}</Text>
                <Text style={styles.rating}>★ {Number(item.merchants?.rating_avg).toFixed(1)} ({item.merchants?.review_count})</Text>
              </View>
              <View style={styles.priceCol}>
                <Text style={styles.price}>฿{item.daily_rate}</Text>
                <Text style={styles.per}>/ 天</Text>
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
  card: { flexDirection: 'row', backgroundColor: '#fff', borderRadius: 12, padding: 12, gap: 12, alignItems: 'center' },
  thumb: { width: 80, height: 64, borderRadius: 8, backgroundColor: '#f1f5f9', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  img: { width: '100%', height: '100%' },
  info: { flex: 1 },
  name: { fontWeight: '600', fontSize: 15 },
  shop: { color: '#64748b', fontSize: 13, marginTop: 2 },
  rating: { color: '#ca8a04', fontSize: 12, marginTop: 2 },
  priceCol: { alignItems: 'flex-end' },
  price: { fontSize: 20, fontWeight: '700', color: '#2563eb' },
  per: { color: '#94a3b8', fontSize: 12 },
});
