import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StoreFeedback } from '../components/StoreFeedback';

export default function RootLayout() {
  return (
    <>
      <StatusBar style="dark" />
      <StoreFeedback />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="event/[id]" />
      </Stack>
    </>
  );
}
