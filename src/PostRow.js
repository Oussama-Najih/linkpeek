import { Ionicons } from '@react-native-vector-icons/ionicons';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { formatDate } from './details';
import { pictureUri } from './pictures';
import { usePosts } from './PostsContext';
import { colors, platformColors, platformLogos } from './theme';

export function PostRow({ post }) {
  const { open, remove } = usePosts();
  const [broken, setBroken] = useState([]);
  const image = [post.picture && pictureUri(post.picture), post.image].find((uri) => uri && !broken.includes(uri));
  const meta = [post.platform, post.author, post.postedAt && formatDate(post.postedAt)].filter(Boolean).join(' · ');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Appui long pour supprimer"
      onPress={() => open(post)}
      onLongPress={() => remove(post)}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={[styles.thumb, { backgroundColor: platformColors[post.platform] }]}>
        {image
          ? <Image source={{ uri: image }} style={StyleSheet.absoluteFill} onError={() => setBroken((all) => [...all, image])} />
          : <Ionicons name={platformLogos[post.platform]} size={32} color="#FFFFFF" />}
      </View>
      <View style={styles.info}>
        <Text style={styles.title} numberOfLines={2}>{post.title}</Text>
        {post.description && post.description !== post.title
          ? <Text style={styles.description} numberOfLines={2}>{post.description}</Text>
          : null}
        <Text style={styles.meta} numberOfLines={1}>{meta}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 14, backgroundColor: colors.surface, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: colors.border },
  pressed: { opacity: 0.7 },
  thumb: { width: 60, height: 76, borderRadius: 8, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  info: { flex: 1, justifyContent: 'center', gap: 4 },
  title: { fontSize: 16, lineHeight: 21, fontWeight: '600', color: colors.text },
  description: { fontSize: 14, lineHeight: 19, color: colors.muted },
  meta: { fontSize: 13, color: colors.muted },
});
