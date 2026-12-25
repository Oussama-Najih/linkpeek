import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';

import { savePin } from '../pin';
import { ChoosePin, EnterPin } from '../PinPad';
import { colors } from '../theme';

export default function ChangePinScreen() {
  const [verified, setVerified] = useState(false);

  const save = async (pin) => {
    await savePin(pin);
    router.back();
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      {verified
        ? <ChoosePin onChosen={save} />
        : <EnterPin title="Code PIN actuel" detail="Saisissez-le pour pouvoir le modifier." onSuccess={() => setVerified(true)} />}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
});
