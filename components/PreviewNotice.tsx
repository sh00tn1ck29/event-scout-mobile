import { Text, StyleSheet } from 'react-native';
import { theme } from '../constants/theme';

export function PreviewNotice() {
  return <Text style={styles.notice}>Podgląd · przykładowe miejsca, odkrycia i XP. Ulubione są przechowywane tylko do restartu aplikacji. Lokalizacja nie jest jeszcze połączona.</Text>;
}

const styles = StyleSheet.create({
  notice: { color: theme.colors.textSecondary, backgroundColor: theme.colors.primaryLight, padding: 12, borderRadius: 12, fontSize: 12, lineHeight: 18, marginVertical: 12 },
});
