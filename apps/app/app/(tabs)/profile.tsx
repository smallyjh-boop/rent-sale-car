import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, Alert } from 'react-native';
import { getBrowserClient } from '@repo/database';

export default function ProfileScreen() {
  const [user, setUser] = useState<{ email: string } | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    (async () => {
      const client = getBrowserClient();
      const { data: { user } } = await client.auth.getUser();
      if (user) setUser({ email: user.email ?? '' });
    })();
  }, []);

  async function signIn() {
    setLoading(true);
    const client = getBrowserClient();
    const { error } = await client.auth.signInWithPassword({ email, password });
    if (error) { Alert.alert('登录失败', error.message); }
    else { const { data: { user } } = await client.auth.getUser(); if (user) setUser({ email: user.email ?? '' }); }
    setLoading(false);
  }

  async function signOut() {
    await getBrowserClient().auth.signOut();
    setUser(null); setEmail(''); setPassword('');
  }

  if (user) {
    return (
      <View style={styles.container}>
        <View style={styles.card}>
          <Text style={styles.title}>已登录</Text>
          <Text style={styles.email}>{user.email}</Text>
          <TouchableOpacity style={styles.button} onPress={signOut}>
            <Text style={styles.buttonText}>退出登录</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>登录</Text>
        <Text style={styles.label}>邮箱</Text>
        <TextInput style={styles.input} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
        <Text style={styles.label}>密码</Text>
        <TextInput style={styles.input} value={password} onChangeText={setPassword} secureTextEntry />
        <TouchableOpacity style={styles.button} onPress={signIn} disabled={loading}>
          <Text style={styles.buttonText}>{loading ? '处理中...' : '登录'}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc', padding: 16, justifyContent: 'center' },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 16 },
  title: { fontSize: 18, fontWeight: '600', marginBottom: 8 },
  email: { color: '#64748b', marginBottom: 16 },
  label: { fontWeight: '600', color: '#334155', marginTop: 8, marginBottom: 4 },
  input: { borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 8, padding: 10, fontSize: 14 },
  button: { backgroundColor: '#2563eb', padding: 14, borderRadius: 10, alignItems: 'center', marginTop: 12 },
  buttonText: { color: '#fff', fontWeight: '600' },
});
