import { Ionicons } from '@expo/vector-icons';
import {
  Image,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useState } from 'react';
import { theme } from '../constants/theme';

interface EventImageProps {
  imageUrl?: string;
  imageAsset?: number;
  accessibilityLabel?: string;
  containerStyle?: StyleProp<ViewStyle>;
  placeholderIconSize?: number;
}

export function EventImage({
  imageUrl,
  imageAsset,
  accessibilityLabel,
  containerStyle,
  placeholderIconSize = 26,
}: EventImageProps) {
  const [failedImage, setFailedImage] = useState<string | number | undefined>();
  const imageKey = imageAsset ?? imageUrl;
  const showImage = imageKey !== undefined && imageKey !== failedImage;

  return (
    <View style={[styles.container, containerStyle]}>
      {showImage ? (
        <Image
          source={imageAsset ?? { uri: imageUrl }}
          accessibilityLabel={accessibilityLabel}
          onError={() => setFailedImage(imageKey)}
          resizeMode="cover"
          style={styles.image}
        />
      ) : (
        <Placeholder iconSize={placeholderIconSize} />
      )}
    </View>
  );
}

function Placeholder({ iconSize }: { iconSize: number }) {
  return (
    <View style={styles.placeholder}>
      <Ionicons
        name="sparkles-outline"
        size={iconSize}
        color={theme.colors.primary}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    backgroundColor: theme.colors.placeholder,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
