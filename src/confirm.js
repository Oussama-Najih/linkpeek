import { Alert, Platform } from 'react-native';

export function confirmAction(title, detail, action, onConfirm) {
  if (Platform.OS === 'web') {
    if (window.confirm(`${title}\n${detail}`)) onConfirm();
    return;
  }
  Alert.alert(title, detail, [
    { text: 'Annuler', style: 'cancel' },
    { text: action, style: 'destructive', onPress: onConfirm },
  ]);
}
