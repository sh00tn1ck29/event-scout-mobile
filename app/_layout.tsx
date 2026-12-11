import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StoreFeedback } from '../components/StoreFeedback';
import { LocationProvider } from '../context/LocationContext';

export default function RootLayout() {
  return (
    <LocationProvider>
      <StatusBar style="dark" />
      <StoreFeedback />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="event/[id]" />
      </Stack>
    </LocationProvider>
  );
}
