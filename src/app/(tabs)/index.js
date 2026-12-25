import * as Clipboard from 'expo-clipboard';
import { Link } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PostRow } from '../../PostRow';
import { usePosts } from '../../PostsContext';
import { ScreenHeader } from '../../ScreenHeader';
import { colors } from '../../theme';

const LATEST = 3;

export default function HomeScreen() {
  const { posts, loading, message, setMessage, show } = usePosts();
  const [text, setText] = useState('');

  const paste = async () => {
    try {
      await show(await Clipboard.getStringAsync());
    } catch {
      setMessage('LinkPeek n’a pas pu lire le presse-papiers. Collez plutôt le lien dans le champ.');
    }
  };

  const submit = async () => {
    if (await show(text)) setText('');
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <ScreenHeader title="LinkPeek" />
        <Text style={styles.intro}>Voyez la publication qu’on vous a envoyée, sans ouvrir le réseau social.</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Coller le lien copié"
          onPress={() => void paste()}
          style={({ pressed }) => [styles.button, pressed && styles.pressed]}
        >
          {loading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.buttonText}>Coller le lien copié</Text>}
        </Pressable>
        <TextInput
          style={styles.input}
          value={text}
          onChangeText={setText}
          onSubmitEditing={() => void submit()}
          placeholder="Ou saisissez un lien ici"
          placeholderTextColor={colors.muted}
          accessibilityLabel="Lien"
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          returnKeyType="go"
        />
        {message ? <Text style={styles.message} accessibilityLiveRegion="polite">{message}</Text> : null}
        {posts.length > 0 ? (
          <View style={styles.latest}>
            <Text style={styles.section}>Récents</Text>
            {posts.length > LATEST ? (
              <Link href="/history" style={styles.link}>Tout voir ({posts.length})</Link>
            ) : null}
          </View>
        ) : (
          <Text style={styles.empty}>Dans WhatsApp ou TikTok, copiez un lien, puis revenez ici et touchez le bouton.</Text>
        )}
        {posts.slice(0, LATEST).map((post) => <PostRow key={post.id} post={post} />)}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, gap: 14 },
  intro: { fontSize: 16, lineHeight: 23, color: colors.muted },
  button: { backgroundColor: colors.accent, borderRadius: 12, minHeight: 54, alignItems: 'center', justifyContent: 'center' },
  buttonText: { color: '#FFFFFF', fontSize: 17, fontWeight: '700' },
  pressed: { opacity: 0.7 },
  input: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingHorizontal: 16, minHeight: 50, fontSize: 16, color: colors.text },
  message: { fontSize: 14, color: colors.error },
  latest: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 10 },
  section: { fontSize: 18, fontWeight: '700', color: colors.text },
  link: { fontSize: 15, fontWeight: '600', color: colors.accent, paddingVertical: 6 },
  empty: { fontSize: 15, lineHeight: 22, color: colors.muted },
});
