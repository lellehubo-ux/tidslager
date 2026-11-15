// Maps a Vite mode to a profile id. Any mode other than 'enkel'
// (development, production, test, typos) falls back to 'standard'.
export type ProfileId = 'standard' | 'enkel';

export function resolveProfileId(mode: string | undefined): ProfileId {
  return mode === 'enkel' ? 'enkel' : 'standard';
}
