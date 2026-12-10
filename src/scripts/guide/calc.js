export function stepsPerMm({ type, motorSteps, microsteps, pitch, teeth }) {
  const distance = type === 'leadscrew' ? pitch : type === 'belt' ? 2 * teeth : Number.NaN;
  if (![motorSteps, microsteps, distance].every(Number.isFinite)
    || motorSteps <= 0 || microsteps <= 0 || distance <= 0) return Number.NaN;
  return (motorSteps * microsteps) / distance;
}

export function vref({ driver, current, sense }) {
  if (!Number.isFinite(current) || current <= 0) return Number.NaN;
  if (driver === 'tmc2100') return current * 1.41;
  if (!Number.isFinite(sense) || sense <= 0) return Number.NaN;
  if (driver === 'a4988') return current * 8 * sense;
  if (driver === 'drv8825') return current * 5 * sense;
  return Number.NaN;
}
