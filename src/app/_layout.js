import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { LockProvider } from '../LockContext';
import { LockScreen } from '../LockScreen';
import { PostsProvider } from '../PostsContext';
import { colors } from '../theme';

const withHeader = (title) => ({
  headerShown: true,
  title,
  headerTintColor: colors.text,
  headerStyle: { backgroundColor: colors.background },
  headerShadowVisible: false,
});

export default function RootLayout() {
  return (
    <LockProvider>
      <PostsProvider>
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="settings" options={withHeader('Réglages')} />
          <Stack.Screen name="change-pin" options={withHeader('Modifier le code')} />
        </Stack>
        <LockScreen />
      </PostsProvider>
    </LockProvider>
  );
}
