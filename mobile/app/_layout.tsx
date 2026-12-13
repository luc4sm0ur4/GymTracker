import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import 'react-native-reanimated';
import { initDatabase } from '../src/database/db';
import { useColorScheme } from '@/components/useColorScheme';
export { ErrorBoundary } from 'expo-router';
export const unstable_settings = { initialRouteName: '(tabs)' };

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
  });

  // Inicializa o SQLite e executa as migrações (v1 -> v3) antes de montar qualquer tela
  const [dbInitialized] = useState(() => {
    try {
      initDatabase();
      console.log('Banco de dados SQLite local inicializado com sucesso!');
    } catch (dbError) {
      console.error('Erro ao inicializar o banco de dados SQLite:', dbError);
    }
    return true;
  });

  useEffect(() => {
    if (error) throw error;
  }, [error]);

  useEffect(() => {
    if (loaded && dbInitialized) {
      SplashScreen.hideAsync();
    }
  }, [loaded, dbInitialized]);

  if (!loaded || !dbInitialized) return null;

  return <RootLayoutNav />;
}

function RootLayoutNav() {
  const colorScheme = useColorScheme();

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#000000' } }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="modal" options={{ presentation: 'modal' }} />
        
        {/* Telas Dinâmicas e Modais do GymTracker */}
        <Stack.Screen name="workout/[id]" options={{ presentation: 'modal' }} />
        <Stack.Screen name="create-exercise" options={{ presentation: 'modal' }} />
        <Stack.Screen name="create-routine" options={{ presentation: 'modal' }} />
        <Stack.Screen name="add-to-routine/[id]" options={{ presentation: 'modal' }} />
        <Stack.Screen name="history" options={{ presentation: 'modal' }} />
        <Stack.Screen name="progression" options={{ presentation: 'modal' }} />
      </Stack>
    </ThemeProvider>
  );
}