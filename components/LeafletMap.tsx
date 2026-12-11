import { useEffect, useMemo, useRef, useState } from 'react';
import type { ComponentType, RefAttributes } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { WebView, type WebViewMessageEvent, type WebViewProps } from 'react-native-webview';
import { theme } from '../constants/theme';
import { LEAFLET_CSS, LEAFLET_JS } from './leafletBundle';
import type { Event } from '../src/domain/entities/Event';
import type { UserCoordinates } from '../hooks/useLocation';

interface LeafletMapProps {
  events: Event[];
  userCoords: UserCoordinates | null;
  onSelectEvent: (eventId: string) => void;
  focusCenterTrigger?: number;
}

const GDANSK_CENTER = { lat: 54.352, lng: 18.6466 };
/** Leaflet i kafelki mapy pobierają się z internetu; bez sieci po tym czasie pokazujemy komunikat. */
const MAP_LOAD_TIMEOUT_MS = 12_000;

// Typy react-native-webview 14 domyślnie dają `WebViewProps & undefined` (= never) w TS 6,
// więc jawnie opisujemy komponent z poprawnymi propsami i refem.
type WebViewHandle = WebView<{}>;
const MapWebView = WebView as unknown as ComponentType<WebViewProps & RefAttributes<WebViewHandle>>;

