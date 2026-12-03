import test from 'node:test';
import assert from 'node:assert/strict';
import { PHYSICS_CALCULATOR_FORMULAS, solvePhysicsFormula } from './physicsSolver';

test('solves all 9 physics formulas for primary and inverse variables with correct units', () => {
  assert.equal(PHYSICS_CALCULATOR_FORMULAS.length >= 8, true);

  // 1. v = u + a * t
  const vRes = solvePhysicsFormula('phys_kin_v_uat', 'v', { u: '10', a: '2', t: '5' });
  assert.equal(vRes.value, 20);
  assert.equal(vRes.unit, 'm/s');
  assert.equal(vRes.steps.length, 2);

  const tRes = solvePhysicsFormula('phys_kin_v_uat', 't', { v: '20', u: '10', a: '2' });
  assert.equal(tRes.value, 5);
  assert.equal(tRes.unit, 's');

  // 2. F = m * a
  const fRes = solvePhysicsFormula('phys_newton_fma', 'F', { m: '5', a: '3' });
  assert.equal(fRes.value, 15);
  assert.equal(fRes.unit, 'N');

  const mRes = solvePhysicsFormula('phys_newton_fma', 'm', { F: '15', a: '3' });
  assert.equal(mRes.value, 5);
  assert.equal(mRes.unit, 'kg');

  // 3. Centripetal force Fc = m v^2 / r
  const fcRes = solvePhysicsFormula('phys_centripetal', 'Fc', { m: '2', v: '6', r: '3' });
  assert.equal(fcRes.value, 24);
  assert.equal(fcRes.unit, 'N');

  const velRes = solvePhysicsFormula('phys_centripetal', 'v', { Fc: '24', m: '2', r: '3' });
  assert.equal(velRes.value, 6);

  // 4. Kinetic energy K = 0.5 m v^2
  const kRes = solvePhysicsFormula('phys_ke', 'K', { m: '4', v: '5' });
  assert.equal(kRes.value, 50);
  assert.equal(kRes.unit, 'J');

  // 5. Escape velocity ve = sqrt(2 g R)
  const veRes = solvePhysicsFormula('phys_escape_vel', 've', { g: '9.8', R: '5' });
  assert.ok(Math.abs(veRes.value - Math.sqrt(98)) < 1e-9);

  // 6. Ohm's Law V = I R
  const ohmI = solvePhysicsFormula('phys_ohm_law', 'I', { V: '24', R: '6' });
  assert.equal(ohmI.value, 4);
  assert.equal(ohmI.unit, 'A');

  // 7. Capacitor Energy U = 0.5 C V^2
  const capU = solvePhysicsFormula('phys_capacitor_energy', 'U', { C: '2', V: '10' });
  assert.equal(capU.value, 100);
  assert.equal(capU.unit, 'J');

  // 8. Thin Lens Formula 1/f = 1/v - 1/u (u=-30, v=60 -> f=20)
  const lensF = solvePhysicsFormula('phys_lens_formula', 'f', { v: '60', u: '-30' });
  assert.ok(Math.abs(lensF.value - 20) < 1e-9);
  assert.equal(lensF.unit, 'cm');

  // 9. Photon energy E = 1240 / lambda
  const photonE = solvePhysicsFormula('phys_photon_energy', 'E', { lambda: '620' });
  assert.equal(photonE.value, 2);
  assert.equal(photonE.unit, 'eV');
});

test('physics formula solver rejects missing, non-numeric, negative, and division-by-zero inputs', () => {
  assert.throws(
    () => solvePhysicsFormula('phys_ke', 'not-a-variable', { K: '100', m: '2' }),
    /valid quantity/i
  );

  assert.throws(
    () => solvePhysicsFormula('phys_ke', 'm', { K: '0', v: '5' }),
    /calculated mass.*greater than 0/i
  );

  assert.throws(
    () => solvePhysicsFormula('phys_centripetal', 'm', { Fc: '0', v: '5', r: '2' }),
    /calculated mass.*greater than 0/i
  );

  assert.throws(
    () => solvePhysicsFormula('phys_ohm_law', 'I', { V: '12', R: '0' }),
    /greater than 0/i
  );

  assert.throws(
    () => solvePhysicsFormula('phys_centripetal', 'Fc', { m: '2', v: '4', r: '-3' }),
    /greater than 0/i
  );

  assert.throws(
    () => solvePhysicsFormula('phys_newton_fma', 'F', { m: '', a: '5' }),
    /valid number/i
  );

  assert.throws(
    () => solvePhysicsFormula('phys_newton_fma', 'F', { m: 'abc', a: '5' }),
    /not a valid number/i
  );

  assert.throws(
    () => solvePhysicsFormula('phys_kin_v_uat', 't', { v: '5', u: '10', a: '2' }),
    /negative/i
  );

  assert.throws(
    () => solvePhysicsFormula('phys_lens_formula', 'v', { f: '20', u: '-20' }),
    /infinity/i
  );
});
