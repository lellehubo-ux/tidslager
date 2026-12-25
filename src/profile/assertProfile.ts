// Runtime validation of the profile JSON. A typo in profiles/*.json should fail loudly at start-up.
import type { Profile } from '../types';

const NAVIGATION = ['bottom-tabs', 'big-buttons'];
const LOOKS = ['plain', 'premium'];
const OPTIONAL_FEATURES = ['share', 'mapPins', 'chat'];

function isHttpUrl(value: string): boolean {
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

export function assertProfile(value: unknown): Profile {
  const p = value as Partial<Profile> | null;
  if (!p || typeof p !== 'object') throw new Error('Profile is not an object');
  if (typeof p.id !== 'string' || !p.id) throw new Error('Profile.id is missing');
  if (typeof p.appName !== 'string' || !p.appName.trim()) throw new Error(`Profile ${p.id}: appName is missing`);
  if (typeof p.description !== 'string' || !p.description.trim()) throw new Error(`Profile ${p.id}: description is missing`);
  if (typeof p.icon !== 'string' || !/^[a-z0-9-]+$/.test(p.icon)) throw new Error(`Profile ${p.id}: icon must be a file base name`);
  if (!p.modes || typeof p.modes !== 'object') throw new Error(`Profile ${p.id}: modes is missing`);
  if (!Array.isArray(p.homeButtons)) throw new Error(`Profile ${p.id}: homeButtons must be an array`);
  if (!p.features || typeof p.features !== 'object') throw new Error(`Profile ${p.id}: features is missing`);
  for (const name of OPTIONAL_FEATURES) {
    const value = (p.features as Record<string, unknown>)[name];
    if (value !== undefined && typeof value !== 'boolean') throw new Error(`Profile ${p.id}: features.${name} must be true or false`);
  }
  if (typeof p.textScale !== 'number' || p.textScale < 1) throw new Error(`Profile ${p.id}: textScale must be a number >= 1`);
  if (!p.navigation || !NAVIGATION.includes(p.navigation)) throw new Error(`Profile ${p.id}: unknown navigation "${p.navigation}"`);
  if (p.navigation === 'big-buttons' && p.homeButtons.length === 0) throw new Error(`Profile ${p.id}: big-buttons needs homeButtons`);
  if (p.maxOriginalBytes !== undefined && !(typeof p.maxOriginalBytes === 'number' && p.maxOriginalBytes > 0)) {
    throw new Error(`Profile ${p.id}: maxOriginalBytes must be a positive number`);
  }
  if (p.look !== undefined && !LOOKS.includes(p.look)) throw new Error(`Profile ${p.id}: unknown look "${p.look}"`);
  if (p.chatEndpoint !== undefined && !(typeof p.chatEndpoint === 'string' && (p.chatEndpoint === '' || isHttpUrl(p.chatEndpoint)))) {
    throw new Error(`Profile ${p.id}: chatEndpoint must be empty or an http(s) URL`);
  }
  return p as Profile;
}
