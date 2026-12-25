import { clearSharedPayloads, getSharedPayloads } from 'expo-sharing';
import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';

export function useSharedText(onText) {
  const callback = useRef(onText);
  useEffect(() => {
    callback.current = onText;
  });

  useEffect(() => {
    const check = () => {
      try {
        const text = getSharedPayloads().map((p) => p.value).join('\n');
        if (!text.trim()) return;
        clearSharedPayloads();
        callback.current(text);
      } catch {
      }
    };
    check();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') check();
    });
    return () => subscription.remove();
  }, []);
}
