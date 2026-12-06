import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useScoutStore } from '../src/store/useScoutStore';
import { theme } from '../constants/theme';

export function StoreFeedback() {
  const error = useScoutStore((state) => state.favoriteError);
  const dismiss = useScoutStore((state) => state.clearFavoriteError);
  const loadError = useScoutStore((state) => state.error);
  const load = useScoutStore((state) => state.load);
  if (!error && !loadError) return null;
  return <SafeAreaView edges={['top']} style={styles.container}>
    <View style={styles.row}>
      <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.text}>{error ?? loadError}</Text>
      <Pressable accessibilityRole="button" onPress={() => error ? dismiss() : void load()} style={styles.button}>
        <Text style={styles.action}>{error ? 'Zamknij' : 'Ponów'}</Text>
      </Pressable>
    </View>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  container: { backgroundColor: '#FFF0F3' },
  row: { paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12 },
  text: { flex: 1, fontSize: 13, lineHeight: 19, color: theme.colors.text },
  button: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 8 },
  action: { fontWeight: '700', color: theme.colors.danger },
});
