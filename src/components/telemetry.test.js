import { describe, expect, it } from 'vitest';
import {
  calcZoneDelta,
  telemetryBadge,
  ZONE_BASELINE_DEG,
} from './telemetry.js';

// Contract (slide 30): badge NOMINAL at fps >= 59.4, MARGINAL at fps >= 55,
// DESYNC below 55. calcZoneDelta(deg, zone) = deg - zone baseline, rounded
// to 0.1 degree; null for an unknown zone.
describe('telemetryBadge', () => {
  it('is NOMINAL from 59.4 fps up', () => {
    expect(telemetryBadge(59.4)).toBe('NOMINAL');
    expect(telemetryBadge(60)).toBe('NOMINAL');
    expect(telemetryBadge(144)).toBe('NOMINAL');
  });

  it('is MARGINAL from 55 up to just below 59.4', () => {
    expect(telemetryBadge(59.39)).toBe('MARGINAL');
    expect(telemetryBadge(57.1)).toBe('MARGINAL');
    expect(telemetryBadge(55)).toBe('MARGINAL');
  });

  it('is DESYNC below 55 and for missing values', () => {
    expect(telemetryBadge(54.99)).toBe('DESYNC');
    expect(telemetryBadge(0)).toBe('DESYNC');
    expect(telemetryBadge(Number.NaN)).toBe('DESYNC');
    expect(telemetryBadge(undefined)).toBe('DESYNC');
  });
});

describe('calcZoneDelta', () => {
  it('has a baseline for every server zone', () => {
    expect(Object.keys(ZONE_BASELINE_DEG).sort()).toEqual(['EU', 'NA', 'SEA']);
  });

  it('subtracts the zone baseline and rounds to 0.1 degree', () => {
    const expected = Math.round((14.2 - ZONE_BASELINE_DEG.SEA) * 10) / 10;
    expect(calcZoneDelta(14.2, 'SEA')).toBe(expected);
    expect(calcZoneDelta(ZONE_BASELINE_DEG.EU, 'EU')).toBe(0);
    // Not a .x5 midpoint: the contract fixes no tie-breaking rule.
    expect(calcZoneDelta(ZONE_BASELINE_DEG.NA - 1.26, 'NA')).toBe(-1.3);
    expect(calcZoneDelta(ZONE_BASELINE_DEG.NA + 0.44, 'NA')).toBe(0.4);
  });

  it('returns null for an unknown zone or a missing angle', () => {
    expect(calcZoneDelta(14.2, 'MOON')).toBeNull();
    expect(calcZoneDelta(Number.NaN, 'SEA')).toBeNull();
  });
});
