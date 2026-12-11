import { FlatList, StyleSheet, View } from 'react-native';
import { theme } from '../constants/theme';
import type { Event } from '../src/domain/entities/Event';
import { EmptyState } from './EmptyState';
import { EventCard } from './EventCard';
import { LoadingIndicator } from './LoadingIndicator';

function ItemSeparator() {
  return <View style={styles.separator} />;
}

interface EventListProps {
  events: Event[];
  onEventPress: (event: Event) => void;
  favoriteIds?: ReadonlySet<string>;
  onFavoritePress?: (event: Event) => void;
  isLoading?: boolean;
  error?: string | null;
  emptyTitle?: string;
  emptyDescription?: string;
}

export function EventList({
  events,
  onEventPress,
  favoriteIds,
  onFavoritePress,
  isLoading = false,
  error = null,
  emptyTitle = 'Nie znaleziono miejsc',
  emptyDescription = 'Spróbuj zmienić wyszukiwanie lub wybraną kategorię.',
}: EventListProps) {
  if (isLoading) {
    return (
      <View style={styles.stateContainer}>
        <LoadingIndicator />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.stateContainer}>
        <EmptyState
          iconName="alert-circle-outline"
          title="Nie udało się wczytać miejsc"
          description={error}
        />
      </View>
    );
  }

  return (
    <FlatList
      style={styles.list}
      data={events}
      keyExtractor={(event) => event.id}
      renderItem={({ item }) => (
        <EventCard
          event={item}
          onPress={onEventPress}
          isFavorite={favoriteIds?.has(item.id) ?? false}
          onFavoritePress={onFavoritePress}
        />
      )}
      ItemSeparatorComponent={ItemSeparator}
      ListEmptyComponent={
        <EmptyState title={emptyTitle} description={emptyDescription} />
      }
      contentContainerStyle={[
        styles.content,
        events.length === 0 && styles.emptyContent,
      ]}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      nestedScrollEnabled
    />
  );
}

const styles = StyleSheet.create({
  list: {
    flex: 1,
  },
  stateContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  content: {
    paddingBottom: theme.spacing.xl,
  },
  emptyContent: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  separator: {
    height: theme.spacing.md,
  },
});
