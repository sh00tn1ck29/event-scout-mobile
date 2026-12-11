import { useState } from 'react';
import { Stack, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { EmptyState } from '../../components/EmptyState';
import { EventImage } from '../../components/EventImage';
import { FavoriteButton } from '../../components/FavoriteButton';
import { theme } from '../../constants/theme';
import { useFavorites } from '../../hooks/useFavorites';
import { useEvents } from '../../hooks/useEvents';
import { useLocation } from '../../hooks/useLocation';
import { DISCOVERY_RADIUS_METERS, isWithinDiscoveryRadius } from '../../src/domain/rules/geo';
import { useScoutStore } from '../../src/store/useScoutStore';
import { QuestStatus, distanceLabel } from '../../components/QuestStatus';
import { PreviewNotice } from '../../components/PreviewNotice';
import { PhotoCredit } from '../../components/PhotoCredit';
import { PlaceRadar } from '../../components/PlaceRadar';

export default function EventRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { events, isLoading, error } = useEvents();
  const event = events.find((item) => item.id === id);
  const { isFavorite, toggleFavorite } = useFavorites();
  const { coords, locationStatus, getDistanceTo } = useLocation();
  const discover = useScoutStore((state) => state.discover);
  const isDiscovering = useScoutStore((state) => state.discoveringId === id);
  const [discoverMessage, setDiscoverMessage] = useState<string | null>(null);
  const liveDistance = event ? getDistanceTo(event.latitude, event.longitude) : undefined;
  const canDiscover = locationStatus === 'ready' && liveDistance !== undefined ? isWithinDiscoveryRadius(liveDistance) : undefined;
  const isDiscoverEnabled = Boolean(event && !event.isDiscovered && canDiscover && coords && !isDiscovering);

  // Ekran tylko przekazuje pozycję; o tym, czy odkrycie się należy, decyduje DiscoverEventUseCase.
  const handleDiscover = async () => {
    if (!event || !coords) return;
    const result = await discover(event.id, coords);
    if (!result) return;
    setDiscoverMessage(result.ok ? `Odkryto! +${result.xpGained} XP` : result.message);
  };

  const discoverLabel = event?.isDiscovered
    ? 'Quest już odkryty'
    : isDiscovering
      ? 'Zapisywanie…'
      : canDiscover
        ? `Odkryj quest · +${event?.xp ?? 0} XP`
        : locationStatus === 'ready'
          ? `Podejdź na ${DISCOVERY_RADIUS_METERS} m, aby odkryć`
          : 'Odkryj quest · wymagana lokalizacja';
  const content = isLoading ? (
    <View style={styles.stateContainer}>
      <Text style={styles.loadingText}>Ładowanie miejsca…</Text>
    </View>
  ) : error ? (
    <View style={styles.stateContainer}>
      <EmptyState
        iconName="alert-circle-outline"
        title="Nie udało się wczytać miejsca"
        description={error}
      />
    </View>
  ) : event ? (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <EventImage
        imageUrl={event.imageUrl}
        imageAsset={event.imageAsset}
        accessibilityLabel={event.title}
        containerStyle={styles.hero}
        placeholderIconSize={48}
      />
      <View style={styles.details}>
        {event.imageCredit ? <PhotoCredit credit={event.imageCredit} /> : null}
        <PreviewNotice />
        <Text style={styles.category}>{event.category}</Text>
        <View style={styles.titleRow}>
          <Text style={styles.title}>{event.title}</Text>
          <FavoriteButton
            isFavorite={isFavorite(event.id)}
            onPress={() => toggleFavorite(event.id)}
          />
        </View>
        <View style={styles.metadataCard}>
          <MetadataRow
            icon="navigate-outline"
            label="Odległość"
            value={distanceLabel(liveDistance)}
          />
          <View style={styles.divider} />
          <MetadataRow
            icon="location-outline"
            label="Miejsce"
            value={event.location}
          />
        </View>
        <QuestStatus event={event} />
        <Text style={styles.sectionTitle}>O miejscu</Text>
        <Text style={styles.description}>{event.description}</Text>
        <PlaceRadar key={event.id} distanceMeters={liveDistance} canDiscover={canDiscover} locationStatus={locationStatus} isDiscovered={event.isDiscovered} />
        <View style={styles.metadataCard}>
          <MetadataRow icon={event.isDiscovered ? 'checkmark-circle-outline' : 'lock-closed-outline'} label="Twój quest" value={event.isDiscovered ? 'Miejsce odkryte' : 'Podejdź bliżej, aby odkryć'} />
          <Text style={styles.description}>
            {event.isDiscovered ? event.quest : 'Treść zadania poznasz po zbliżeniu się do miejsca na odległość 25 m lub mniejszą.'}
          </Text>
          <Text style={styles.reward}>Nagroda: {event.xp} XP</Text>
          <Pressable
            disabled={!isDiscoverEnabled}
            onPress={() => void handleDiscover()}
            accessibilityRole="button"
            accessibilityState={{ disabled: !isDiscoverEnabled, busy: isDiscovering }}
            style={({ pressed }) => [
              styles.discoverButton,
              isDiscoverEnabled && styles.discoverButtonActive,
              pressed && isDiscoverEnabled && styles.pressed,
            ]}
          >
            {isDiscovering ? <ActivityIndicator color="#FFFFFF" /> : null}
            <Text style={[styles.discoverLabel, isDiscoverEnabled && styles.discoverLabelActive]}>{discoverLabel}</Text>
          </Pressable>
          {discoverMessage ? (
            <Text accessibilityLiveRegion="polite" style={styles.discoverMessage}>{discoverMessage}</Text>
          ) : null}
        </View>
      </View>
    </ScrollView>
  ) : (
    <View style={styles.stateContainer}>
      <EmptyState
        iconName="search-outline"
        title="Nie znaleziono miejsca"
        description="To miejsce może być niedostępne lub zostało usunięte."
      />
    </View>
  );

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: 'Szczegóły miejsca',
          headerBackTitle: 'Wróć',
          headerTintColor: theme.colors.primary,
          headerStyle: { backgroundColor: theme.colors.background },
        }}
      />
      {content}
    </>
  );
}

