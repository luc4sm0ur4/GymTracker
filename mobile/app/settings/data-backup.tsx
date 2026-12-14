import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { localDbService } from '../../src/services/localDbService';
import { settingsService, DEFAULT_SETTINGS } from '../../src/services/settingsService';

export const createPreRestoreSafetyBackup = async (): Promise<string> => {
  const docDir = FileSystem.documentDirectory;
  if (!docDir) {
    throw new Error('Diretório de documentos indisponível no dispositivo.');
  }

  const dbData = localDbService.exportDatabaseJSON();
  const safetyPayload = {
    ...dbData,
    settings: settingsService.getSettings(),
  };

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const filename = `gymtracker_pre_restore_${timestamp}.json`;
  const fileUri = docDir.endsWith('/') ? `${docDir}${filename}` : `${docDir}/${filename}`;

  await FileSystem.writeAsStringAsync(fileUri, JSON.stringify(safetyPayload, null, 2), {
    encoding: FileSystem.EncodingType.UTF8,
  });

  return fileUri;
};

export default function DataBackupScreen() {
  const router = useRouter();

  const readPickedFileContent = async (fileUri: string): Promise<string> => {
    try {
      const response = await fetch(fileUri);
      const text = await response.text();
      if (text !== undefined && text !== null) {
        return text;
      }
    } catch {
      // Fallback para FileSystem legacy caso necessário
    }

    return await FileSystem.readAsStringAsync(fileUri, {
      encoding: FileSystem.EncodingType.UTF8,
    });
  };

  // 1. Exporta arquivo JSON (Banco + Preferências)
  const handleExportBackup = async () => {
    try {
      const dbData = localDbService.exportDatabaseJSON();
      const backupPayload = {
        ...dbData,
        settings: settingsService.getSettings(),
      };
      const jsonString = JSON.stringify(backupPayload, null, 2);
      const filename = `gymtracker_backup_${new Date().toISOString().split('T')[0]}.json`;

      const baseDir = FileSystem.documentDirectory || FileSystem.cacheDirectory || '';

      if (!baseDir) {
        Alert.alert(
          'Erro de Armazenamento',
          'Não foi possível acessar a pasta de arquivos do dispositivo.'
        );
        return;
      }

      const fileUri = baseDir.endsWith('/') ? `${baseDir}${filename}` : `${baseDir}/${filename}`;

      await FileSystem.writeAsStringAsync(fileUri, jsonString, {
        encoding: FileSystem.EncodingType.UTF8,
      });

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(fileUri, {
          mimeType: 'application/json',
          dialogTitle: 'Exportar Backup do GymTracker',
          UTI: 'public.json',
        });
      } else {
        Alert.alert('Backup Criado', `Arquivo salvo em: ${fileUri}`);
      }
    } catch (error) {
      console.error('Erro ao exportar backup:', error);
      Alert.alert('Erro', 'Não foi possível gerar o arquivo de backup.');
    }
  };

  // 2. Importa arquivo JSON com backup de segurança prévio + validação transacional
  const handleImportBackup = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/json', 'text/plain', 'application/octet-stream'],
        copyToCacheDirectory: true,
      });

      if (result.canceled || !result.assets || result.assets.length === 0) return;

      const fileUri = result.assets[0].uri;
      const content = await readPickedFileContent(fileUri);
      const parsedData = JSON.parse(content);

      Alert.alert(
        'Restaurar Backup',
        'A importação irá substituir os exercícios, rotinas e histórico atuais. Um backup automático de segurança do estado atual será salvo antes da restauração. Deseja continuar?',
        [
          { text: 'Cancelar', style: 'cancel' },
          {
            text: 'Restaurar',
            style: 'destructive',
            onPress: async () => {
              let safetyBackupUri: string;
              try {
                safetyBackupUri = await createPreRestoreSafetyBackup();
              } catch (safetyError) {
                console.error('Falha ao criar backup de segurança:', safetyError);
                Alert.alert(
                  'Restauração Cancelada',
                  'Não foi possível criar o arquivo de backup de segurança antes de restaurar. Seus dados atuais não foram alterados.'
                );
                return;
              }

              const importResult = localDbService.importDatabaseJSON(parsedData);
              if (importResult.success) {
                try {
                  const rawSettings = parsedData?.settings;
                  if (rawSettings && typeof rawSettings === 'object') {
                    settingsService.updateSettings({
                      athleteName:
                        typeof rawSettings.athleteName === 'string' &&
                        rawSettings.athleteName.trim()
                          ? rawSettings.athleteName.trim()
                          : DEFAULT_SETTINGS.athleteName,
                      weeklyGoal:
                        Number.isFinite(Number(rawSettings.weeklyGoal)) &&
                        Number(rawSettings.weeklyGoal) >= 1
                          ? Number(rawSettings.weeklyGoal)
                          : DEFAULT_SETTINGS.weeklyGoal,
                      defaultRestSeconds:
                        Number.isFinite(Number(rawSettings.defaultRestSeconds)) &&
                        Number(rawSettings.defaultRestSeconds) > 0
                          ? Number(rawSettings.defaultRestSeconds)
                          : DEFAULT_SETTINGS.defaultRestSeconds,
                      autoStartRestTimer:
                        typeof rawSettings.autoStartRestTimer === 'boolean'
                          ? rawSettings.autoStartRestTimer
                          : DEFAULT_SETTINGS.autoStartRestTimer,
                      soundAlertEnabled:
                        typeof rawSettings.soundAlertEnabled === 'boolean'
                          ? rawSettings.soundAlertEnabled
                          : DEFAULT_SETTINGS.soundAlertEnabled,
                      vibrationAlertEnabled:
                        typeof rawSettings.vibrationAlertEnabled === 'boolean'
                          ? rawSettings.vibrationAlertEnabled
                          : DEFAULT_SETTINGS.vibrationAlertEnabled,
                      weightUnit: rawSettings.weightUnit === 'lb' ? 'lb' : 'kg',
                      oneRmFormula:
                        rawSettings.oneRmFormula === 'brzycki' ||
                        rawSettings.oneRmFormula === 'lander'
                          ? rawSettings.oneRmFormula
                          : 'epley',
                      language:
                        typeof rawSettings.language === 'string' &&
                        rawSettings.language.trim()
                          ? rawSettings.language.trim()
                          : DEFAULT_SETTINGS.language,
                    });
                  }
                } catch (settingsErr) {
                  console.warn('Preferências inválidas ignoradas na restauração:', settingsErr);
                }

                Alert.alert(
                  'Backup Restaurado',
                  `Seus dados foram restaurados com sucesso.\n\nBackup de segurança salvo em:\n${safetyBackupUri}`
                );
              } else {
                Alert.alert(
                  'Erro na Importação',
                  importResult.error ||
                    'O arquivo selecionado não contém um formato de backup válido.'
                );
              }
            },
          },
        ]
      );
    } catch (error) {
      console.error('Erro ao importar backup:', error);
      Alert.alert('Erro', 'Falha ao ler o arquivo JSON de backup selecionado.');
    }
  };

  // 3. Redefinir Tudo
  const handleResetAll = () => {
    Alert.alert(
      'Redefinir Tudo',
      'Tem certeza que deseja apagar TODOS os exercícios, treinos e históricos do aplicativo? Esta ação não pode ser desfeita.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Apagar Todos os Dados',
          style: 'destructive',
          onPress: () => {
            const success = localDbService.resetDatabaseData();
            settingsService.resetSettings();
            if (success) {
              Alert.alert('Banco Limpo', 'Todos os dados foram excluídos.');
              router.replace('/');
            } else {
              Alert.alert('Erro', 'Falha ao resetar os dados.');
            }
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      {/* Botão Voltar */}
      <TouchableOpacity style={styles.backHeader} onPress={() => router.back()}>
        <Ionicons name="chevron-back" size={22} color="#00ff00" />
        <Text style={styles.backHeaderText}>Configurações</Text>
      </TouchableOpacity>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.pageTitle}>Dados e backup</Text>

        {/* Seção 1: Fazer backup */}
        <Text style={styles.sectionLabel}>Fazer backup</Text>
        <View style={styles.groupCard}>
          <TouchableOpacity style={styles.rowItem} onPress={handleExportBackup} activeOpacity={0.7}>
            <View style={[styles.iconBox, { backgroundColor: '#3B82F6' }]}>
              <Ionicons name="cloud-upload-outline" size={18} color="#FFFFFF" />
            </View>
            <Text style={styles.rowTitle}>Exportar backup (JSON)</Text>
            <Ionicons name="chevron-forward" size={18} color="#64748B" />
          </TouchableOpacity>
        </View>

        {/* Seção 2: Trazer dados */}
        <Text style={styles.sectionLabel}>Trazer dados</Text>
        <View style={styles.groupCard}>
          <TouchableOpacity style={styles.rowItem} onPress={handleImportBackup} activeOpacity={0.7}>
            <View style={[styles.iconBox, { backgroundColor: '#06B6D4' }]}>
              <Ionicons name="cloud-download-outline" size={18} color="#FFFFFF" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>Importar backup (JSON)</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#64748B" />
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity
            style={styles.rowItem}
            activeOpacity={0.7}
            onPress={() =>
              Alert.alert(
                'Em Breve',
                'A importação direta de outros apps estará disponível nas próximas versões.'
              )
            }
          >
            <View style={[styles.iconBox, { backgroundColor: '#06B6D4' }]}>
              <Ionicons name="download-outline" size={18} color="#FFFFFF" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>Importar de outro aplicativo</Text>
              <Text style={styles.rowSub}>FitNotes, Strong, Hevy ou Apple Saúde</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#64748B" />
          </TouchableOpacity>
        </View>

        {/* Seção 3: Redefinir tudo */}
        <View style={styles.resetCard}>
          <TouchableOpacity style={styles.rowItem} onPress={handleResetAll} activeOpacity={0.7}>
            <View style={[styles.iconBox, { backgroundColor: '#EF4444' }]}>
              <Ionicons name="trash-outline" size={18} color="#FFFFFF" />
            </View>
            <Text style={styles.resetText}>Redefinir tudo</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B0E14' },
  backHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingTop: 56,
    paddingHorizontal: 16,
    paddingBottom: 10,
  },
  backHeaderText: { color: '#00ff00', fontSize: 16, fontWeight: 'bold' },

  content: { padding: 16, paddingBottom: 40 },
  pageTitle: { fontSize: 28, fontWeight: 'bold', color: '#FFFFFF', marginBottom: 20 },

  sectionLabel: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: 'bold',
    marginBottom: 8,
    marginTop: 10,
  },

  groupCard: {
    backgroundColor: '#121824',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 20,
    overflow: 'hidden',
  },
  rowItem: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12 },
  iconBox: {
    width: 34,
    height: 34,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rowTitle: { color: '#FFFFFF', fontSize: 15, fontWeight: '600', flex: 1 },
  rowSub: { color: '#64748B', fontSize: 11, marginTop: 2 },

  divider: { height: 1, backgroundColor: '#1E293B', marginLeft: 62 },

  resetCard: {
    backgroundColor: '#121824',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginTop: 10,
  },
  resetText: { color: '#EF4444', fontSize: 15, fontWeight: 'bold', flex: 1 },
});