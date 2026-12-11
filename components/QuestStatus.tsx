import { StyleSheet, Text, View } from 'react-native';
import { theme } from '../constants/theme';
import type { Event } from '../src/domain/entities/Event';

export function QuestStatus({ event }: { event: Event }) {
  return <View style={styles.row}>
    <Text style={[styles.status, event.isDiscovered && styles.discovered]}>{event.isDiscovered ? '✓ Odkryte' : 'Quest zablokowany'}</Text>
    <Text style={styles.xp}>{event.xp} XP</Text>
  </View>;
}

export function distanceLabel(distance?: number) {
  if (distance === undefined || !Number.isFinite(distance) || distance < 0) return 'Odległość niedostępna';
  return distance < 1000 ? `${Math.round(distance)} m od Ciebie` : `${(distance / 1000).toFixed(1)} km od Ciebie`;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center', marginVertical: 8 },
  status: { color: theme.colors.textSecondary, backgroundColor: theme.colors.background, padding: 6, borderRadius: 8, fontSize: 12, fontWeight: '600' },
  discovered: { color: '#216449', backgroundColor: '#E8F5EE' },
  xp: { color: theme.colors.primary, fontSize: 13, fontWeight: '700' },
});
