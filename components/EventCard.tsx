import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { theme } from '../constants/theme';
import type { Event } from '../src/domain/entities/Event';
import { FavoriteButton } from './FavoriteButton';
import { EventImage } from './EventImage';
import { QuestStatus, distanceLabel } from './QuestStatus';

interface EventCardProps {
  event: Event;
  onPress: (event: Event) => void;
  isFavorite?: boolean;
  onFavoritePress?: (event: Event) => void;
}

export function EventCard({
  event,
  onPress,
  isFavorite = false,
  onFavoritePress,
}: EventCardProps) {
  return (
    <View style={styles.card}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Szczegóły miejsca: ${event.title}`}
        onPress={() => onPress(event)}
        style={({ pressed }) => [
          styles.content,
          pressed && styles.pressed,
        ]}
      >
        <View style={styles.imageWrapper}>
          <EventImage
            imageUrl={event.imageUrl}
            imageAsset={event.imageAsset}
            accessibilityLabel={event.title}
            containerStyle={styles.imageContainer}
          />
        </View>
        <View style={styles.details}>
          <Text numberOfLines={1} style={styles.category}>
            {event.category}
          </Text>
          <Text numberOfLines={2} style={styles.title}>
            {event.title}
          </Text>
          <View style={styles.metadata}>
            <Ionicons
              name="navigate-outline"
              size={14}
              color={theme.colors.textMuted}
            />
            <Text numberOfLines={1} style={styles.metadataText}>
              {distanceLabel(event.distanceMeters)}
            </Text>
          </View>
          <View style={styles.metadata}>
            <Ionicons
              name="location-outline"
              size={14}
              color={theme.colors.textMuted}
            />
            <Text numberOfLines={1} style={styles.metadataText}>
              {event.location}
            </Text>
          </View>
          <QuestStatus event={event} />
        </View>
      </Pressable>
      {onFavoritePress ? (
        <View style={styles.favorite}>
          <FavoriteButton
            isFavorite={isFavorite}
            onPress={() => onFavoritePress(event)}
            size={20}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: 144,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.surface,
  },
  content: {
    minHeight: 144,
    flexDirection: 'row',
    alignItems: 'stretch',
    padding: theme.spacing.md,
  },
  pressed: {
    opacity: 0.82,
  },
  imageWrapper: {
    width: 112,
    height: 120,
    overflow: 'hidden',
    borderRadius: theme.radius.md,
  },
  imageContainer: {
    width: '100%',
    height: '100%',
  },
  details: {
    flex: 1,
    justifyContent: 'center',
    gap: theme.spacing.xs,
    paddingLeft: theme.spacing.md,
    paddingRight: 34,
  },
  category: {
    color: theme.colors.primary,
    fontSize: theme.typography.caption,
    fontWeight: '700',
  },
  title: {
    color: theme.colors.text,
    fontSize: theme.typography.body,
    fontWeight: '700',
  },
  metadata: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  metadataText: {
    flex: 1,
    color: theme.colors.textSecondary,
    fontSize: theme.typography.caption,
  },
  favorite: {
    position: 'absolute',
    top: theme.spacing.sm,
    right: theme.spacing.sm,
  },
});
