import assert from 'node:assert/strict';
import test from 'node:test';
import { stepsPerMm, vref } from '../src/scripts/guide/calc.js';

test('steps/mm supports leadscrews and GT2 belts', () => {
  assert.equal(stepsPerMm({
    type: 'leadscrew',
    motorSteps: 200,
    microsteps: 16,
    pitch: 8,
    teeth: 20,
  }), 400);
  assert.equal(stepsPerMm({
    type: 'belt',
    motorSteps: 200,
    microsteps: 16,
    pitch: 8,
    teeth: 20,
  }), 80);
});

test('Vref formulas match supported drivers', () => {
  assert.ok(Math.abs(vref({ driver: 'a4988', current: 1.5, sense: 0.1 }) - 1.2) < 1e-12);
  assert.ok(Math.abs(vref({ driver: 'drv8825', current: 1.5, sense: 0.1 }) - 0.75) < 1e-12);
  assert.equal(vref({ driver: 'tmc2100', current: 1, sense: Number.NaN }), 1.41);
});

test('calculators reject nonpositive and unsupported values', () => {
  assert.ok(Number.isNaN(stepsPerMm({
    type: 'leadscrew',
    motorSteps: 200,
    microsteps: 16,
    pitch: 0,
    teeth: 20,
  })));
  assert.ok(Number.isNaN(stepsPerMm({
    type: 'unknown',
    motorSteps: 200,
    microsteps: 16,
    pitch: 8,
    teeth: 20,
  })));
  assert.ok(Number.isNaN(vref({ driver: 'a4988', current: 0, sense: 0.1 })));
  assert.ok(Number.isNaN(vref({ driver: 'a4988', current: 1.5, sense: 0 })));
  assert.ok(Number.isNaN(vref({ driver: 'unknown', current: 1.5, sense: 0.1 })));
});
