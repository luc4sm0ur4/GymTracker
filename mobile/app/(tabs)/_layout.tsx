import { useState, useEffect } from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { settingsService } from '../../src/services/settingsService';
import { getTranslations, AppLanguage } from '../../src/i18n/translations';

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const [language, setLanguage] = useState<AppLanguage>(
    () => settingsService.getSettings().language
  );

  useEffect(() => {
    setLanguage(settingsService.getSettings().language);
    return settingsService.subscribe((updated) => {
      setLanguage(updated.language);
    });
  }, []);

  const t = getTranslations(language);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#00ff00',
        tabBarInactiveTintColor: '#64748B',
        tabBarStyle: {
          backgroundColor: '#121824',
          borderTopColor: '#1E293B',
          height: 60 + insets.bottom,
          paddingBottom: Math.max(insets.bottom, 8),
          paddingTop: 8,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: 'bold',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t.tabs.home,
          tabBarAccessibilityLabel: t.tabs.home,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="home" size={size} color={color as string} />
          ),
        }}
      />
      <Tabs.Screen
        name="exercises"
        options={{
          title: t.tabs.exercises,
          tabBarAccessibilityLabel: t.tabs.exercises,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="barbell" size={size} color={color as string} />
          ),
        }}
      />
      <Tabs.Screen
        name="routines"
        options={{
          title: t.tabs.routines,
          tabBarAccessibilityLabel: t.tabs.routines,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="fitness" size={size} color={color as string} />
          ),
        }}
      />
      <Tabs.Screen
        name="progress"
        options={{
          title: t.tabs.progress,
          tabBarAccessibilityLabel: t.tabs.progress,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="stats-chart" size={size} color={color as string} />
          ),
        }}
      />
    </Tabs>
  );
}