interface MetadataRowProps {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
}

function MetadataRow({ icon, label, value }: MetadataRowProps) {
  return (
    <View style={styles.metadataRow}>
      <View style={styles.metadataIcon}>
        <Ionicons name={icon} size={20} color={theme.colors.primary} />
      </View>
      <View style={styles.metadataText}>
        <Text style={styles.metadataLabel}>{label}</Text>
        <Text style={styles.metadataValue}>{value}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  reward: { marginTop: 16, color: theme.colors.primary, fontSize: 17, fontWeight: '700' },
  discoverButton: { backgroundColor: theme.colors.placeholder, padding: 16, borderRadius: 14, marginTop: 16, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 8 },
  discoverButtonActive: { backgroundColor: theme.colors.primary },
  discoverLabel: { color: theme.colors.textSecondary, fontWeight: '600', textAlign: 'center' },
  discoverLabelActive: { color: '#FFFFFF' },
  discoverMessage: { marginTop: 12, color: theme.colors.text, fontWeight: '600', textAlign: 'center' },
  pressed: { opacity: 0.8 },
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  content: {
    paddingBottom: theme.spacing.xxl,
  },
  hero: {
    height: 250,
    margin: theme.spacing.lg,
    overflow: 'hidden',
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.placeholder,
  },
  details: {
    paddingHorizontal: theme.spacing.xl,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  category: {
    color: theme.colors.primary,
    fontSize: theme.typography.caption,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  title: {
    flex: 1,
    marginTop: theme.spacing.sm,
    color: theme.colors.text,
    fontSize: 28,
    fontWeight: '700',
    lineHeight: 35,
  },
  metadataCard: {
    marginTop: theme.spacing.xl,
    padding: theme.spacing.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.surface,
  },
  metadataRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  metadataIcon: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.primaryLight,
  },
  metadataText: {
    flex: 1,
  },
  metadataLabel: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption,
  },
  metadataValue: {
    marginTop: 2,
    color: theme.colors.text,
    fontSize: theme.typography.body,
    fontWeight: '600',
  },
  divider: {
    height: 1,
    marginVertical: theme.spacing.md,
    backgroundColor: theme.colors.border,
  },
  sectionTitle: {
    marginTop: theme.spacing.xl,
    color: theme.colors.text,
    fontSize: theme.typography.subtitle,
    fontWeight: '700',
  },
  description: {
    marginTop: theme.spacing.sm,
    color: theme.colors.textSecondary,
    fontSize: theme.typography.body,
    lineHeight: 24,
  },
  stateContainer: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: theme.colors.background,
  },
  loadingText: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.body,
    textAlign: 'center',
  },
});
