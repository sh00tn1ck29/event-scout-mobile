import { useMemo, useState } from 'react';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StyleSheet, Text, View } from 'react-native';
import { CategoryFilter } from '../../components/CategoryFilter';
import { EventList } from '../../components/EventList';
import { SearchBar } from '../../components/SearchBar';
import { theme } from '../../constants/theme';
import { useFavorites } from '../../context/FavoritesContext';
import { useEvents } from '../../hooks/useEvents';
import type { Event } from '../../types/event';
import { PreviewNotice } from '../../components/PreviewNotice';

export default function HomeScreen() {
  const router = useRouter();
  const { favoriteIds, toggleFavorite } = useFavorites();
  const { events, isLoading, error } = useEvents();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Wszystkie');

  const categories = useMemo(
    () => [...new Set(events.map((event) => event.category))],
    [events],
  );

  const visibleEvents = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLocaleLowerCase('pl-PL');

    return events.filter((event) => {
      const matchesCategory =
        selectedCategory === 'Wszystkie' ||
        event.category === selectedCategory;
      const matchesSearch =
        normalizedQuery.length === 0 ||
        [
          event.title,
          event.description,
          event.category,
          event.location,
        ].some((value) =>
          value.toLocaleLowerCase('pl-PL').includes(normalizedQuery),
        );

      return matchesCategory && matchesSearch;
    });
  }, [events, searchQuery, selectedCategory]);

  const handleEventPress = (event: Event) => {
    router.push({
      pathname: '/event/[id]',
      params: { id: event.id },
    });
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.eyebrow}>EVENT SCOUT</Text>
        <Text style={styles.title}>Odkrywaj Gdańsk</Text>
        <Text style={styles.description}>
          Poznawaj miejsca, odkrywaj questy i zbieraj XP.
        </Text>
        <View style={styles.search}>
          <SearchBar value={searchQuery} onChangeText={setSearchQuery} />
        </View>
        <PreviewNotice />
        <CategoryFilter
          categories={categories}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
        />
        <Text style={styles.resultCount}>
          Miejsc: {visibleEvents.length}
        </Text>
      </View>
      <EventList
        events={visibleEvents}
        onEventPress={handleEventPress}
        isLoading={isLoading}
        error={error}
        favoriteIds={favoriteIds}
        onFavoritePress={(event) => toggleFavorite(event.id)}
        emptyTitle="Nie znaleziono miejsc"
        emptyDescription="Zmień frazę lub kategorię, aby zobaczyć inne propozycje."
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: theme.spacing.lg,
    backgroundColor: theme.colors.background,
  },
  header: {
    paddingTop: theme.spacing.lg,
    paddingBottom: theme.spacing.md,
  },
  eyebrow: {
    marginBottom: theme.spacing.xs,
    color: theme.colors.primary,
    fontSize: theme.typography.caption,
    fontWeight: '700',
    letterSpacing: 1.5,
  },
  title: {
    color: theme.colors.text,
    fontSize: theme.typography.title,
    fontWeight: '700',
  },
  description: {
    marginTop: theme.spacing.xs,
    color: theme.colors.textSecondary,
    fontSize: 16,
    lineHeight: 24,
  },
  search: {
    marginTop: theme.spacing.lg,
    marginBottom: theme.spacing.md,
  },
  resultCount: {
    marginTop: theme.spacing.sm,
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption,
    fontWeight: '600',
  },
});
