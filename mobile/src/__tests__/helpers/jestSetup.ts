import { beforeAll } from '@jest/globals';
import { ensureSqlJsReady } from './sqliteMemoryAdapter';

beforeAll(async () => {
  await ensureSqlJsReady();
});
