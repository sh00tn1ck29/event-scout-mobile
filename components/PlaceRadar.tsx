import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { theme } from '../constants/theme';
import { ProximityRadar, type LocationStatus } from './ProximityRadar';

const scenarios: { label: string; distance?: number; canDiscover?: boolean; status: LocationStatus }[] = [
  { label: 'Daleko · 250 m', distance: 250, canDiscover: false, status: 'ready' },
  { label: 'Blisko · 50 m', distance: 50, canDiscover: false, status: 'ready' },
  { label: 'Granica · 25 m', distance: 25, canDiscover: true, status: 'ready' },
  { label: 'W zasięgu · 10 m', distance: 10, canDiscover: true, status: 'ready' },
  { label: 'Brak zgody', status: 'denied' },
  { label: 'GPS wyłączony', status: 'disabled' },
  { label: 'Ustalanie pozycji', status: 'loading' },
];

interface PlaceRadarProps {
  distanceMeters?: number;
  canDiscover?: boolean;
  locationStatus?: LocationStatus;
  isDiscovered: boolean;
}

/** Preview state is local and never reaches the discovery use-case or XP store. */
export function PlaceRadar({ distanceMeters, canDiscover, locationStatus = 'unavailable', isDiscovered }: PlaceRadarProps) {
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);
  const scenario = previewIndex === null ? undefined : scenarios[previewIndex];
  return <View>
    <ProximityRadar
      distanceMeters={scenario ? scenario.distance : distanceMeters}
      canDiscover={scenario ? scenario.canDiscover : canDiscover}
      locationStatus={scenario ? scenario.status : locationStatus}
      isDiscovered={scenario ? false : isDiscovered}
      isPreview={Boolean(scenario)}
    />
    <Pressable accessibilityRole="button" accessibilityState={{ expanded: previewIndex !== null }}
      onPress={() => setPreviewIndex(previewIndex === null ? 0 : null)} style={styles.toggle}>
      <Text style={styles.link}>{previewIndex === null ? 'Sprawdź podgląd radaru' : 'Zamknij podgląd — wróć do danych miejsca'}</Text>
    </Pressable>
    {scenario ? <View style={styles.options}>
      {scenarios.map((item, index) => <Pressable key={item.label} accessibilityRole="button" accessibilityState={{ selected: previewIndex === index }}
        onPress={() => setPreviewIndex(index)} style={[styles.option, previewIndex === index && styles.selected]}>
        <Text style={[styles.optionText, previewIndex === index && styles.selectedText]}>{item.label}</Text>
      </Pressable>)}
    </View> : null}
  </View>;
}

const styles = StyleSheet.create({
  toggle: { minHeight: 48, justifyContent: 'center', alignItems: 'center', paddingVertical: 12 },
  link: { color: theme.colors.primary, textAlign: 'center', fontSize: 13, fontWeight: '600' },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  option: { minHeight: 44, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12, borderWidth: 1, borderColor: theme.colors.border, backgroundColor: theme.colors.surface, justifyContent: 'center' },
  selected: { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
  optionText: { fontSize: 12, color: theme.colors.textSecondary },
  selectedText: { color: '#FFFFFF' },
});
