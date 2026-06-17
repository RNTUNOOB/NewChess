import { invoke } from '@tauri-apps/api/core';
import { useAppStore, type BlindSpot } from '../store/appStore';

interface BackendBlindSpot {
  error_name: string;
  category: string;
  description: string | null;
  context_pattern: string;
  occurrence_count: number;
  last_seen_ply: number;
}

interface BackendMemoryRecord {
  record_id: number;
  user_id: number;
  error_id: number;
  context: string;
  count: number;
  first_seen: string;
  last_seen: string;
}

interface BackendErrorTaxonomy {
  error_id: number;
  name: string;
  category: string;
  description: string | null;
}

const DEFAULT_USER_ID = 1;

function toBlindSpot(b: BackendBlindSpot): BlindSpot {
  return {
    errorName: b.error_name,
    category: b.category,
    description: b.description,
    contextPattern: b.context_pattern,
    occurrenceCount: b.occurrence_count,
    lastSeenPly: b.last_seen_ply,
  };
}

/**
 * Run blind-spot detection:
 * 1. Query recent games for recurring error patterns (>= 3 same errors in last 30 days)
 * 2. Upsert each pattern into MemoryRecords
 * 3. Update store with detected blind spots
 */
export async function runBlindSpotDetection(userId: number = DEFAULT_USER_ID): Promise<BlindSpot[]> {
  if (!('__TAURI_INTERNALS__' in window)) {
    return [];
  }

  try {
    const spots: BackendBlindSpot[] = await invoke('detect_blind_spots', {
      userId,
    });

    const converted = spots.map(toBlindSpot);

    // Persist each blind spot as a memory record
    const taxonomy: BackendErrorTaxonomy[] = await invoke('get_error_taxonomy');

    for (const spot of spots) {
      const match = taxonomy.find(
        (t) => t.name === spot.error_name && t.category === spot.category
      );
      if (match) {
        await invoke('upsert_memory_record', {
          userId,
          errorId: match.error_id,
          context: spot.context_pattern,
        });
      }
    }

    useAppStore.getState().setBlindSpots(converted);
    return converted;
  } catch (err) {
    console.warn('[cognitiveAggregator] blind-spot detection failed:', err);
    return [];
  }
}

/**
 * Get persistent memory records from the database.
 */
export async function getMemoryRecords(userId: number = DEFAULT_USER_ID): Promise<BackendMemoryRecord[]> {
  if (!('__TAURI_INTERNALS__' in window)) return [];

  try {
    return await invoke('get_memory_records', { userId });
  } catch (err) {
    console.warn('[cognitiveAggregator] getMemoryRecords failed:', err);
    return [];
  }
}

/**
 * Build cognitive profile tags from blind spots and opening data.
 * Tags summarize recurring weaknesses and opening focus areas.
 */
export function buildProfileTags(
  blindSpots: BlindSpot[],
  openingName: string | null,
): string[] {
  const tags: string[] = [];

  for (const spot of blindSpots) {
    if (spot.occurrenceCount >= 5) {
      tags.push(`frequent ${spot.category.toLowerCase()}: ${spot.errorName}`);
    }
  }

  if (openingName) {
    tags.push(`practicing: ${openingName}`);
  }

  return tags;
}

/**
 * Run full cognitive aggregation cycle:
 * 1. Detect blind spots and persist to MemoryRecords
 * 2. Build profile tags
 * 3. Update store
 */
export async function runCognitiveAggregation(
  userId: number = DEFAULT_USER_ID,
): Promise<void> {
  const spots = await runBlindSpotDetection(userId);

  const { openingName } = useAppStore.getState();
  const tags = buildProfileTags(spots, openingName);

  useAppStore.getState().setCognitiveTags(tags);
}
