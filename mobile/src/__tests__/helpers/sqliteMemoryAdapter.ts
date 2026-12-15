import initSqlJs, { Database as SqlJsDatabase, SqlJsStatic } from 'sql.js';

export type SQLiteBindParam = string | number | null | boolean | Uint8Array;
export type SqlJsBindArray = Array<string | number | null | Uint8Array>;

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
  readonly raw: SqlJsDatabase;
}

let sqlJsStatic: SqlJsStatic | null = null;
let sqlJsInitPromise: Promise<SqlJsStatic> | null = null;

export const ensureSqlJsReady = async (): Promise<SqlJsStatic> => {
  if (sqlJsStatic) return sqlJsStatic;
  if (!sqlJsInitPromise) {
    sqlJsInitPromise = initSqlJs().then((instance) => {
      sqlJsStatic = instance;
      return instance;
    });
  }
  return sqlJsInitPromise;
};

const getSqlJsSync = (): SqlJsStatic => {
  if (!sqlJsStatic) {
    throw new Error(
      'sql.js ainda não foi inicializado. Verifique se ensureSqlJsReady() rodou no setup do Jest.'
    );
  }
  return sqlJsStatic;
};

const normalizeParams = (
  params?: SQLiteBindParam[] | SQLiteBindParam,
  extraArgs: SQLiteBindParam[] = []
): SqlJsBindArray => {
  if (params === undefined) return [];
  const rawList = Array.isArray(params) ? params : [params, ...extraArgs];
  return rawList.map((val) => {
    if (typeof val === 'boolean') return val ? 1 : 0;
    return val;
  });
};

const allCreatedDatabases = new Set<ExpoSQLiteCompatibleDatabase>();

export const createMemoryDatabase = (): ExpoSQLiteCompatibleDatabase => {
  let wasmDb: SqlJsDatabase | null = null;
  let txDepth = 0;

  const ensureOpen = (): SqlJsDatabase => {
    if (!wasmDb) {
      const SQL = getSqlJsSync();
      wasmDb = new SQL.Database();
    }
    return wasmDb;
  };

  const runSync = (
    source: string,
    params?: SQLiteBindParam[] | SQLiteBindParam,
    ...extraArgs: SQLiteBindParam[]
  ): SQLiteRunResult => {
    const db = ensureOpen();
    const bound = normalizeParams(params, extraArgs);
    if (bound.length > 0) {
      db.run(source, bound);
    } else {
      db.run(source);
    }
    const changes = db.getRowsModified();
    const idResult = db.exec('SELECT last_insert_rowid() AS id;');
    const lastInsertRowId =
      idResult.length > 0 && idResult[0].values.length > 0
        ? Number(idResult[0].values[0][0])
        : 0;
    return {
      lastInsertRowId,
      changes,
    };
  };

  const getFirstSync = <T>(
    source: string,
    params?: SQLiteBindParam[] | SQLiteBindParam,
    ...extraArgs: SQLiteBindParam[]
  ): T | null => {
    const db = ensureOpen();
    const bound = normalizeParams(params, extraArgs);
    const stmt = db.prepare(source);
    try {
      if (bound.length > 0) {
        stmt.bind(bound);
      }
      if (stmt.step()) {
        return stmt.getAsObject() as unknown as T;
      }
      return null;
    } finally {
      stmt.free();
    }
  };

  const getAllSync = <T>(
    source: string,
    params?: SQLiteBindParam[] | SQLiteBindParam,
    ...extraArgs: SQLiteBindParam[]
  ): T[] => {
    const db = ensureOpen();
    const bound = normalizeParams(params, extraArgs);
    const stmt = db.prepare(source);
    const rows: T[] = [];
    try {
      if (bound.length > 0) {
        stmt.bind(bound);
      }
      while (stmt.step()) {
        rows.push(stmt.getAsObject() as unknown as T);
      }
      return rows;
    } finally {
      stmt.free();
    }
  };

  const withTransactionSync = (task: () => void): void => {
    const db = ensureOpen();
    const isOuter = txDepth === 0;
    const savepointName = `sp_${txDepth}`;
    txDepth += 1;

    db.exec(isOuter ? 'BEGIN TRANSACTION;' : `SAVEPOINT ${savepointName};`);
    try {
      task();
      db.exec(isOuter ? 'COMMIT;' : `RELEASE SAVEPOINT ${savepointName};`);
    } catch (err) {
      try {
        db.exec(
          isOuter
            ? 'ROLLBACK;'
            : `ROLLBACK TO SAVEPOINT ${savepointName}; RELEASE SAVEPOINT ${savepointName};`
        );
      } catch {
        // ignora se a transação já foi revertida pelo SQLite
      }
      throw err;
    } finally {
      txDepth -= 1;
    }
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
      if (wasmDb) {
        wasmDb.close();
        wasmDb = null;
      }
      txDepth = 0;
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
      // ignora erro ao fechar banco já encerrado
    }
  }
};
