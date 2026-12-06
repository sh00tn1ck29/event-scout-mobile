import { Stack, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { EmptyState } from '../../components/EmptyState';
import { EventImage } from '../../components/EventImage';
import { FavoriteButton } from '../../components/FavoriteButton';
import { theme } from '../../constants/theme';
import { useFavorites } from '../../hooks/useFavorites';
import { useEvents } from '../../hooks/useEvents';
import { QuestStatus, distanceLabel } from '../../components/QuestStatus';
import { PreviewNotice } from '../../components/PreviewNotice';
import { PhotoCredit } from '../../components/PhotoCredit';
import { PlaceRadar } from '../../components/PlaceRadar';

export default function EventRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { events, isLoading, error } = useEvents();
  const event = events.find((item) => item.id === id);
  const { isFavorite, toggleFavorite } = useFavorites();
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
            value={distanceLabel(event.distanceMeters)}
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
        <PlaceRadar key={event.id} distanceMeters={event.distanceMeters} isDiscovered={event.isDiscovered} />
        <View style={styles.metadataCard}>
          <MetadataRow icon={event.isDiscovered ? 'checkmark-circle-outline' : 'lock-closed-outline'} label="Twój quest" value={event.isDiscovered ? 'Miejsce odkryte' : 'Podejdź bliżej, aby odkryć'} />
          <Text style={styles.description}>
            {event.isDiscovered ? event.quest : 'Treść zadania poznasz po zbliżeniu się do miejsca na odległość 25 m lub mniejszą.'}
          </Text>
          <Text style={styles.reward}>Nagroda: {event.xp} XP</Text>
          <Pressable disabled accessibilityRole="button" accessibilityState={{ disabled: true }} style={styles.discoverButton}>
            <Text style={styles.discoverLabel}>{event.isDiscovered ? 'Quest już odkryty' : 'Odkryj quest · wymagana lokalizacja'}</Text>
          </Pressable>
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
  discoverButton: { backgroundColor: theme.colors.placeholder, padding: 16, borderRadius: 14, marginTop: 16, alignItems: 'center' },
  discoverLabel: { color: theme.colors.textSecondary, fontWeight: '600', textAlign: 'center' },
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
