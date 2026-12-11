import { Text, StyleSheet } from 'react-native';
import { theme } from '../constants/theme';

export function PreviewNotice() {
  return <Text style={styles.notice}>Ulubione i odkrycia zapisują się na telefonie. Podejdź do miejsca na 25 m, aby odkryć quest i zdobyć XP.</Text>;
}

const styles = StyleSheet.create({
  notice: { color: theme.colors.textSecondary, backgroundColor: theme.colors.primaryLight, padding: 12, borderRadius: 12, fontSize: 12, lineHeight: 18, marginVertical: 12 },
});
