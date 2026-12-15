import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import 'react-native-reanimated';
import { initDatabase, DATABASE_FILE_NAME } from '../src/database/db';
import { useColorScheme } from '@/components/useColorScheme';
export { ErrorBoundary } from 'expo-router';
export const unstable_settings = { initialRouteName: '(tabs)' };

SplashScreen.preventAutoHideAsync();

interface DbBootState {
  initialized: boolean;
  error: string | null;
}

const runDatabaseBoot = (): DbBootState => {
  try {
    initDatabase();
    return { initialized: true, error: null };
  } catch (err) {
    const message = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
    console.error('Erro ao inicializar o banco de dados SQLite:', err);
    return { initialized: false, error: message };
  }
};

export default function RootLayout() {
  const [loaded, error] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
  });

  const [dbState, setDbState] = useState<DbBootState>(() => runDatabaseBoot());

  const handleRetryInit = useCallback(() => {
    setDbState(runDatabaseBoot());
  }, []);

  const handleExportDiagnostic = useCallback(async () => {
    try {
      const docDir = FileSystem.documentDirectory || FileSystem.cacheDirectory || '';
      if (!docDir) {
        Alert.alert('Erro', 'Armazenamento inacessível para exportar o diagnóstico.');
        return;
      }

      const normalizedDir = docDir.endsWith('/') ? docDir : `${docDir}/`;
      const rawDbUri = `${normalizedDir}SQLite/${DATABASE_FILE_NAME}`;
      const rawDbInfo = await FileSystem.getInfoAsync(rawDbUri);

      if (rawDbInfo.exists && (await Sharing.isAvailableAsync())) {
        await Sharing.shareAsync(rawDbUri, {
          mimeType: 'application/x-sqlite3',
          dialogTitle: 'Exportar Banco SQLite Bruto (GymTracker)',
        });
        return;
      }

      const diagUri = `${normalizedDir}gymtracker_db_diagnostic_${Date.now()}.json`;
      const diagPayload = {
        timestamp: new Date().toISOString(),
        databaseFile: DATABASE_FILE_NAME,
        error: dbState.error,
      };
      await FileSystem.writeAsStringAsync(diagUri, JSON.stringify(diagPayload, null, 2), {
        encoding: FileSystem.EncodingType.UTF8,
      });

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(diagUri, {
          mimeType: 'application/json',
          dialogTitle: 'Exportar Diagnóstico do GymTracker',
        });
      } else {
        Alert.alert('Diagnóstico Salvo', `Arquivo salvo em: ${diagUri}`);
      }
    } catch (exportErr) {
      console.error('Erro ao exportar diagnóstico do banco:', exportErr);
      Alert.alert('Erro', 'Não foi possível exportar o arquivo de diagnóstico.');
    }
  }, [dbState.error]);

  useEffect(() => {
    if (error) throw error;
  }, [error]);

  useEffect(() => {
    if (loaded) {
      SplashScreen.hideAsync();
    }
  }, [loaded]);

  if (!loaded) return null;

  if (!dbState.initialized || dbState.error) {
    return (
      <View style={styles.errorContainer}>
        <ScrollView contentContainerStyle={styles.errorContent}>
          <View style={styles.errorIconCircle}>
            <Ionicons name="warning-outline" size={40} color="#EF4444" />
          </View>

          <Text style={styles.errorTitle}>Não foi possível abrir seus dados</Text>
          <Text style={styles.errorSubtitle}>
            Ocorreu uma falha ao inicializar ou migrar o banco de dados local. Seus dados
            originais foram preservados pela transação.
          </Text>

          {dbState.error && (
            <View style={styles.errorDetailBox}>
              <Text style={styles.errorDetailLabel}>DETALHE TÉCNICO</Text>
              <Text style={styles.errorDetailText} selectable>
                {dbState.error}
              </Text>
            </View>
          )}

          <TouchableOpacity
            style={styles.primaryRetryBtn}
            onPress={handleRetryInit}
            activeOpacity={0.8}
          >
            <Ionicons name="refresh" size={18} color="#000000" />
            <Text style={styles.primaryRetryText}>Tentar novamente</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryExportBtn}
            onPress={handleExportDiagnostic}
            activeOpacity={0.8}
          >
            <Ionicons name="download-outline" size={18} color="#FFFFFF" />
            <Text style={styles.secondaryExportText}>Exportar banco / diagnóstico</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    );
  }

  return <RootLayoutNav />;
}

function RootLayoutNav() {
  const colorScheme = useColorScheme();

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack
        screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#000000' } }}
      >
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

const styles = StyleSheet.create({
  errorContainer: {
    flex: 1,
    backgroundColor: '#0B0E14',
  },
  errorContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  errorIconCircle: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.35)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 18,
  },
  errorTitle: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 10,
  },
  errorSubtitle: {
    color: '#94A3B8',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 21,
    marginBottom: 20,
  },
  errorDetailBox: {
    width: '100%',
    backgroundColor: '#121824',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 22,
  },
  errorDetailLabel: {
    color: '#64748B',
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 0.6,
    marginBottom: 6,
  },
  errorDetailText: {
    color: '#F87171',
    fontSize: 12,
    lineHeight: 18,
  },
  primaryRetryBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#00ff00',
    paddingVertical: 14,
    borderRadius: 12,
    marginBottom: 12,
  },
  primaryRetryText: {
    color: '#000000',
    fontSize: 15,
    fontWeight: 'bold',
  },
  secondaryExportBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#121824',
    borderWidth: 1,
    borderColor: '#334155',
    paddingVertical: 14,
    borderRadius: 12,
  },
  secondaryExportText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
});
