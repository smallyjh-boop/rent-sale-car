import { useState } from 'react';
import { View, Text, StyleSheet, Alert, TouchableOpacity } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRouter } from 'expo-router';
import { getBrowserClient } from '@repo/database';

export default function ScanScreen() {
  const router = useRouter();
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [handoverType, setHandoverType] = useState<'pickup' | 'return'>('pickup');
  const [submitting, setSubmitting] = useState(false);

  if (!permission?.granted) {
    return (
      <View style={styles.container}>
        <Text style={styles.message}>需要相机权限扫码</Text>
        <TouchableOpacity style={styles.button} onPress={requestPermission}>
          <Text style={styles.buttonText}>授权相机</Text>
        </TouchableOpacity>
      </View>
    );
  }

  async function onScan(data: string) {
    if (scanned || submitting) return;
    setScanned(true);
    setSubmitting(true);

    try {
      const client = getBrowserClient();
      const { data: { session } } = await client.auth.getSession();
      if (!session) { Alert.alert('请先登录'); router.push('/(tabs)/profile'); return; }

      // voucher_code 就是扫码内容
      const res = await fetch('/api/v1/orders/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + session.access_token },
        body: JSON.stringify({ voucherCode: data, type: handoverType }),
      });
      const j = await res.json();
      if (!j.success) throw new Error(j.error?.message ?? '扫码失败');
      Alert.alert('操作成功', handoverType === 'pickup' ? '取车成功！祝您旅途愉快。' : '还车成功！感谢使用。');
      router.push('/(tabs)/orders');
    } catch (e) {
      Alert.alert('失败', e instanceof Error ? e.message : '未知错误');
      setScanned(false);
    }
    setSubmitting(false);
  }

  return (
    <View style={styles.cameraContainer}>
      <View style={styles.typeToggle}>
        <TouchableOpacity
          style={[styles.typeBtn, handoverType === 'pickup' && styles.typeBtnActive]}
          onPress={() => setHandoverType('pickup')}>
          <Text style={handoverType === 'pickup' ? styles.typeTextActive : styles.typeText}>取车</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.typeBtn, handoverType === 'return' && styles.typeBtnActive]}
          onPress={() => setHandoverType('return')}>
          <Text style={handoverType === 'return' ? styles.typeTextActive : styles.typeText}>还车</Text>
        </TouchableOpacity>
      </View>
      <CameraView
        style={styles.camera}
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={scanned ? undefined : ({ data }) => onScan(data)}
      >
        <View style={styles.overlay}>
          <Text style={styles.hint}>将二维码放入框内</Text>
          {scanned && <Text style={styles.hint}>处理中...</Text>}
        </View>
      </CameraView>
      <TouchableOpacity style={styles.cancelBtn} onPress={() => router.push('/(tabs)/orders')}>
        <Text style={styles.cancelText}>取消</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  cameraContainer: { flex: 1, backgroundColor: '#000' },
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' },
  message: { fontSize: 16, marginBottom: 16 },
  typeToggle: { flexDirection: 'row', padding: 16, gap: 8, backgroundColor: '#fff' },
  typeBtn: { flex: 1, padding: 10, borderRadius: 8, borderWidth: 1, borderColor: '#cbd5e1', alignItems: 'center' },
  typeBtnActive: { backgroundColor: '#2563eb', borderColor: '#2563eb' },
  typeText: { color: '#475569' },
  typeTextActive: { color: '#fff', fontWeight: '600' },
  camera: { flex: 1 },
  overlay: { flex: 1, justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 100 },
  hint: { color: '#fff', fontSize: 16, backgroundColor: 'rgba(0,0,0,0.6)', padding: 8, borderRadius: 6 },
  cancelBtn: { padding: 16, alignItems: 'center', backgroundColor: '#fff' },
  cancelText: { color: '#dc2626', fontWeight: '600' },
  button: { backgroundColor: '#2563eb', paddingHorizontal: 24, paddingVertical: 10, borderRadius: 8 },
  buttonText: { color: '#fff', fontWeight: '600' },
});
