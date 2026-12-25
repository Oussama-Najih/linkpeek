import { useCallback, useState } from 'react';
import { Linking, Platform, Modal, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { formatDate } from './details';
import { identify } from './links';
import { PostFrame } from './PostFrame';
import { colors } from './theme';

export function Viewer({ post, onClose }) {
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const embed = identify(post.url).embed;
  const [fullPage, setFullPage] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const meta = [post.platform, post.author, post.postedAt && formatDate(post.postedAt)].filter(Boolean).join(' · ');
  const shown = fullPage ? null : embed;

  const onFail = useCallback(() => setFailed(true), []);
  const onEmpty = () => (shown ? setFullPage(true) : setFailed(true));
  const switchView = () => { setFailed(false); setFullPage((full) => !full); };

  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <SafeAreaProvider>
        <SafeAreaView style={styles.screen}>
          <View style={styles.bar}>
            <View style={styles.heading}>
              <Text style={styles.title} numberOfLines={1}>{post.title}</Text>
              <Text style={styles.author} numberOfLines={1}>{meta}</Text>
            </View>
            <Pressable onPress={onClose} hitSlop={12} accessibilityRole="button" style={styles.close}>
              <Text style={styles.action}>Fermer</Text>
            </Pressable>
          </View>

          {post.description && post.description !== post.title ? (
            <ScrollView style={styles.details} contentContainerStyle={styles.detailsContent}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded }}
                accessibilityHint="Affiche plus ou moins de la description"
                onPress={() => setExpanded((open) => !open)}
              >
                <Text style={styles.description} numberOfLines={expanded ? undefined : 2}>{post.description}</Text>
              </Pressable>
            </ScrollView>
          ) : null}

          {failed ? (
            <View style={styles.center}>
              <Text style={styles.failTitle}>La publication ne s’est pas chargée</Text>
              <Text style={styles.failText}>Certains réseaux Wi-Fi bloquent les réseaux sociaux : essayez les données mobiles. La publication est peut-être aussi privée ou supprimée.</Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => { setFailed(false); setAttempt((n) => n + 1); }}
              >
                <Text style={styles.action}>Réessayer</Text>
              </Pressable>
            </View>
          ) : (
            <PostFrame key={`${attempt}-${fullPage}`} embed={shown} url={post.url} onFail={onFail} onEmpty={onEmpty} />
          )}

          <View style={styles.footer}>
            <Pressable accessibilityRole="button" onPress={() => void Share.share({ message: post.url }).catch(() => {})} hitSlop={8}>
              <Text style={styles.action}>Partager</Text>
            </Pressable>
            {embed && Platform.OS !== 'web' ? (
              <Pressable accessibilityRole="button" onPress={switchView} hitSlop={8}>
                <Text style={styles.action}>{fullPage ? 'Publication seule' : 'Page entière'}</Text>
              </Pressable>
            ) : null}
            <Pressable accessibilityRole="button" onPress={() => void Linking.openURL(post.url).catch(() => {})} hitSlop={8}>
              <Text style={styles.action}>Ouvrir le site</Text>
            </Pressable>
          </View>
        </SafeAreaView>
      </SafeAreaProvider>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  bar: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 16, borderBottomWidth: 1, borderBottomColor: colors.border },
  heading: { flex: 1 },
  title: { fontSize: 16, fontWeight: '700', color: colors.text },
  author: { fontSize: 13, color: colors.muted, marginTop: 2 },
  details: { flexGrow: 0, maxHeight: 220, borderBottomWidth: 1, borderBottomColor: colors.border },
  detailsContent: { paddingHorizontal: 16, paddingVertical: 10 },
  description: { fontSize: 14, lineHeight: 20, color: colors.text },
  close: { paddingVertical: 4 },
  action: { fontSize: 16, fontWeight: '600', color: colors.accent },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 12 },
  failTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
  failText: { fontSize: 15, color: colors.muted, textAlign: 'center' },
  footer: { flexDirection: 'row', justifyContent: 'space-between', padding: 16, borderTopWidth: 1, borderTopColor: colors.border },
});
