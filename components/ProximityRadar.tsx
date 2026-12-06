import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, AppState, Easing, StyleSheet, Text, View } from 'react-native';
import { theme } from '../constants/theme';
import { distanceLabel } from './QuestStatus';

export type LocationStatus = 'ready' | 'loading' | 'denied' | 'disabled' | 'unavailable';

export interface ProximityRadarProps {
  distanceMeters?: number;
  /** Result from the discovery use-case, not a GPS permission flag. */
  canDiscover?: boolean;
  locationStatus: LocationStatus;
  isDiscovered?: boolean;
  isPreview?: boolean;
}

export function ProximityRadar({ distanceMeters, canDiscover, locationStatus, isDiscovered = false, isPreview = false }: ProximityRadarProps) {
  const pulse = useRef(new Animated.Value(0)).current;
  const [focused, setFocused] = useState(false);
  const [appActive, setAppActive] = useState(AppState.currentState === 'active');
  const [reduceMotion, setReduceMotion] = useState(true);
  const hasDistance = locationStatus === 'ready' && distanceMeters !== undefined && Number.isFinite(distanceMeters) && distanceMeters >= 0;
  const inRange = hasDistance && canDiscover === true;

  useFocusEffect(useCallback(() => {
    setFocused(true);
    return () => setFocused(false);
  }, []));

  useEffect(() => {
    let mounted = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (mounted) setReduceMotion(enabled);
    }).catch(() => { /* Keep animation disabled if the preference is unknown. */ });
    const motion = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    const app = AppState.addEventListener('change', (state) => setAppActive(state === 'active'));
    return () => { mounted = false; motion.remove(); app.remove(); };
  }, []);

  useEffect(() => {
    pulse.setValue(0);
    if (!focused || !appActive || reduceMotion || !hasDistance || isDiscovered) return;
    const animation = Animated.loop(Animated.timing(pulse, {
      toValue: 1,
      duration: inRange ? 1200 : 2200,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
      isInteraction: false,
    }));
    animation.start();
    return () => { animation.stop(); pulse.stopAnimation(); };
  }, [pulse, focused, appActive, reduceMotion, hasDistance, inRange, isDiscovered]);

  const color = isDiscovered || inRange ? '#216449' : theme.colors.primary;
  const messages: Record<Exclude<LocationStatus, 'ready'>, string> = {
    loading: 'Ustalanie pozycji…',
    denied: 'Brak zgody na lokalizację',
    disabled: 'Włącz lokalizację w telefonie',
    unavailable: 'Lokalizacja niedostępna',
  };
  const title = isDiscovered ? 'Miejsce już odkryte' : !hasDistance
    ? (locationStatus === 'ready' ? 'Odległość niedostępna' : messages[locationStatus])
    : inRange ? 'Jesteś w zasięgu!' : canDiscover === false ? 'Podejdź bliżej' : 'Pozycja odczytana';
  const hint = isDiscovered ? 'To miejsce jest już na liście Twoich odkryć.'
    : locationStatus === 'denied' ? 'Zezwól aplikacji na dostęp do lokalizacji w ustawieniach telefonu.'
    : !hasDistance ? 'Po uzyskaniu pozycji zobaczysz odległość do tego miejsca.'
    : canDiscover === undefined ? 'Dostępność questu zostanie potwierdzona przez reguły gry.'
    : inRange ? 'Cel jest w promieniu 25 m.' : 'Zbliż się na 25 m lub mniej, aby znaleźć się w zasięgu questu.';

  return <View style={styles.card}>
    <Text style={styles.eyebrow}>RADAR ZBLIŻENIOWY{isPreview ? ' · PODGLĄD' : ''}</Text>
    <View style={styles.radar} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={[styles.ring, styles.outer]} />
      <View style={[styles.ring, styles.middle]} />
      <View style={[styles.ring, styles.inner]} />
      <View style={styles.horizontal} /><View style={styles.vertical} />
      {hasDistance && !isDiscovered ? <Animated.View style={[styles.wave, { borderColor: color, opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.55, 0] }), transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] }) }] }]} /> : null}
      <View style={[styles.center, { backgroundColor: color }]}>
        <Ionicons name={isDiscovered ? 'checkmark' : hasDistance ? 'locate' : 'location-outline'} size={28} color="#FFFFFF" />
      </View>
    </View>
    <Text style={styles.distance}>{hasDistance ? distanceLabel(distanceMeters) : '—'}</Text>
    <Text accessibilityLiveRegion="polite" style={[styles.title, { color }]}>{title}</Text>
    <Text style={styles.hint}>{hint}</Text>
    {isPreview ? <Text style={styles.preview}>Symulacja odległości — nie odczyt GPS. Podgląd nie odkrywa questów i nie przyznaje XP.</Text> : null}
  </View>;
}

const styles = StyleSheet.create({
  card: { marginTop: 24, padding: 16, borderRadius: 20, backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.border, alignItems: 'center' },
  eyebrow: { alignSelf: 'flex-start', color: theme.colors.textMuted, fontSize: 11, letterSpacing: 1.2, fontWeight: '700' },
  radar: { width: 200, height: 200, marginVertical: 20, alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', borderRadius: 100, borderWidth: 1, borderColor: theme.colors.border },
  outer: { width: 200, height: 200 }, middle: { width: 136, height: 136 }, inner: { width: 72, height: 72 },
  horizontal: { position: 'absolute', width: 200, height: 1, backgroundColor: theme.colors.border },
  vertical: { position: 'absolute', width: 1, height: 200, backgroundColor: theme.colors.border },
  wave: { position: 'absolute', width: 200, height: 200, borderRadius: 100, borderWidth: 3 },
  center: { width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center' },
  distance: { fontSize: 24, fontWeight: '700', color: theme.colors.text, textAlign: 'center' },
  title: { marginTop: 8, fontSize: 17, fontWeight: '700', textAlign: 'center' },
  hint: { marginTop: 8, color: theme.colors.textSecondary, fontSize: 13, lineHeight: 20, textAlign: 'center' },
  preview: { marginTop: 16, paddingTop: 12, borderTopWidth: 1, borderTopColor: theme.colors.border, color: theme.colors.textSecondary, fontSize: 11, lineHeight: 17, textAlign: 'center' },
});
