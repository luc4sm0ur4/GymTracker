import * as FileSystem from 'expo-file-system/legacy';
import { localDbService } from './localDbService';
import { settingsService } from './settingsService';

export interface BackupFileWriter {
  documentDirectory: string | null | undefined;
  EncodingType: typeof FileSystem.EncodingType;
  writeAsStringAsync: (
    fileUri: string,
    contents: string,
    options?: FileSystem.WritingOptions
  ) => Promise<void>;
}

export const createPreRestoreSafetyBackup = async (
  fs: BackupFileWriter = FileSystem
): Promise<string> => {
  const docDir = fs.documentDirectory;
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

  await fs.writeAsStringAsync(fileUri, JSON.stringify(safetyPayload, null, 2), {
    encoding: fs.EncodingType.UTF8,
  });

  return fileUri;
};
