export interface FormulaVarDef {
  key: string;
  symbol: string;
  label: string;
  unit: string;
  mustBePositive?: boolean;
  mustBeNonZero?: boolean;
  mustBeNonNegative?: boolean;
}

export interface PhysicsFormulaCalculation {
  targetSymbol: string;
  targetLabel: string;
  value: number;
  unit: string;
  steps: string[];
}

export interface PhysicsFormulaDef {
  id: string;
  category:
    | 'Kinematics & Mechanics'
    | 'Gravitation & Work-Energy'
    | 'Electricity & Magnetism'
    | 'Optics & Modern Physics';
  title: string;
  equationDisplay: string;
  variables: FormulaVarDef[];
  solve: (targetKey: string, inputs: Record<string, number>) => PhysicsFormulaCalculation;
}

function fmt(n: number): string {
  if (!Number.isFinite(n)) return 'NaN';
  if (Math.abs(n) !== 0 && (Math.abs(n) < 0.001 || Math.abs(n) >= 1e5)) {
    return n.toExponential(3);
  }
  return Number(n.toFixed(4)).toString();
}

export const PHYSICS_CALCULATOR_FORMULAS: PhysicsFormulaDef[] = [
  {
    id: 'phys_kin_v_uat',
    category: 'Kinematics & Mechanics',
    title: 'First Equation of Motion',
    equationDisplay: 'v = u + a · t',
    variables: [
      { key: 'v', symbol: 'v', label: 'Final Velocity', unit: 'm/s' },
      { key: 'u', symbol: 'u', label: 'Initial Velocity', unit: 'm/s' },
      { key: 'a', symbol: 'a', label: 'Acceleration', unit: 'm/s²' },
      { key: 't', symbol: 't', label: 'Time Interval', unit: 's', mustBeNonNegative: true },
    ],
    solve: (targetKey, x) => {
      if (targetKey === 'v') {
        const val = x.u + x.a * x.t;
        return {
          targetSymbol: 'v',
          targetLabel: 'Final Velocity',
          value: val,
          unit: 'm/s',
          steps: [`v = u + a · t`, `v = ${fmt(x.u)} + (${fmt(x.a)})(${fmt(x.t)}) = ${fmt(val)} m/s`],
        };
      }
      if (targetKey === 'u') {
        const val = x.v - x.a * x.t;
        return {
          targetSymbol: 'u',
          targetLabel: 'Initial Velocity',
          value: val,
          unit: 'm/s',
          steps: [`u = v − a · t`, `u = ${fmt(x.v)} − (${fmt(x.a)})(${fmt(x.t)}) = ${fmt(val)} m/s`],
        };
      }
      if (targetKey === 'a') {
        if (x.t === 0) throw new Error('Time (t) cannot be zero when solving for acceleration.');
        const val = (x.v - x.u) / x.t;
        return {
          targetSymbol: 'a',
          targetLabel: 'Acceleration',
          value: val,
          unit: 'm/s²',
          steps: [`a = (v − u) / t`, `a = (${fmt(x.v)} − ${fmt(x.u)}) / ${fmt(x.t)} = ${fmt(val)} m/s²`],
        };
      }
      if (x.a === 0) throw new Error('Acceleration (a) cannot be zero when solving for time.');
      const val = (x.v - x.u) / x.a;
      if (val < 0) throw new Error('Computed time is negative; check velocity and acceleration signs.');
      return {
        targetSymbol: 't',
        targetLabel: 'Time Interval',
        value: val,
        unit: 's',
        steps: [`t = (v − u) / a`, `t = (${fmt(x.v)} − ${fmt(x.u)}) / ${fmt(x.a)} = ${fmt(val)} s`],
      };
    },
  },
  {
    id: 'phys_newton_fma',
    category: 'Kinematics & Mechanics',
    title: "Newton's Second Law",
    equationDisplay: 'F = m · a',
    variables: [
      { key: 'F', symbol: 'F', label: 'Net Force', unit: 'N' },
      { key: 'm', symbol: 'm', label: 'Mass', unit: 'kg', mustBePositive: true },
      { key: 'a', symbol: 'a', label: 'Acceleration', unit: 'm/s²' },
    ],
    solve: (targetKey, x) => {
      if (targetKey === 'F') {
        const val = x.m * x.a;
        return {
          targetSymbol: 'F',
          targetLabel: 'Net Force',
          value: val,
          unit: 'N',
          steps: [`F = m · a`, `F = ${fmt(x.m)} × ${fmt(x.a)} = ${fmt(val)} N`],
        };
      }
      if (targetKey === 'm') {
        if (x.a === 0) throw new Error('Acceleration cannot be zero when solving for mass.');
        const val = x.F / x.a;
        if (val <= 0) throw new Error('Mass must be positive; check force and acceleration signs.');
        return {
          targetSymbol: 'm',
          targetLabel: 'Mass',
          value: val,
          unit: 'kg',
          steps: [`m = F / a`, `m = ${fmt(x.F)} / ${fmt(x.a)} = ${fmt(val)} kg`],
        };
      }
      if (x.m <= 0) throw new Error('Mass must be greater than zero.');
      const val = x.F / x.m;
      return {
        targetSymbol: 'a',
        targetLabel: 'Acceleration',
        value: val,
        unit: 'm/s²',
        steps: [`a = F / m`, `a = ${fmt(x.F)} / ${fmt(x.m)} = ${fmt(val)} m/s²`],
      };
    },
  },
  {
    id: 'phys_centripetal',
    category: 'Kinematics & Mechanics',
    title: 'Centripetal Force',
    equationDisplay: 'Fc = m · v² / r',
    variables: [
      { key: 'Fc', symbol: 'Fc', label: 'Centripetal Force', unit: 'N', mustBeNonNegative: true },
      { key: 'm', symbol: 'm', label: 'Mass', unit: 'kg', mustBePositive: true },
      { key: 'v', symbol: 'v', label: 'Speed', unit: 'm/s', mustBeNonNegative: true },
      { key: 'r', symbol: 'r', label: 'Radius', unit: 'm', mustBePositive: true },
    ],
    solve: (targetKey, x) => {
      if (targetKey === 'Fc') {
        if (x.r <= 0) throw new Error('Radius must be positive.');
        const val = (x.m * x.v * x.v) / x.r;
        return {
          targetSymbol: 'Fc',
          targetLabel: 'Centripetal Force',
          value: val,
          unit: 'N',
          steps: [`Fc = m · v² / r`, `Fc = (${fmt(x.m)} × ${fmt(x.v)}²) / ${fmt(x.r)} = ${fmt(val)} N`],
        };
      }
      if (targetKey === 'm') {
        if (x.v === 0) throw new Error('Speed cannot be zero when solving for mass.');
        const val = (x.Fc * x.r) / (x.v * x.v);
        return {
          targetSymbol: 'm',
          targetLabel: 'Mass',
          value: val,
          unit: 'kg',
          steps: [`m = Fc · r / v²`, `m = (${fmt(x.Fc)} × ${fmt(x.r)}) / ${fmt(x.v)}² = ${fmt(val)} kg`],
        };
      }
      if (targetKey === 'v') {
        if (x.m <= 0) throw new Error('Mass must be positive.');
        const inside = (x.Fc * x.r) / x.m;
        if (inside < 0) throw new Error('Fc · r / m must be non-negative.');
        const val = Math.sqrt(inside);
        return {
          targetSymbol: 'v',
          targetLabel: 'Speed',
          value: val,
          unit: 'm/s',
          steps: [`v = √(Fc · r / m)`, `v = √((${fmt(x.Fc)} × ${fmt(x.r)}) / ${fmt(x.m)}) = ${fmt(val)} m/s`],
        };
      }
      if (x.Fc <= 0) throw new Error('Centripetal force must be greater than zero when solving for radius.');
      const val = (x.m * x.v * x.v) / x.Fc;
      return {
        targetSymbol: 'r',
        targetLabel: 'Radius',
        value: val,
        unit: 'm',
        steps: [`r = m · v² / Fc`, `r = (${fmt(x.m)} × ${fmt(x.v)}²) / ${fmt(x.Fc)} = ${fmt(val)} m`],
      };
    },
  },
  {
    id: 'phys_ke',
    category: 'Gravitation & Work-Energy',
    title: 'Kinetic Energy',
    equationDisplay: 'K = ½ · m · v²',
    variables: [
      { key: 'K', symbol: 'K', label: 'Kinetic Energy', unit: 'J', mustBeNonNegative: true },
      { key: 'm', symbol: 'm', label: 'Mass', unit: 'kg', mustBePositive: true },
      { key: 'v', symbol: 'v', label: 'Speed', unit: 'm/s', mustBeNonNegative: true },
    ],
    solve: (targetKey, x) => {
      if (targetKey === 'K') {
        const val = 0.5 * x.m * x.v * x.v;
        return {
          targetSymbol: 'K',
          targetLabel: 'Kinetic Energy',
          value: val,
          unit: 'J',
          steps: [`K = 0.5 · m · v²`, `K = 0.5 × ${fmt(x.m)} × ${fmt(x.v)}² = ${fmt(val)} J`],
        };
      }
      if (targetKey === 'm') {
        if (x.v === 0) throw new Error('Speed cannot be zero when solving for mass.');
        const val = (2 * x.K) / (x.v * x.v);
        return {
          targetSymbol: 'm',
          targetLabel: 'Mass',
          value: val,
          unit: 'kg',
          steps: [`m = 2K / v²`, `m = (2 × ${fmt(x.K)}) / ${fmt(x.v)}² = ${fmt(val)} kg`],
        };
      }
      if (x.m <= 0) throw new Error('Mass must be positive.');
      const inside = (2 * x.K) / x.m;
      if (inside < 0) throw new Error('Kinetic energy cannot be negative.');
      const val = Math.sqrt(inside);
      return {
        targetSymbol: 'v',
        targetLabel: 'Speed',
        value: val,
        unit: 'm/s',
        steps: [`v = √(2K / m)`, `v = √((2 × ${fmt(x.K)}) / ${fmt(x.m)}) = ${fmt(val)} m/s`],
      };
    },
  },
  {
    id: 'phys_escape_vel',
    category: 'Gravitation & Work-Energy',
    title: 'Escape Velocity (g · R form)',
    equationDisplay: 've = √(2 · g · R)',
    variables: [
      { key: 've', symbol: 've', label: 'Escape Velocity', unit: 'm/s', mustBeNonNegative: true },
      { key: 'g', symbol: 'g', label: 'Surface Gravity', unit: 'm/s²', mustBePositive: true },
      { key: 'R', symbol: 'R', label: 'Planet Radius', unit: 'm', mustBePositive: true },
    ],
    solve: (targetKey, x) => {
      if (targetKey === 've') {
        const val = Math.sqrt(2 * x.g * x.R);
        return {
          targetSymbol: 've',
          targetLabel: 'Escape Velocity',
          value: val,
          unit: 'm/s',
          steps: [`ve = √(2 · g · R)`, `ve = √(2 × ${fmt(x.g)} × ${fmt(x.R)}) = ${fmt(val)} m/s`],
        };
      }
      if (targetKey === 'g') {
        if (x.R <= 0) throw new Error('Radius must be positive.');
        const val = (x.ve * x.ve) / (2 * x.R);
        return {
          targetSymbol: 'g',
          targetLabel: 'Surface Gravity',
          value: val,
          unit: 'm/s²',
          steps: [`g = ve² / (2R)`, `g = ${fmt(x.ve)}² / (2 × ${fmt(x.R)}) = ${fmt(val)} m/s²`],
        };
      }
      if (x.g <= 0) throw new Error('Gravity g must be positive.');
      const val = (x.ve * x.ve) / (2 * x.g);
      return {
        targetSymbol: 'R',
        targetLabel: 'Planet Radius',
        value: val,
        unit: 'm',
        steps: [`R = ve² / (2g)`, `R = ${fmt(x.ve)}² / (2 × ${fmt(x.g)}) = ${fmt(val)} m`],
      };
    },
  },
  {
    id: 'phys_ohm_law',
    category: 'Electricity & Magnetism',
    title: "Ohm's Law",
    equationDisplay: 'V = I · R',
    variables: [
      { key: 'V', symbol: 'V', label: 'Potential Difference', unit: 'V' },
      { key: 'I', symbol: 'I', label: 'Current', unit: 'A' },
      { key: 'R', symbol: 'R', label: 'Resistance', unit: 'Ω', mustBePositive: true },
    ],
    solve: (targetKey, x) => {
      if (targetKey === 'V') {
        const val = x.I * x.R;
        return {
          targetSymbol: 'V',
          targetLabel: 'Potential Difference',
          value: val,
          unit: 'V',
          steps: [`V = I · R`, `V = ${fmt(x.I)} × ${fmt(x.R)} = ${fmt(val)} V`],
        };
      }
      if (targetKey === 'I') {
        if (x.R <= 0) throw new Error('Resistance (R) must be greater than zero.');
        const val = x.V / x.R;
        return {
          targetSymbol: 'I',
          targetLabel: 'Current',
          value: val,
          unit: 'A',
          steps: [`I = V / R`, `I = ${fmt(x.V)} / ${fmt(x.R)} = ${fmt(val)} A`],
        };
      }
      if (x.I === 0) throw new Error('Current (I) cannot be zero when solving for resistance.');
      const val = x.V / x.I;
      if (val <= 0) throw new Error('Resistance must be positive; check V and I signs.');
      return {
        targetSymbol: 'R',
        targetLabel: 'Resistance',
        value: val,
        unit: 'Ω',
        steps: [`R = V / I`, `R = ${fmt(x.V)} / ${fmt(x.I)} = ${fmt(val)} Ω`],
      };
    },
  },
  {
    id: 'phys_capacitor_energy',
    category: 'Electricity & Magnetism',
    title: 'Energy Stored in a Capacitor',
    equationDisplay: 'U = ½ · C · V²',
    variables: [
      { key: 'U', symbol: 'U', label: 'Stored Energy', unit: 'J', mustBeNonNegative: true },
      { key: 'C', symbol: 'C', label: 'Capacitance', unit: 'F', mustBePositive: true },
      { key: 'V', symbol: 'V', label: 'Voltage', unit: 'V' },
    ],
    solve: (targetKey, x) => {
      if (targetKey === 'U') {
        const val = 0.5 * x.C * x.V * x.V;
        return {
          targetSymbol: 'U',
          targetLabel: 'Stored Energy',
          value: val,
          unit: 'J',
          steps: [`U = 0.5 · C · V²`, `U = 0.5 × ${fmt(x.C)} × ${fmt(x.V)}² = ${fmt(val)} J`],
        };
      }
      if (targetKey === 'C') {
        if (x.V === 0) throw new Error('Voltage cannot be zero when solving for capacitance.');
        const val = (2 * x.U) / (x.V * x.V);
        return {
          targetSymbol: 'C',
          targetLabel: 'Capacitance',
          value: val,
          unit: 'F',
          steps: [`C = 2U / V²`, `C = (2 × ${fmt(x.U)}) / ${fmt(x.V)}² = ${fmt(val)} F`],
        };
      }
      if (x.C <= 0) throw new Error('Capacitance must be positive.');
      const inside = (2 * x.U) / x.C;
      if (inside < 0) throw new Error('Energy cannot be negative.');
      const val = Math.sqrt(inside);
      return {
        targetSymbol: 'V',
        targetLabel: 'Voltage Magnitude',
        value: val,
        unit: 'V',
        steps: [`V = √(2U / C)`, `V = √((2 × ${fmt(x.U)}) / ${fmt(x.C)}) = ${fmt(val)} V`],
      };
    },
  },
  {
    id: 'phys_lens_formula',
    category: 'Optics & Modern Physics',
    title: 'Thin Lens Formula',
    equationDisplay: '1/f = 1/v − 1/u',
    variables: [
      { key: 'f', symbol: 'f', label: 'Focal Length (sign convention)', unit: 'cm', mustBeNonZero: true },
      { key: 'v', symbol: 'v', label: 'Image Distance', unit: 'cm', mustBeNonZero: true },
      { key: 'u', symbol: 'u', label: 'Object Distance', unit: 'cm', mustBeNonZero: true },
    ],
    solve: (targetKey, x) => {
      if (targetKey === 'f') {
        if (x.v === 0 || x.u === 0) throw new Error('v and u must be non-zero.');
        const invF = 1 / x.v - 1 / x.u;
        if (Math.abs(invF) < 1e-12) throw new Error('1/v − 1/u is zero (infinite focal length).');
        const val = 1 / invF;
        return {
          targetSymbol: 'f',
          targetLabel: 'Focal Length',
          value: val,
          unit: 'cm',
          steps: [
            `1/f = 1/v − 1/u`,
            `1/f = 1/(${fmt(x.v)}) − 1/(${fmt(x.u)}) = ${fmt(invF)} cm⁻¹`,
            `f = ${fmt(val)} cm`,
          ],
        };
      }
      if (targetKey === 'v') {
        if (x.f === 0 || x.u === 0) throw new Error('f and u must be non-zero.');
        const invV = 1 / x.f + 1 / x.u;
        if (Math.abs(invV) < 1e-12) throw new Error('Image forms at infinity (1/v = 0).');
        const val = 1 / invV;
        return {
          targetSymbol: 'v',
          targetLabel: 'Image Distance',
          value: val,
          unit: 'cm',
          steps: [
            `1/v = 1/f + 1/u`,
            `1/v = 1/(${fmt(x.f)}) + 1/(${fmt(x.u)}) = ${fmt(invV)} cm⁻¹`,
            `v = ${fmt(val)} cm`,
          ],
        };
      }
      if (x.f === 0 || x.v === 0) throw new Error('f and v must be non-zero.');
      const invU = 1 / x.v - 1 / x.f;
      if (Math.abs(invU) < 1e-12) throw new Error('Object is at infinity (1/u = 0).');
      const val = 1 / invU;
      return {
        targetSymbol: 'u',
        targetLabel: 'Object Distance',
        value: val,
        unit: 'cm',
        steps: [
          `1/u = 1/v − 1/f`,
          `1/u = 1/(${fmt(x.v)}) − 1/(${fmt(x.f)}) = ${fmt(invU)} cm⁻¹`,
          `u = ${fmt(val)} cm`,
        ],
      };
    },
  },
  {
    id: 'phys_photon_energy',
    category: 'Optics & Modern Physics',
    title: 'Photon Energy (eV · nm Rule)',
    equationDisplay: 'E = 1240 / λ (eV for λ in nm)',
    variables: [
      { key: 'E', symbol: 'E', label: 'Photon Energy', unit: 'eV', mustBePositive: true },
      { key: 'lambda', symbol: 'λ', label: 'Wavelength', unit: 'nm', mustBePositive: true },
    ],
    solve: (targetKey, x) => {
      if (targetKey === 'E') {
        if (x.lambda <= 0) throw new Error('Wavelength must be positive.');
        const val = 1240 / x.lambda;
        return {
          targetSymbol: 'E',
          targetLabel: 'Photon Energy',
          value: val,
          unit: 'eV',
          steps: [`E = hc / λ ≈ 1240 / λ(nm)`, `E = 1240 / ${fmt(x.lambda)} = ${fmt(val)} eV`],
        };
      }
      if (x.E <= 0) throw new Error('Photon energy must be positive.');
      const val = 1240 / x.E;
      return {
        targetSymbol: 'lambda',
        targetLabel: 'Wavelength',
        value: val,
        unit: 'nm',
        steps: [`λ(nm) ≈ 1240 / E(eV)`, `λ = 1240 / ${fmt(x.E)} = ${fmt(val)} nm`],
      };
    },
  },
];

