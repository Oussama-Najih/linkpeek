import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { exportBackup, pickBackup } from '../backup';
import { backupName, backupText, LIMITS, readBackup } from '../history';
import { useLock } from '../LockContext';
import { DELAYS, NEVER } from '../pin';
import { usePosts } from '../PostsContext';
import { colors } from '../theme';

const count = (n, one, many) => `${n} ${n > 1 ? many : one}`;

export default function SettingsScreen() {
  const { posts, limit, setLimit, importPosts, clear } = usePosts();
  const { delay, setDelay } = useLock();
  const [busy, setBusy] = useState(null);
  const [result, setResult] = useState(null);

  const save = async () => {
    setBusy('export');
    setResult(null);
    try {
      await exportBackup(backupName(), backupText(posts));
    } catch {
      setResult({ text: 'La sauvegarde n’a pas pu être exportée. Réessayez.', error: true });
    } finally {
      setBusy(null);
    }
  };

  const restore = async () => {
    setBusy('import');
    setResult(null);
    try {
      const text = await pickBackup();
      if (text === null) return;
      const imported = readBackup(text);
      if (!imported) {
        setResult({ text: 'Ce fichier n’est pas une sauvegarde LinkPeek.', error: true });
        return;
      }
      const { added, known, noRoom } = importPosts(imported);
      const parts = [count(added, 'lien ajouté', 'liens ajoutés')];
      if (known > 0) parts.push(count(known, 'déjà présent', 'déjà présents'));
      if (noRoom > 0) parts.push(`${count(noRoom, 'ignoré', 'ignorés')} car la liste est pleine (augmentez le maximum)`);
      setResult({ text: `${parts.join(', ')}.` });
    } catch {
      setResult({ text: 'Le fichier n’a pas pu être lu. Réessayez.', error: true });
    } finally {
      setBusy(null);
    }
  };

  const cannotExport = busy !== null || posts.length === 0;

  return (
    <SafeAreaView style={styles.screen} edges={['left', 'right', 'bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.section}>Nombre maximum de liens</Text>
        <Text style={styles.text}>
          {`${posts.length} sur ${limit} utilisés. Quand la liste est pleine, le lien le plus ancien est supprimé.`}
        </Text>
        <View style={styles.choices}>
          {LIMITS.map((value) => {
            const selected = value === limit;
            return (
              <Pressable
                key={value}
                accessibilityRole="button"
                accessibilityLabel={`${value} liens`}
                accessibilityState={{ selected }}
                onPress={() => setLimit(value)}
                style={[styles.choice, selected && styles.choiceSelected]}
              >
                <Text style={[styles.choiceText, selected && styles.choiceTextSelected]}>{value}</Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={[styles.section, styles.next]}>Code PIN</Text>
        <Text style={styles.text}>Redemander le code quand l’application a été quittée depuis :</Text>
        <View style={styles.choices}>
          {DELAYS.map(({ value, label }) => {
            const selected = value === delay;
            return (
              <Pressable
                key={value}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => setDelay(value)}
                style={[styles.choice, styles.wide, selected && styles.choiceSelected]}
              >
                <Text style={[styles.choiceText, selected && styles.choiceTextSelected]}>{label}</Text>
              </Pressable>
            );
          })}
        </View>
        {delay === NEVER ? (
          <Text style={styles.result}>Le code n’est plus demandé : toute personne qui a ce téléphone déverrouillé peut voir vos liens.</Text>
        ) : null}
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/change-pin')}
          style={({ pressed }) => [styles.button, styles.secondary, pressed && styles.dimmed]}
        >
          <Text style={[styles.buttonText, styles.secondaryText]}>Modifier le code</Text>
        </Pressable>

        <Text style={[styles.section, styles.next]}>Sauvegarde</Text>
        <Text style={styles.text}>
          {posts.length === 0
            ? 'Il n’y a encore aucun lien à exporter.'
            : 'Crée un fichier avec vos liens, titres, descriptions, auteurs et dates. Les images ne sont pas incluses.'}
          {' Importer ajoute les liens d’une sauvegarde, sans supprimer les vôtres.'}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Exporter la sauvegarde"
          accessibilityState={{ disabled: cannotExport }}
          disabled={cannotExport}
          onPress={() => void save()}
          style={({ pressed }) => [styles.button, (pressed || cannotExport) && styles.dimmed]}
        >
          {busy === 'export' ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.buttonText}>Exporter la sauvegarde</Text>}
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Importer une sauvegarde"
          accessibilityState={{ disabled: busy !== null }}
          disabled={busy !== null}
          onPress={() => void restore()}
          style={({ pressed }) => [styles.button, styles.secondary, (pressed || busy !== null) && styles.dimmed]}
        >
          {busy === 'import'
            ? <ActivityIndicator color={colors.accent} />
            : <Text style={[styles.buttonText, styles.secondaryText]}>Importer une sauvegarde</Text>}
        </Pressable>
        {result ? (
          <Text style={[styles.result, result.error && styles.error]} accessibilityLiveRegion="polite">{result.text}</Text>
        ) : null}

        {posts.length > 0 ? (
          <>
            <Text style={[styles.section, styles.next]}>Historique</Text>
            <Text style={styles.text}>Supprime tous les liens et leurs images de ce téléphone.</Text>
            <Pressable
              accessibilityRole="button"
              onPress={clear}
              style={({ pressed }) => [styles.button, styles.danger, pressed && styles.dimmed]}
            >
              <Text style={[styles.buttonText, styles.dangerText]}>Tout effacer</Text>
            </Pressable>
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, gap: 12 },
  section: { fontSize: 18, fontWeight: '700', color: colors.text },
  next: { marginTop: 20 },
  text: { fontSize: 15, lineHeight: 22, color: colors.muted },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  wide: { flexBasis: '30%' },
  choice: { flex: 1, minHeight: 48, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  choiceSelected: { backgroundColor: colors.accent, borderColor: colors.accent },
  choiceText: { fontSize: 16, fontWeight: '600', color: colors.text },
  choiceTextSelected: { color: '#FFFFFF' },
  button: { backgroundColor: colors.accent, borderRadius: 12, minHeight: 54, alignItems: 'center', justifyContent: 'center' },
  dimmed: { opacity: 0.6 },
  buttonText: { color: '#FFFFFF', fontSize: 17, fontWeight: '700' },
  secondary: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.accent },
  secondaryText: { color: colors.accent },
  danger: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.error },
  dangerText: { color: colors.error },
  result: { fontSize: 14, lineHeight: 20, color: colors.text },
  error: { color: colors.error },
});
