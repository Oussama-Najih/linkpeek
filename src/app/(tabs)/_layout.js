import { Tabs } from 'expo-router';
import { Text } from 'react-native';

import { colors } from '../../theme';

const icon = (symbol) => ({ focused }) =>
  <Text style={{ fontSize: 18, lineHeight: 22, opacity: focused ? 1 : 0.5 }}>{symbol}</Text>;

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.muted,
        tabBarHideOnKeyboard: true,
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Accueil', tabBarIcon: icon('🔗') }} />
      <Tabs.Screen name="history" options={{ title: 'Historique', tabBarIcon: icon('🕘') }} />
    </Tabs>
  );
}