export function solvePhysicsFormula(
  formulaId: string,
  targetKey: string,
  rawInputs: Record<string, string>
): PhysicsFormulaCalculation {
  const formula = PHYSICS_CALCULATOR_FORMULAS.find((f) => f.id === formulaId);
  if (!formula) throw new Error('Selected formula was not found.');
  const targetVar = formula.variables.find((v) => v.key === targetKey);
  if (!targetVar) throw new Error('Select a valid quantity to calculate.');

  const knownVars = formula.variables.filter((v) => v.key !== targetKey);
  const parsed: Record<string, number> = {};

  for (const v of knownVars) {
    const raw = (rawInputs[v.key] ?? '').trim();
    if (!raw) {
      throw new Error(`Enter a valid number for ${v.label} (${v.symbol}).`);
    }
    const num = Number(raw);
    if (!Number.isFinite(num)) {
      throw new Error(`"${raw}" is not a valid number for ${v.label}.`);
    }
    if (v.mustBePositive && num <= 0) {
      throw new Error(`${v.label} (${v.symbol}) must be greater than 0.`);
    }
    if (v.mustBeNonNegative && num < 0) {
      throw new Error(`${v.label} (${v.symbol}) cannot be negative.`);
    }
    if (v.mustBeNonZero && num === 0) {
      throw new Error(`${v.label} (${v.symbol}) cannot be zero.`);
    }
    parsed[v.key] = num;
  }

  const result = formula.solve(targetKey, parsed);
  if (!Number.isFinite(result.value)) {
    throw new Error(`The calculated ${targetVar.label} is not finite; check the inputs.`);
  }
  if (targetVar.mustBePositive && result.value <= 0) {
    throw new Error(`Calculated ${targetVar.label} (${targetVar.symbol}) must be greater than 0.`);
  }
  if (targetVar.mustBeNonNegative && result.value < 0) {
    throw new Error(`Calculated ${targetVar.label} (${targetVar.symbol}) cannot be negative.`);
  }
  if (targetVar.mustBeNonZero && result.value === 0) {
    throw new Error(`Calculated ${targetVar.label} (${targetVar.symbol}) cannot be zero.`);
  }
  return result;
}
