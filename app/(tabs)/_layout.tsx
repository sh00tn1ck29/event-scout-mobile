import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { theme } from '../../constants/theme';

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.textMuted,
        tabBarStyle: {
          height: 64,
          paddingTop: 7,
          paddingBottom: 8,
          borderTopColor: theme.colors.border,
          backgroundColor: theme.colors.surface,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Miejsca',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="compass-outline" color={typeof color === 'string' ? color : theme.colors.textMuted} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="favorites"
        options={{
          title: 'Ulubione',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="heart-outline" color={typeof color === 'string' ? color : theme.colors.textMuted} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="map"
        options={{
          title: 'Mapa',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="map-outline" color={typeof color === 'string' ? color : theme.colors.textMuted} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="progress"
        options={{
          title: 'Postęp',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="trophy-outline" color={typeof color === 'string' ? color : theme.colors.textMuted} size={size} />
          ),
        }}
      />
    </Tabs>
  );
}
