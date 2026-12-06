import { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { CITIES } from '@repo/shared';

export default function HomeScreen() {
  const router = useRouter();
  const [city, setCity] = useState('');
  const [category, setCategory] = useState('');

  function search() {
    const params: string[] = [];
    if (city) params.push('city=' + city);
    if (category) params.push('category=' + category);
    router.push('/search?' + params.join('&'));
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.hero}>
        <Text style={styles.title}>泰北租车</Text>
        <Text style={styles.subtitle}>清迈 · 清莱 · 拜县 · 夜丰颂</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>城市</Text>
        <View style={styles.chips}>
          {CITIES.map(c => (
            <TouchableOpacity key={c.code}
              style={[styles.chip, city === c.code && styles.chipActive]}
              onPress={() => setCity(city === c.code ? '' : c.code)}>
              <Text style={city === c.code ? styles.chipTextActive : styles.chipText}>
                {c.nameZh}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>车型</Text>
        <View style={styles.chips}>
          {['', 'motorcycle', 'car'].map(c => (
            <TouchableOpacity key={c || 'all'}
              style={[styles.chip, category === c && styles.chipActive]}
              onPress={() => setCategory(c)}>
              <Text style={category === c ? styles.chipTextActive : styles.chipText}>
                {c === '' ? '全部' : c === 'motorcycle' ? '摩托车' : '汽车'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity style={styles.button} onPress={search}>
          <Text style={styles.buttonText}>搜索车辆</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  hero: { padding: 24, paddingTop: 48, backgroundColor: '#eff6ff' },
  title: { fontSize: 28, fontWeight: '700', color: '#0f172a' },
  subtitle: { marginTop: 6, color: '#475569' },
  card: { margin: 16, padding: 16, backgroundColor: '#fff', borderRadius: 12, gap: 8 },
  label: { fontWeight: '600', color: '#334155', marginTop: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 16, borderWidth: 1, borderColor: '#cbd5e1', backgroundColor: '#fff' },
  chipActive: { backgroundColor: '#2563eb', borderColor: '#2563eb' },
  chipText: { color: '#475569' },
  chipTextActive: { color: '#fff', fontWeight: '600' },
  button: { marginTop: 16, backgroundColor: '#2563eb', padding: 14, borderRadius: 10, alignItems: 'center' },
  buttonText: { color: '#fff', fontWeight: '600', fontSize: 16 },
});
