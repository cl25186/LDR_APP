import { PersistedAppData } from './models';

// ---------------------------------------------------------------------------
// Persistence seam. The MVP ships a local AsyncStorage implementation; a real
// backend later only needs to provide another PersistenceAdapter (plus a sync
// layer) and the UI/store code stays unchanged.
// ---------------------------------------------------------------------------

export interface PersistenceAdapter {
  load(): Promise<PersistedAppData | null>;
  save(data: PersistedAppData): Promise<void>;
  reset(): Promise<void>;
}
