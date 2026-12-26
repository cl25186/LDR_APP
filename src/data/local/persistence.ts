import AsyncStorage from '@react-native-async-storage/async-storage';
import { PersistenceAdapter } from '../../domain/persistence';
import { PersistedAppData } from '../../domain/models';
import { buildSeedData } from './seed';

const STORAGE_KEY = 'tether:mvp:v1';

export class LocalPersistence implements PersistenceAdapter {
  async load(): Promise<PersistedAppData | null> {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as PersistedAppData;
    } catch {
      return null;
    }
  }

  async save(data: PersistedAppData): Promise<void> {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }

  async reset(): Promise<void> {
    await AsyncStorage.removeItem(STORAGE_KEY);
  }
}

/** Shared adapter instance used by the store. */
export const persistence = new LocalPersistence();

/** Loads persisted data or returns a freshly seeded demo dataset. */
export async function loadOrSeed(): Promise<PersistedAppData> {
  const existing = await persistence.load();
  if (existing) return existing;
  const seeded = buildSeedData();
  await persistence.save(seeded);
  return seeded;
}
