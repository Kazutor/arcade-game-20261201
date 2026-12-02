// Tunable constants for Lantern Keep. One file, one job: numbers only.
export const W = 1280;
export const H = 720;
export const LANTERN_X = 640;
export const LANTERN_Y = 648;
export const BEAM_LEN = 560;
export const BEAM_HALF = 0.13;      // radians, unfocused beam half-width
export const BEAM_HALF_FOCUS = 0.055;
export const BEAM_DPS = 65;          // damage per second, unfocused
export const BEAM_DPS_FOCUS = 170;   // damage per second, focused
export const LANTERN_R = 46;         // wisp reaching this radius costs oil
export const MAX_OIL = 3;
export const COMBO_WINDOW = 1.2;     // seconds to chain a kill

// Wisp types: hp, speed base, radius, score, colour.
export const TYPES = {
  ember: { hp: 30, speed: 46, r: 16, score: 10, body: '#ff7a2f', glow: '#ffb347' },
  shade: { hp: 24, speed: 72, r: 13, score: 15, body: '#a55cff', glow: '#d0a2ff' },
  brute: { hp: 95, speed: 28, r: 26, score: 30, body: '#ff2f4e', glow: '#ff7a8a' },
};
