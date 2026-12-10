import { Tabs } from 'expo-router';
export default function TabLayout() {
  return <Tabs screenOptions={{ tabBarActiveTintColor: '#B91C1C', headerStyle: { backgroundColor: '#FEF2F2' } }}>
    <Tabs.Screen name="index" options={{ title: 'Odjazdy' }} />
    <Tabs.Screen name="favorites" options={{ title: 'Ulubione' }} />
    <Tabs.Screen name="account" options={{ title: 'Konto' }} />
  </Tabs>;
}
