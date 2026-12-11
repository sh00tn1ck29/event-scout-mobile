import { useMemo, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LeafletMap } from '../../components/LeafletMap';
import type { LocationStatus } from '../../components/ProximityRadar';
import { theme } from '../../constants/theme';
import { useEvents } from '../../hooks/useEvents';
import { useLocation } from '../../hooks/useLocation';

const statusLabels: Record<LocationStatus, string> = {
  ready: 'GPS aktywny',
  loading: 'Ustalanie pozycji…',
  denied: 'Brak zgody na GPS',
  disabled: 'GPS wyłączony',
  unavailable: 'GPS niedostępny',
};

export default function MapScreen() {
  const router = useRouter();
  const { events } = useEvents();
  const { coords, locationStatus, refreshLocation, getDistanceTo } = useLocation();
  const [centerTrigger, setCenterTrigger] = useState(0);

  const enrichedEvents = useMemo(
    () =>
      events.map((event) => ({
        ...event,
        distanceMeters:
          event.distanceMeters ?? getDistanceTo(event.latitude, event.longitude),
      })),
    [events, getDistanceTo],
  );

  const handleSelectEvent = (eventId: string) => {
    router.push({
      pathname: '/event/[id]',
      params: { id: eventId },
    });
  };

  const handleCenterPress = () => {
    if (locationStatus !== 'ready') {
      void refreshLocation();
    }
    setCenterTrigger((prev) => prev + 1);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.title}>Mapa miejsc</Text>
          <Text style={styles.subtitle}>{statusLabels[locationStatus]}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Wyśrodkuj na mojej pozycji"
          onPress={handleCenterPress}
          style={({ pressed }) => [styles.locateButton, pressed && styles.pressed]}
        >
          <Ionicons
            name={locationStatus === 'ready' ? 'locate' : 'refresh-outline'}
            size={20}
            color={theme.colors.primary}
          />
        </Pressable>
      </View>

      <View style={styles.mapContainer}>
        <LeafletMap
          events={enrichedEvents}
          userCoords={coords}
          onSelectEvent={handleSelectEvent}
          focusCenterTrigger={centerTrigger}
        />
      </View>

      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: theme.colors.primary }]} />
          <Text style={styles.legendText}>Do odkrycia</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: '#216449' }]} />
          <Text style={styles.legendText}>Odkryte</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: '#2563EB' }]} />
          <Text style={styles.legendText}>Twoja pozycja</Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: theme.spacing.md,
    backgroundColor: theme.colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: theme.spacing.lg,
    paddingBottom: theme.spacing.md,
  },
  headerText: {
    flex: 1,
  },
  title: {
    color: theme.colors.text,
    fontSize: theme.typography.title,
    fontWeight: '700',
  },
  subtitle: {
    marginTop: 2,
    color: theme.colors.textSecondary,
    fontSize: theme.typography.caption,
    fontWeight: '600',
  },
  locateButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.pill,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  pressed: {
    opacity: 0.75,
  },
  mapContainer: {
    flex: 1,
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendText: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.caption,
    fontWeight: '600',
  },
});
