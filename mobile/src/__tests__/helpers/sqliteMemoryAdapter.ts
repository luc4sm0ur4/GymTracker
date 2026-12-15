import Database from 'better-sqlite3';

export type SQLiteBindParam = string | number | null | boolean | Uint8Array;
export interface SQLiteRunResult {
  lastInsertRowId: number;
  changes: number;
}

export interface ExpoSQLiteCompatibleDatabase {
  execSync: (source: string) => void;
  runSync: (source: string, params?: SQLiteBindParam[] | SQLiteBindParam) => SQLiteRunResult;
  getFirstSync: <T>(source: string, params?: SQLiteBindParam[] | SQLiteBindParam) => T | null;
  getAllSync: <T>(source: string, params?: SQLiteBindParam[] | SQLiteBindParam) => T[];
  withTransactionSync: (task: () => void) => void;
  closeSync: () => void;
  readonly raw: Database.Database;
}

const normalizeParams = (
  params?: SQLiteBindParam[] | SQLiteBindParam,
  extraArgs: SQLiteBindParam[] = []
): unknown[] => {
  if (params === undefined) return [];
  const rawList = Array.isArray(params) ? params : [params, ...extraArgs];
  return rawList.map((val) => {
    if (typeof val === 'boolean') return val ? 1 : 0;
    return val;
  });
};

const allCreatedDatabases = new Set<ExpoSQLiteCompatibleDatabase>();

export const createMemoryDatabase = (): ExpoSQLiteCompatibleDatabase => {
  let nativeDb = new Database(':memory:');

  const ensureOpen = (): Database.Database => {
    if (!nativeDb.open) {
      nativeDb = new Database(':memory:');
    }
    return nativeDb;
  };

  const runSync = (
    source: string,
    params?: SQLiteBindParam[] | SQLiteBindParam,
    ...extraArgs: SQLiteBindParam[]
  ): SQLiteRunResult => {
    const stmt = ensureOpen().prepare(source);
    const info = stmt.run(...normalizeParams(params, extraArgs));
    return {
      lastInsertRowId: Number(info.lastInsertRowid),
      changes: info.changes,
    };
  };

  const getFirstSync = <T>(
    source: string,
    params?: SQLiteBindParam[] | SQLiteBindParam,
    ...extraArgs: SQLiteBindParam[]
  ): T | null => {
    const stmt = ensureOpen().prepare(source);
    const row = stmt.get(...normalizeParams(params, extraArgs)) as T | undefined;
    return row ?? null;
  };

  const getAllSync = <T>(
    source: string,
    params?: SQLiteBindParam[] | SQLiteBindParam,
    ...extraArgs: SQLiteBindParam[]
  ): T[] => {
    const stmt = ensureOpen().prepare(source);
    return stmt.all(...normalizeParams(params, extraArgs)) as T[];
  };

  const withTransactionSync = (task: () => void): void => {
    const tx = ensureOpen().transaction(task);
    tx();
  };

  const instance: ExpoSQLiteCompatibleDatabase = {
    execSync: (source: string) => {
      ensureOpen().exec(source);
    },
    runSync,
    getFirstSync,
    getAllSync,
    withTransactionSync,
    closeSync: () => {
      if (nativeDb.open) {
        nativeDb.close();
      }
    },
    get raw() {
      return ensureOpen();
    },
  };

  allCreatedDatabases.add(instance);
  return instance;
};

const databaseRegistry = new Map<string, ExpoSQLiteCompatibleDatabase>();

export const openMemoryDatabaseSync = (name: string): ExpoSQLiteCompatibleDatabase => {
  let instance = databaseRegistry.get(name);
  if (!instance) {
    instance = createMemoryDatabase();
    databaseRegistry.set(name, instance);
  }
  return instance;
};

export const resetAllMemoryDatabases = (): void => {
  for (const instance of allCreatedDatabases) {
    try {
      instance.closeSync();
    } catch {
      // Ignora erro ao fechar banco já encerrado
    }
  }
};
