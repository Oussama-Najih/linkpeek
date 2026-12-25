import { Ionicons } from '@react-native-vector-icons/ionicons';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { checkPin, PIN_LENGTH, readBlockedUntil } from './pin';
import { colors } from './theme';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'delete'];

function PinPad({ title, detail, error, disabled = false, onComplete }) {
  const pin = useRef('');
  const [length, setLength] = useState(0);

  const press = async (key) => {
    if (disabled || pin.current.length >= PIN_LENGTH) return;
    pin.current = key === 'delete' ? pin.current.slice(0, -1) : pin.current + key;
    setLength(pin.current.length);
    if (pin.current.length < PIN_LENGTH) return;
    try {
      await onComplete(pin.current);
    } finally {
      pin.current = '';
      setLength(0);
    }
  };

  return (
    <View style={styles.pad}>
      <Text style={styles.title}>{title}</Text>
      {detail ? <Text style={styles.detail}>{detail}</Text> : null}
      <View style={styles.dots} accessible accessibilityLabel={`${length} chiffres sur ${PIN_LENGTH}`}>
        {Array.from({ length: PIN_LENGTH }, (_, i) => <View key={i} style={[styles.dot, i < length && styles.dotFull]} />)}
      </View>
      <Text style={styles.error} accessibilityLiveRegion="polite">{error ?? ' '}</Text>
      <View style={[styles.keys, disabled && styles.dimmed]}>
        {KEYS.map((key) => (key === '' ? <View key="empty" style={styles.key} /> : (
          <Pressable
            key={key}
            accessibilityRole="button"
            accessibilityLabel={key === 'delete' ? 'Effacer le dernier chiffre' : key}
            accessibilityState={{ disabled }}
            disabled={disabled}
            onPress={() => void press(key)}
            style={({ pressed }) => [styles.key, key !== 'delete' && styles.digit, pressed && styles.dimmed]}
          >
            {key === 'delete'
              ? <Ionicons name="backspace-outline" size={28} color={colors.text} />
              : <Text style={styles.digitText}>{key}</Text>}
          </Pressable>
        )))}
      </View>
    </View>
  );
}

export function EnterPin({ title, detail, onSuccess }) {
  const [error, setError] = useState(null);
  const [blockedUntil, setBlockedUntil] = useState(0);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    readBlockedUntil().then(setBlockedUntil, () => {});
  }, []);

  useEffect(() => {
    if (blockedUntil === 0) return;
    const timer = setInterval(() => {
      setNow(Date.now());
      if (Date.now() >= blockedUntil) setBlockedUntil(0);
    }, 500);
    return () => clearInterval(timer);
  }, [blockedUntil]);

  const seconds = Math.max(0, Math.ceil((blockedUntil - now) / 1000));
  const wait = seconds >= 60 ? `${Math.ceil(seconds / 60)} min` : `${seconds} s`;

  const check = async (pin) => {
    try {
      const result = await checkPin(pin);
      if (result.ok) {
        onSuccess();
        return;
      }
      setNow(Date.now());
      setBlockedUntil(result.blockedUntil);
      setError('Code incorrect.');
    } catch {
      setError('Le code n’a pas pu être vérifié. Réessayez.');
    }
  };

  return (
    <PinPad
      title={title}
      detail={detail}
      error={seconds > 0 ? `Trop d’erreurs. Réessayez dans ${wait}.` : error}
      disabled={seconds > 0}
      onComplete={check}
    />
  );
}

export function ChoosePin({ detail, onChosen }) {
  const [first, setFirst] = useState(null);
  const [error, setError] = useState(null);

  const next = async (pin) => {
    setError(null);
    if (first === null) {
      setFirst(pin);
      return;
    }
    setFirst(null);
    if (pin !== first) {
      setError('Les deux codes sont différents. Recommencez.');
      return;
    }
    try {
      await onChosen(pin);
    } catch {
      setError('Le code n’a pas pu être enregistré. Réessayez.');
    }
  };

  return (
    <PinPad
      title={first === null ? 'Choisissez un code PIN' : 'Confirmez le code PIN'}
      detail={first === null ? detail : 'Saisissez le même code une deuxième fois.'}
      error={error}
      onComplete={next}
    />
  );
}

const styles = StyleSheet.create({
  pad: { alignItems: 'center', gap: 12 },
  title: { fontSize: 24, fontWeight: '800', color: colors.text, textAlign: 'center' },
  detail: { fontSize: 15, lineHeight: 22, color: colors.muted, textAlign: 'center', maxWidth: 320 },
  dots: { flexDirection: 'row', gap: 18, marginTop: 12 },
  dot: { width: 16, height: 16, borderRadius: 8, borderWidth: 2, borderColor: colors.accent },
  dotFull: { backgroundColor: colors.accent },
  error: { fontSize: 14, minHeight: 20, color: colors.error, textAlign: 'center' },
  keys: { flexDirection: 'row', flexWrap: 'wrap', width: 264, gap: 18 },
  key: { width: 76, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
  digit: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  digitText: { fontSize: 26, fontWeight: '600', color: colors.text },
  dimmed: { opacity: 0.5 },
});
