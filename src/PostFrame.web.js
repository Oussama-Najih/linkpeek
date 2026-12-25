import { StyleSheet, Text, View } from 'react-native';
import { colors } from './theme';

export function PostFrame({ embed }) {
  if (embed === null) {
    return (
      <View style={styles.center}>
        <Text style={styles.text}>
          Ce site ne peut pas être affiché dans une page web. Utilisez « Ouvrir le site », ou l’application LinkPeek sur téléphone.
        </Text>
      </View>
    );
  }
  return (
    <iframe
      src={embed}
      title="Publication"
      style={{ border: 0, flex: 1, width: '100%' }}
      allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
      allowFullScreen
      referrerPolicy="strict-origin-when-cross-origin"
    />
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  text: { fontSize: 16, lineHeight: 23, color: colors.muted, textAlign: 'center', maxWidth: 420 },
});
