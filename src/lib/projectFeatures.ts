import { DEFAULT_FEATURES, FEATURE_CLOSET, featurePrice } from "../data/featureCloset";

type FeatureStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;
const LEGACY_KEY = "fm_feature_set";
const REQUIRED = ["seo-basics", "mobile", "map"];
export const validProjectId = (id: string | null): id is string => !!id && /^[a-zA-Z0-9_-]{8,80}$/.test(id);
export const featureStorageKey = (id: string) => {
  if (!validProjectId(id)) throw new Error("Invalid project ID");
  return `fm_project_features_v1:${id}`;
};
export function createProjectId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return `project-${Array.from(bytes, n => n.toString(16).padStart(2, "0")).join("")}`;
}
export function browserFeatureStorage(): FeatureStorage | undefined {
  try { return window.localStorage; } catch { return undefined; }
}
function normalize(ids: unknown[]): string[] {
  const known = new Set(FEATURE_CLOSET.filter(f => featurePrice(f).orderable).map(f => f.id));
  return Array.from(new Set([...ids.filter((id): id is string => typeof id === "string" && known.has(id)), ...REQUIRED]));
}
export function saveProjectFeatures(storage: FeatureStorage | undefined, id: string, ids: string[]): boolean {
  try {
    if (!storage) return false;
    storage.setItem(featureStorageKey(id), JSON.stringify({ version: 1, features: normalize(ids) }));
    return true;
  } catch { return false; }
}
export function loadProjectFeatures(storage: FeatureStorage | undefined, id: string): string[] {
  try {
    if (!storage) return [...DEFAULT_FEATURES];
    const raw = storage.getItem(featureStorageKey(id));
    if (raw !== null) {
      const saved: unknown = JSON.parse(raw);
      if (saved && typeof saved === "object" && "version" in saved && saved.version === 1 && "features" in saved && Array.isArray(saved.features)) return normalize(saved.features);
      return [...DEFAULT_FEATURES];
    }
    // Import the old browser preference once, into the first project opened.
    // Never remove the legacy record until the scoped write succeeds.
    const legacy = storage.getItem(LEGACY_KEY);
    if (legacy !== null) {
      const ids: unknown = JSON.parse(legacy);
      if (Array.isArray(ids)) {
        const migrated = normalize(ids);
        if (saveProjectFeatures(storage, id, migrated)) {
          // The scoped record is now authoritative. Cleanup errors must not
          // replace it with defaults. A tombstone prevents another project
          // importing the same legacy array if deletion is denied.
          try { storage.setItem(LEGACY_KEY, JSON.stringify({ migratedTo: id })); } catch { /* best effort */ }
          try { storage.removeItem(LEGACY_KEY); } catch { /* keep the tombstone */ }
        }
        return migrated;
      }
    }
  } catch { /* Denied storage or malformed data must not prevent building. */ }
  return [...DEFAULT_FEATURES];
}
