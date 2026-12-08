import type { Theme, ThemeName } from '@/types';

/**
 * Visual themes for all 6 regions of Lumeria (plus starter compatibility themes).
 */
export const THEMES: Record<ThemeName, Theme> = {
  meadow: {
    sky: 0x7dc4e8,
    hillFar: 0x9fd39a,
    hillNear: 0x6fb56a,
    cloud: 0xf6fbff,
    accent: 0x3f8f4a,
  },
  cave: {
    sky: 0x191a2b,
    hillFar: 0x2b2d46,
    hillNear: 0x3a3d5c,
    cloud: 0x4b4e73,
    accent: 0x8f7bd8,
  },
  dusk: {
    sky: 0x3b2b57,
    hillFar: 0x5b3f74,
    hillNear: 0x7c4f7e,
    cloud: 0xf0b8a8,
    accent: 0xe38f5c,
  },
  lanternfall: {
    sky: 0x1a2238,
    hillFar: 0x273552,
    hillNear: 0x1e383d,
    cloud: 0x586985,
    accent: 0xffd166,
  },
  whispering_woods: {
    sky: 0x0d1b1e,
    hillFar: 0x162f30,
    hillNear: 0x1e4038,
    cloud: 0x385763,
    accent: 0x7ef2d0,
  },
  old_railway: {
    sky: 0x1d181b,
    hillFar: 0x332729,
    hillNear: 0x47352f,
    cloud: 0x6b564e,
    accent: 0xf2a65a,
  },
  mossbell: {
    sky: 0x192b27,
    hillFar: 0x28473c,
    hillNear: 0x3b634c,
    cloud: 0x7da896,
    accent: 0xa8f0c6,
  },
  rootdeep: {
    sky: 0x100e17,
    hillFar: 0x1d1829,
    hillNear: 0x2b2236,
    cloud: 0x453b54,
    accent: 0xd4a373,
  },
  heart_of_forest: {
    sky: 0x0f2121,
    hillFar: 0x1c3b36,
    hillNear: 0x265245,
    cloud: 0x628c7d,
    accent: 0xfff3b0,
  },
};

export function resolveTheme(name?: string): Theme {
  if (name && name in THEMES) return THEMES[name as ThemeName];
  return THEMES.lanternfall;
}
