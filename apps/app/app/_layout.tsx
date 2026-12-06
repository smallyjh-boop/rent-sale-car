import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

export default function RootLayout() {
  return (
    <>
      <StatusBar style="auto" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="vehicle/[id]" options={{ headerShown: true, title: '车辆详情' }} />
        <Stack.Screen name="order/[id]" options={{ headerShown: true, title: '订单详情' }} />
      </Stack>
    </>
  );
}
