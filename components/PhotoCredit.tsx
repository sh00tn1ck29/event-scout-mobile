import { Alert, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { theme } from '../constants/theme';
import type { Event } from '../src/domain/entities/Event';

export function PhotoCredit({ credit }: { credit: NonNullable<Event['imageCredit']> }) {
  async function open(url: string) {
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert('Nie można otworzyć linku', 'Sprawdź połączenie z internetem i spróbuj ponownie.');
    }
  }

  return <View style={styles.container}>
    <Text style={styles.text}>Zdjęcie: {credit.author} · Wikimedia Commons</Text>
    <View style={styles.links}>
      <Pressable accessibilityRole="link" accessibilityLabel="Źródło zdjęcia w Wikimedia Commons" onPress={() => void open(credit.sourceUrl)} style={styles.link}>
        <Text style={styles.linkText}>Źródło zdjęcia ↗</Text>
      </Pressable>
      <Pressable accessibilityRole="link" accessibilityLabel={`Licencja zdjęcia: ${credit.license}`} onPress={() => void open(credit.licenseUrl)} style={styles.link}>
        <Text style={styles.linkText}>{credit.license} ↗</Text>
      </Pressable>
    </View>
    <Text style={styles.text}>Wersja pomniejszona; kadr dopasowany do widoku.</Text>
  </View>;
}

const styles = StyleSheet.create({
  container: { marginBottom: 12 },
  text: { color: theme.colors.textSecondary, fontSize: 11, lineHeight: 17 },
  links: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  link: { minHeight: 44, justifyContent: 'center' },
  linkText: { color: theme.colors.primary, fontSize: 12, textDecorationLine: 'underline' },
});
