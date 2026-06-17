import type { BlindSpot } from '../store/appStore';

interface CognitiveProfile {
  blindSpots: BlindSpot[];
  cognitiveTags: string[];
  openingName: string | null;
  openingEco: string | null;
  openingDepth: number;
}

/**
 * Read the current cognitive profile from store data.
 */
export function collectProfile(
  blindSpots: BlindSpot[],
  cognitiveTags: string[],
  openingName: string | null,
  openingEco: string | null,
  openingDepth: number,
): CognitiveProfile {
  return { blindSpots, cognitiveTags, openingName, openingEco, openingDepth };
}

/**
 * Format blind spots into readable bullet points.
 */
function formatBlindSpots(blindSpots: BlindSpot[]): string {
  if (blindSpots.length === 0) return '  None detected yet.';

  return blindSpots
    .map(
      (s) =>
        `  - ${s.errorName} (${s.category}): occurred ${s.occurrenceCount}x in context "${s.contextPattern}"`,
    )
    .join('\n');
}

/**
 * Build a structured context block from the cognitive profile.
 * Follows the db.md memory prompt injection specification.
 */
export function buildMemoryContext(profile: CognitiveProfile): string {
  const lines: string[] = ['**User Profile Context:**'];

  // Persistent blind spots
  lines.push('');
  lines.push('- **Persistent Blind Spots:**');
  lines.push(formatBlindSpots(profile.blindSpots));

  // Opening focus
  lines.push('');
  if (profile.openingName) {
    lines.push(
      `- **Openings in Progress:** Actively practicing the ${profile.openingName}${
        profile.openingEco ? ` (ECO ${profile.openingEco})` : ''
      } (depth ${profile.openingDepth} ply matched).`,
    );
  } else {
    lines.push('- **Openings in Progress:** No opening detected in current position.');
  }

  // Profile tags
  if (profile.cognitiveTags.length > 0) {
    lines.push('');
    lines.push('- **Profile Tags:**');
    for (const tag of profile.cognitiveTags) {
      lines.push(`  - ${tag}`);
    }
  }

  return lines.join('\n');
}

/**
 * Get a concise one-line status summary for UI display.
 */
export function getStatusSummary(profile: CognitiveProfile): string {
  const parts: string[] = [];

  if (profile.openingName) {
    parts.push(
      `${profile.openingName}${profile.openingEco ? ` (${profile.openingEco})` : ''}`,
    );
  }

  if (profile.blindSpots.length > 0) {
    const totalErrors = profile.blindSpots.reduce((s, b) => s + b.occurrenceCount, 0);
    parts.push(`${profile.blindSpots.length} blind spot(s)`);
  }

  return parts.length > 0 ? parts.join(' · ') : 'No cognitive data yet';
}
