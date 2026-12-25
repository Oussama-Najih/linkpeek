import { useEffect } from 'react';
import { BackHandler, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { confirmAction } from './confirm';
import { useLock } from './LockContext';
import { ChoosePin, EnterPin } from './PinPad';
import { usePosts } from './PostsContext';
import { colors } from './theme';

export function LockScreen() {
  const { status, leftAt, unlock, createPin, forgetPin } = useLock();
  const { sharedAt, eraseAll } = usePosts();

  useEffect(() => {
    if (status === 'open') return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      BackHandler.exitApp();
      return true;
    });
    return () => subscription.remove();
  }, [status]);

  if (status === 'open') return null;

  const received = sharedAt > leftAt;
  const forgot = () => confirmAction(
    'Code oublié ?',
    'Le code ne peut pas être retrouvé. Pour en créer un nouveau, tous les liens de ce téléphone seront effacés.',
    'Tout effacer',
    () => {
      eraseAll();
      void forgetPin().catch(() => {});
    },
  );

  return (
    <View style={styles.cover} accessibilityViewIsModal>
      <SafeAreaView style={styles.screen}>
        {status === 'loading' ? null : (
          <ScrollView contentContainerStyle={styles.content}>
            <Text style={styles.brand}>LinkPeek</Text>
            {received ? (
              <Text style={styles.notice}>Lien reçu et enregistré. Il s’affichera après le code.</Text>
            ) : null}
            {status === 'setup' ? (
              <ChoosePin detail="Il protège vos liens enregistrés sur ce téléphone." onChosen={createPin} />
            ) : (
              <>
                <EnterPin title="Saisissez votre code PIN" onSuccess={unlock} />
                <Pressable accessibilityRole="button" onPress={forgot} hitSlop={12}>
                  <Text style={styles.forgot}>Code oublié ?</Text>
                </Pressable>
              </>
            )}
          </ScrollView>
        )}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  cover: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: colors.background },
  screen: { flex: 1 },
  content: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 20 },
  brand: { fontSize: 18, fontWeight: '700', color: colors.accent },
  notice: { fontSize: 15, lineHeight: 21, color: colors.text, textAlign: 'center', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 12 },
  forgot: { fontSize: 15, fontWeight: '600', color: colors.accent },
});