export function LeafletMap({
  events,
  userCoords,
  onSelectEvent,
  focusCenterTrigger = 0,
}: LeafletMapProps) {
  const webViewRef = useRef<WebViewHandle>(null);
  const [mapReady, setMapReady] = useState(false);
  const [mapFailed, setMapFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (mapReady) return;
    setMapFailed(false);
    const timer = setTimeout(() => setMapFailed(true), MAP_LOAD_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [mapReady, reloadKey]);

  const retry = () => {
    setMapReady(false);
    setReloadKey((key) => key + 1);
  };

  const mappablePlaces = useMemo(
    () =>
      events
        .filter(
          (e) =>
            typeof e.latitude === 'number' &&
            Number.isFinite(e.latitude) &&
            typeof e.longitude === 'number' &&
            Number.isFinite(e.longitude),
        )
        .map((e) => ({
          id: e.id,
          title: e.title,
          category: e.category,
          location: e.location,
          xp: e.xp,
          isDiscovered: e.isDiscovered,
          lat: e.latitude as number,
          lng: e.longitude as number,
        })),
    [events],
  );

  const html = useMemo(() => {
    const primary = theme.colors.primary;
    return `<!DOCTYPE html>
<html lang="pl">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <script>
    // Każdy błąd JS w mapie trafia do aplikacji, zamiast kończyć się cichym timeoutem.
    window.onerror = function (message) {
      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'MAP_ERROR', message: String(message) }));
      }
    };
  </script>
  <style>${LEAFLET_CSS}</style>
  <script>${LEAFLET_JS}</script>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body, #map { width: 100%; height: 100%; background: #EEF0FF; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
    .leaflet-control-attribution { font-size: 10px; opacity: 0.8; }
    .place-pin {
      width: 32px;
      height: 32px;
      border-radius: 50% 50% 50% 0;
      transform: rotate(-45deg);
      display: flex;
      align-items: center;
      justify-content: center;
      border: 2.5px solid #FFFFFF;
      box-shadow: 0 3px 8px rgba(30, 36, 64, 0.32);
    }
    .place-pin-inner {
      transform: rotate(45deg);
      color: #FFFFFF;
      font-weight: 700;
      font-size: 13px;
    }
    .pin-undiscovered { background: ${primary}; }
    .pin-discovered { background: #216449; }
    .user-dot {
      width: 18px;
      height: 18px;
      border-radius: 50%;
      background: #2563EB;
      border: 3px solid #FFFFFF;
      box-shadow: 0 0 0 6px rgba(37, 99, 235, 0.25);
    }
    .popup-card { min-width: 175px; padding: 2px; }
    .popup-cat { font-size: 10px; font-weight: 700; text-transform: uppercase; color: ${primary}; letter-spacing: 0.5px; }
    .popup-title { font-size: 14px; font-weight: 700; color: #1E2440; margin: 3px 0; }
    .popup-meta { font-size: 12px; color: #666D82; margin-bottom: 8px; }
    .popup-btn {
      display: block;
      width: 100%;
      padding: 8px 10px;
      border: none;
      border-radius: 8px;
      background: ${primary};
      color: #FFFFFF;
      font-size: 12px;
      font-weight: 600;
      text-align: center;
      cursor: pointer;
    }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    (function () {
      var map = L.map('map', {
        center: [${GDANSK_CENTER.lat}, ${GDANSK_CENTER.lng}],
        zoom: 13,
        zoomControl: true
      });

      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap'
      }).addTo(map);

      var placesLayer = L.layerGroup().addTo(map);
      var userMarker = null;
      var userAccuracyCircle = null;
      var lastUserCoords = null;

      function postToRN(payload) {
        if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
          window.ReactNativeWebView.postMessage(JSON.stringify(payload));
        }
      }

      // Przycisk w dymku nie ma inline onclick (cudzysłowy w template stringu TS psuły skrypt).
      // Nasłuch w fazie capture, bo Leaflet zatrzymuje propagację kliknięć z dymków.
      document.addEventListener('click', function (e) {
        var btn = e.target && e.target.closest ? e.target.closest('.popup-btn') : null;
        if (btn) postToRN({ type: 'SELECT_EVENT', eventId: btn.getAttribute('data-event-id') });
      }, true);

      function escapeHtml(str) {
        return String(str)
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;');
      }

      function renderPlaces(places) {
        placesLayer.clearLayers();
        if (!Array.isArray(places)) return;

        places.forEach(function (p) {
          var cls = p.isDiscovered ? 'pin-discovered' : 'pin-undiscovered';
          var symbol = p.isDiscovered ? '✓' : '★';
          var icon = L.divIcon({
            className: '',
            html: '<div class="place-pin ' + cls + '"><span class="place-pin-inner">' + symbol + '</span></div>',
            iconSize: [32, 32],
            iconAnchor: [16, 32],
            popupAnchor: [0, -32]
          });

          var statusText = p.isDiscovered ? 'Odkryte · +' + p.xp + ' XP' : 'Do odkrycia · ' + p.xp + ' XP';
          var popupHtml =
            '<div class="popup-card">' +
              '<div class="popup-cat">' + escapeHtml(p.category) + '</div>' +
              '<div class="popup-title">' + escapeHtml(p.title) + '</div>' +
              '<div class="popup-meta">' + escapeHtml(statusText) + '</div>' +
              '<button type="button" class="popup-btn" data-event-id="' + escapeHtml(p.id) + '">Szczegóły miejsca</button>' +
            '</div>';

          L.marker([p.lat, p.lng], { icon: icon })
            .bindPopup(popupHtml)
            .addTo(placesLayer);
        });
      }

      function updateUser(coords, centerOnUser) {
        if (!coords || typeof coords.latitude !== 'number' || typeof coords.longitude !== 'number') {
          if (userMarker) { map.removeLayer(userMarker); userMarker = null; }
          if (userAccuracyCircle) { map.removeLayer(userAccuracyCircle); userAccuracyCircle = null; }
          lastUserCoords = null;
          return;
        }
        lastUserCoords = coords;
        var latLng = [coords.latitude, coords.longitude];

        if (!userMarker) {
          var userIcon = L.divIcon({
            className: '',
            html: '<div class="user-dot"></div>',
            iconSize: [18, 18],
            iconAnchor: [9, 9]
          });
          userMarker = L.marker(latLng, { icon: userIcon, zIndexOffset: 1000 })
            .bindPopup('Twoja aktualna pozycja')
            .addTo(map);
        } else {
          userMarker.setLatLng(latLng);
        }

        if (typeof coords.accuracy === 'number' && coords.accuracy > 0) {
          if (!userAccuracyCircle) {
            userAccuracyCircle = L.circle(latLng, {
              radius: coords.accuracy,
              color: '#2563EB',
              fillColor: '#2563EB',
              fillOpacity: 0.1,
              weight: 1
            }).addTo(map);
          } else {
            userAccuracyCircle.setLatLng(latLng);
            userAccuracyCircle.setRadius(coords.accuracy);
          }
        }

        if (centerOnUser) {
          map.setView(latLng, 15);
        }
      }

      function handleIncoming(raw) {
        try {
          var msg = typeof raw === 'string' ? JSON.parse(raw) : raw;
          if (!msg || !msg.type) return;
          if (msg.type === 'SET_PLACES') {
            renderPlaces(msg.places);
          } else if (msg.type === 'SET_USER') {
            updateUser(msg.coords, Boolean(msg.center));
          } else if (msg.type === 'CENTER_USER') {
            if (lastUserCoords) {
              map.setView([lastUserCoords.latitude, lastUserCoords.longitude], 15);
            } else {
              map.setView([${GDANSK_CENTER.lat}, ${GDANSK_CENTER.lng}], 13);
            }
          }
        } catch (e) {}
      }

      window.addEventListener('message', function (event) { handleIncoming(event.data); });
      document.addEventListener('message', function (event) { handleIncoming(event.data); });

      postToRN({ type: 'MAP_READY' });
    })();
  </script>
</body>
</html>`;
  }, []);

  const sendMessage = (payload: Record<string, unknown>) => {
    if (!webViewRef.current) return;
    const serialized = JSON.stringify(payload);
    webViewRef.current.postMessage(serialized);
  };

  useEffect(() => {
    if (!mapReady) return;
    sendMessage({ type: 'SET_PLACES', places: mappablePlaces });
  }, [mapReady, mappablePlaces]);

  useEffect(() => {
    if (!mapReady) return;
    sendMessage({ type: 'SET_USER', coords: userCoords, center: false });
  }, [mapReady, userCoords]);

  useEffect(() => {
    if (!mapReady || focusCenterTrigger === 0) return;
    sendMessage({ type: 'CENTER_USER' });
  }, [mapReady, focusCenterTrigger]);

  const handleMessage = (event: WebViewMessageEvent) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data?.type === 'MAP_ERROR') {
        console.warn('Błąd mapy:', data.message);
        setMapFailed(true);
      } else if (data?.type === 'MAP_READY') {
        setMapReady(true);
      } else if (data?.type === 'SELECT_EVENT' && typeof data.eventId === 'string') {
        onSelectEvent(data.eventId);
      }
    } catch {
      // Ignore malformed messages
    }
  };

  return (
    <View style={styles.wrapper}>
      <MapWebView
        key={reloadKey}
        ref={webViewRef}
        source={{ html, baseUrl: 'https://event-scout.app/' }}
        originWhitelist={['*']}
        javaScriptEnabled
        domStorageEnabled
        onMessage={handleMessage}
        onError={() => setMapFailed(true)}
        style={styles.webview}
      />
      {!mapReady ? (
        <View style={styles.loaderOverlay}>
          {mapFailed ? (
            <>
              <Text style={styles.failTitle}>Nie udało się wczytać mapy</Text>
              <Text style={styles.failText}>Sprawdź internet w telefonie. Lista miejsc i odkrywanie działają bez sieci.</Text>
              <Pressable accessibilityRole="button" onPress={retry} style={styles.retryButton}>
                <Text style={styles.retryLabel}>Spróbuj ponownie</Text>
              </Pressable>
            </>
          ) : (
            <ActivityIndicator size="large" color={theme.colors.primary} />
          )}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    overflow: 'hidden',
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  webview: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  loaderOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.lg,
  },
  failTitle: { color: theme.colors.text, fontSize: 16, fontWeight: '700', textAlign: 'center' },
  failText: { marginTop: 6, color: theme.colors.textSecondary, fontSize: 13, lineHeight: 19, textAlign: 'center' },
  retryButton: { marginTop: 14, paddingVertical: 10, paddingHorizontal: 18, borderRadius: theme.radius.pill, backgroundColor: theme.colors.primary },
  retryLabel: { color: '#FFFFFF', fontWeight: '700' },
});
