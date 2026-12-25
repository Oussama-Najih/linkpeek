import { Ionicons } from '@react-native-vector-icons/ionicons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from './theme';

export function ScreenHeader({ title }) {
  return (
    <View style={styles.header}>
      <Text style={styles.title}>{title}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Réglages"
        hitSlop={12}
        onPress={() => router.push('/settings')}
        style={({ pressed }) => pressed && styles.pressed}
      >
        <Ionicons name="settings-outline" size={26} color={colors.text} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 },
  title: { fontSize: 32, fontWeight: '800', color: colors.text },
  pressed: { opacity: 0.7 },
});
