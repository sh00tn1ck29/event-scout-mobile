import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { EventList } from '../../components/EventList';
import { PreviewNotice } from '../../components/PreviewNotice';
import { theme } from '../../constants/theme';
import { useEvents } from '../../hooks/useEvents';
import { useFavorites } from '../../hooks/useFavorites';
import { useScoutStore } from '../../src/store/useScoutStore';
import { selectTotalXp } from '../../src/store/createScoutStore';

export default function ProgressScreen() {
  const router = useRouter();
  const { events, isLoading, error } = useEvents();
  const { favoriteIds, toggleFavorite } = useFavorites();
  const discovered = events.filter((event) => event.isDiscovered);
  const xp = useScoutStore(selectTotalXp);

  return <SafeAreaView style={styles.container} edges={['top']}>
    <Text style={styles.title}>Twoja przygoda</Text>
    <Text style={styles.subtitle}>Każde odkrycie to kolejna historia miasta.</Text>
    <PreviewNotice />
    <View style={styles.stats}>
      <View style={styles.stat}><Text style={styles.value}>{isLoading || error ? '—' : xp}</Text><Text style={styles.label}>Zdobyte XP</Text></View>
      <View style={styles.stat}><Text style={styles.value}>{isLoading || error ? '—' : `${discovered.length} / ${events.length}`}</Text><Text style={styles.label}>Odkryte miejsca</Text></View>
    </View>
    <Text style={styles.section}>Twoje odkrycia</Text>
    <EventList events={discovered} isLoading={isLoading} error={error}
      favoriteIds={favoriteIds} onFavoritePress={(event) => toggleFavorite(event.id)}
      onEventPress={(event) => router.push({ pathname: '/event/[id]', params: { id: event.id } })}
      emptyTitle="Przygoda przed Tobą" emptyDescription="Odkryj pierwsze miejsce, aby zobaczyć tutaj swój postęp." />
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background, paddingHorizontal: 16 },
  title: { marginTop: 24, fontSize: 28, fontWeight: '700', color: theme.colors.text },
  subtitle: { marginTop: 8, fontSize: 15, lineHeight: 22, color: theme.colors.textSecondary },
  stats: { flexDirection: 'row', gap: 12, marginVertical: 12 },
  stat: { flex: 1, padding: 20, backgroundColor: theme.colors.surface, borderRadius: 20, borderWidth: 1, borderColor: theme.colors.border },
  value: { fontSize: 28, fontWeight: '700', color: theme.colors.primary },
  label: { marginTop: 8, color: theme.colors.textSecondary, fontSize: 13 },
  section: { fontSize: 18, fontWeight: '700', color: theme.colors.text, marginVertical: 16 },
});
