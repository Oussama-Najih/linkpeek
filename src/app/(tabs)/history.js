import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PostRow } from '../../PostRow';
import { usePosts } from '../../PostsContext';
import { ScreenHeader } from '../../ScreenHeader';
import { colors } from '../../theme';

export default function HistoryScreen() {
  const { posts } = usePosts();
  const [query, setQuery] = useState('');
  const [chosen, setChosen] = useState(null);

  const platforms = [...new Set(posts.map((p) => p.platform))].sort();
  const platform = chosen && platforms.includes(chosen) ? chosen : null;
  const words = query.trim().toLowerCase();
  const found = posts.filter((p) =>
    (platform === null || p.platform === platform) &&
    `${p.title} ${p.description ?? ''} ${p.author ?? ''} ${p.url}`.toLowerCase().includes(words));

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <FlatList
        data={found}
        keyExtractor={(p) => p.id}
        renderItem={({ item }) => <PostRow post={item} />}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={styles.header}>
            <ScreenHeader title="Historique" />
            {posts.length > 0 ? (
              <>
                <TextInput
                  style={styles.input}
                  value={query}
                  onChangeText={setQuery}
                  placeholder="Chercher un titre, un texte, un auteur…"
                  placeholderTextColor={colors.muted}
                  accessibilityLabel="Chercher dans l’historique"
                  autoCapitalize="none"
                  autoCorrect={false}
                  returnKeyType="search"
                />
                <View style={styles.chips}>
                  {[null, ...platforms].map((name) => {
                    const selected = name === platform;
                    return (
                      <Pressable
                        key={name ?? 'Tous'}
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                        onPress={() => setChosen(name)}
                        style={[styles.chip, selected && styles.chipSelected]}
                      >
                        <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{name ?? 'Tous'}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          <Text style={styles.empty}>
            {posts.length === 0 ? 'Les liens que vous ouvrez apparaîtront ici.' : 'Aucun lien ne correspond à votre recherche.'}
          </Text>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, gap: 10 },
  header: { gap: 14, marginBottom: 6 },
  input: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingHorizontal: 16, minHeight: 50, fontSize: 16, color: colors.text },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderRadius: 20, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, paddingHorizontal: 14, minHeight: 38, justifyContent: 'center' },
  chipSelected: { backgroundColor: colors.accent, borderColor: colors.accent },
  chipText: { fontSize: 14, fontWeight: '600', color: colors.text },
  chipTextSelected: { color: '#FFFFFF' },
  empty: { fontSize: 15, lineHeight: 22, color: colors.muted },
});
