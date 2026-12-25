import { describe, expect, it } from 'vitest';
import standardJson from '../../profiles/standard.json';
import enkelJson from '../../profiles/enkel.json';
import type { BranchId, FeatureId, ModeId, OptionalFeatureId, Profile } from '../types';

// JSON imports widen string literals, so the checks below verify the Profile shape at runtime.
const standard = standardJson as Profile;
const enkel = enkelJson as Profile;

const MODE_IDS: ModeId[] = ['har', 'da-och-nu', 'arkivet', 'mitt-stockholm'];
const BRANCH_IDS: BranchId[] = [
  'bilder-harifran', 'kartan-under-fotterna', 'promenader', 'pa-vag-forbi',
  'tidslinje', 'tona', 'forsvunnet',
  'kartboken', 'bildarkivet', 'kartmakarna', 'kartdetektiven', 'utskrift',
  'mina-gator', 'slakten', 'minnen', 'sparat',
];
const FEATURE_IDS: FeatureId[] = ['geolocation', 'editOwnPlaces', 'print', 'import', 'darkTheme', 'externalLinksInNewTab'];
const OPTIONAL_FEATURE_IDS: OptionalFeatureId[] = ['share', 'mapPins', 'chat'];
// Paths of the icon files in public/, without loading them.
const PUBLIC_ICONS = Object.keys(import.meta.glob('../../public/*.{svg,png}'));
const AREA_IDS = ['gamla-stan', 'sodermalm', 'ostermalm', 'city'];

describe.each([
  ['standard', standard],
  ['enkel', enkel],
])('profile %s', (id, profile) => {
  it('has the id matching its file', () => {
    expect(profile.id).toBe(id);
  });

  it('has a non-empty appName', () => {
    expect(typeof profile.appName).toBe('string');
    expect(profile.appName.trim().length).toBeGreaterThan(0);
  });

  it('has all four icon files in public/ (180 is the apple-touch-icon)', () => {
    for (const suffix of ['.svg', '-180.png', '-192.png', '-512.png']) {
      expect(PUBLIC_ICONS).toContain(`../../public/${profile.icon}${suffix}`);
    }
  });

  it('uses only known modes and branches', () => {
    for (const [mode, branches] of Object.entries(profile.modes)) {
      expect(MODE_IDS).toContain(mode);
      for (const branch of branches ?? []) expect(BRANCH_IDS).toContain(branch);
    }
  });

  it('declares every feature flag as a boolean', () => {
    const required = Object.keys(profile.features).filter((k) => !(OPTIONAL_FEATURE_IDS as string[]).includes(k));
    expect(required.sort()).toEqual([...FEATURE_IDS].sort());
    for (const value of Object.values(profile.features)) expect(typeof value).toBe('boolean');
  });

  it('has home buttons that point to modes or branches the profile has', () => {
    const available = new Set<string>([
      ...Object.keys(profile.modes),
      ...Object.values(profile.modes).flat(),
    ]);
    for (const button of profile.homeButtons) expect(available.has(button)).toBe(true);
  });

  it('lists only area ids in defaultAreas, never streets or addresses', () => {
    for (const area of profile.defaultAreas) expect(AREA_IDS).toContain(area);
  });

  it('starts on Dagens tidsresa and shows all licences in v1', () => {
    expect(profile.startScreen).toBe('dagens');
    expect(profile.allowedLicences).toBe('all');
  });
});

describe('standard profile', () => {
  it('has all four modes with bottom tabs and normal text', () => {
    expect(Object.keys(standard.modes).sort()).toEqual([...MODE_IDS].sort());
    expect(standard.navigation).toBe('bottom-tabs');
    expect(standard.textScale).toBe(1);
    expect(standard.homeButtons).toEqual([]);
  });
});

describe('enkel profile (SPEC §2, §4)', () => {
  it('has three modes and no location mode', () => {
    expect(enkel.modes).toEqual({
      'da-och-nu': ['tidslinje'],
      arkivet: ['kartboken', 'kartmakarna'],
      'mitt-stockholm': ['mina-gator', 'slakten'],
    });
  });

  it('has no location features and no editing', () => {
    expect(enkel.features.geolocation).toBe(false);
    expect(enkel.features.editOwnPlaces).toBe(false);
    // Kartprickar in Mitt Stockholm need coordinates the gift recipient's file does not have.
    expect(enkel.features.mapPins).toBeUndefined();
    expect(standard.features.mapPins).toBe(true);
    // Fråga needs a network service and an access code: standard only (BESLUT 2026-12-25).
    expect(enkel.features.chat).toBeUndefined();
    expect((enkel as { chatEndpoint?: string }).chatEndpoint).toBeUndefined();
  });

  it('is always light (GRIND 1)', () => {
    expect(enkel.features.darkTheme).toBe(false);
  });

  it('has no Dela, while standard has it (UX review 24)', () => {
    expect(enkel.features.share).toBeUndefined();
    expect(standard.features.share).toBe(true);
  });

  it('opens external links in the same tab (GRIND 3)', () => {
    expect(enkel.features.externalLinksInNewTab).toBe(false);
  });

  it('hides originals over 20 MB, while standard has no limit (GRIND 4)', () => {
    expect(enkel.maxOriginalBytes).toBe(20 * 1024 * 1024);
    expect(standard.maxOriginalBytes).toBeUndefined();
  });

  it('is called Kartor (GRIND 1)', () => {
    expect(enkel.appName).toBe('Kartor');
  });

  it('uses big buttons, larger text and the four home buttons in order', () => {
    expect(enkel.navigation).toBe('big-buttons');
    expect(enkel.textScale).toBe(1.25);
    expect(enkel.homeButtons).toEqual(['kartboken', 'tidslinje', 'kartmakarna', 'mitt-stockholm']);
  });
});
