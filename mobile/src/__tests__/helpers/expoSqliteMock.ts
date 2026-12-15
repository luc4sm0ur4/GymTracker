import { openMemoryDatabaseSync } from './sqliteMemoryAdapter';

export const openDatabaseSync = (name: string) => openMemoryDatabaseSync(name);

export default {
  openDatabaseSync,
};
