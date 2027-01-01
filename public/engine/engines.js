/**
 * Engine layout definitions with accurate crank throw offsets, bank angles,
 * and 4-stroke firing orders (720° cycle).
 *
 * Stroke phase convention (0–720°):
 *   0°   – 180° : Intake      (TDC -> BDC, intake valve open)
 *   180° – 360° : Compression (BDC -> TDC, both valves closed)
 *   360° – 540° : Power       (TDC -> BDC, spark fires near 360°)
 *   540° – 720° : Exhaust     (BDC -> TDC, exhaust valve open)
 *
 * Note: for any cylinder, its piston position is driven by its local crank
 * angle relative to its own bank TDC: theta = crankAngle - phaseOffset.
 * Thus phaseOffset is the crank angle at which that cylinder starts Intake TDC.
 */

const STROKE_COLORS = {
  intake: '#38bdf8',
  compression: '#f59e0b',
  power: '#f97316',
  exhaust: '#94a3b8',
};

const STROKE_LABELS = {
  intake: 'INTAKE',
  compression: 'COMPRESSION',
  power: 'POWER',
  exhaust: 'EXHAUST',
};

function getStrokeInfo(phaseDeg) {
  const p = ((phaseDeg % 720) + 720) % 720;
  if (p < 180) return { name: 'intake', label: STROKE_LABELS.intake, color: STROKE_COLORS.intake, progress: p / 180 };
  if (p < 360) return { name: 'compression', label: STROKE_LABELS.compression, color: STROKE_COLORS.compression, progress: (p - 180) / 180 };
  if (p < 540) return { name: 'power', label: STROKE_LABELS.power, color: STROKE_COLORS.power, progress: (p - 360) / 180 };
  return { name: 'exhaust', label: STROKE_LABELS.exhaust, color: STROKE_COLORS.exhaust, progress: (p - 540) / 180 };
}

/**
 * Compute engine configurations.
 * bankAngleDeg: angle of cylinder centerline relative to vertical up (0 = upright inline).
 * For V/Boxer engines, left bank is negative angle, right bank is positive.
 */
const ENGINE_CONFIGS = {
  inline4: {
    id: 'inline4',
    name: 'Inline-4',
    shortDesc: '180° Flat Crank',
    type: 'inline',
    vAngle: 0,
    firingOrder: [1, 3, 4, 2],
    // Standard 1-3-4-2 firing every 180°
    // Firing (Power TDC) at: C1=360, C3=540, C4=0, C2=180
    cylinders: [
      { id: 1, bank: 0, bankAngle: 0, throwAngle: 0,   intakeTdc: 0,   row: 0 },
      { id: 2, bank: 0, bankAngle: 0, throwAngle: 180, intakeTdc: 540, row: 1 },
      { id: 3, bank: 0, bankAngle: 0, throwAngle: 180, intakeTdc: 180, row: 2 },
      { id: 4, bank: 0, bankAngle: 0, throwAngle: 0,   intakeTdc: 360, row: 3 },
    ],
  },

  flat4: {
    id: 'flat4',
    name: 'Flat-4 (Boxer)',
    shortDesc: '180° Opposed Banks',
    type: 'boxer',
    vAngle: 180,
    firingOrder: [1, 3, 2, 4],
    // Left bank (-90°) and Right bank (+90°), opposing crank throws
    cylinders: [
      { id: 1, bank: 'L', bankAngle: -90, throwAngle: 0,   intakeTdc: 0,   row: 0 },
      { id: 2, bank: 'R', bankAngle:  90, throwAngle: 180, intakeTdc: 360, row: 0 },
      { id: 3, bank: 'L', bankAngle: -90, throwAngle: 180, intakeTdc: 180, row: 1 },
      { id: 4, bank: 'R', bankAngle:  90, throwAngle: 0,   intakeTdc: 540, row: 1 },
    ],
  },

  v6: {
    id: 'v6',
    name: 'V6',
    shortDesc: '60° Bank · Even-Fire',
    type: 'v',
    vAngle: 60,
    firingOrder: [1, 2, 3, 4, 5, 6],
    // Even fire every 120°
    cylinders: [
      { id: 1, bank: 'L', bankAngle: -30, throwAngle: 0,   intakeTdc: 0,   row: 0 },
      { id: 2, bank: 'R', bankAngle:  30, throwAngle: 60,  intakeTdc: 120, row: 0 },
      { id: 3, bank: 'L', bankAngle: -30, throwAngle: 240, intakeTdc: 240, row: 1 },
      { id: 4, bank: 'R', bankAngle:  30, throwAngle: 300, intakeTdc: 360, row: 1 },
      { id: 5, bank: 'L', bankAngle: -30, throwAngle: 120, intakeTdc: 480, row: 2 },
      { id: 6, bank: 'R', bankAngle:  30, throwAngle: 180, intakeTdc: 600, row: 2 },
    ],
  },

  v8_cross: {
    id: 'v8_cross',
    name: 'V8 Cross-Plane',
    shortDesc: '90° Bank · 90° Crank Pins',
    type: 'v',
    vAngle: 90,
    firingOrder: [1, 8, 4, 3, 6, 5, 7, 2],
    // Firing every 90°: C1=360, C8=450, C4=540, C3=630, C6=0, C5=90, C7=180, C2=270
    cylinders: [
      { id: 1, bank: 'L', bankAngle: -45, throwAngle: 0,   intakeTdc: 0,   row: 0 },
      { id: 2, bank: 'R', bankAngle:  45, throwAngle: 90,  intakeTdc: 630, row: 0 },
      { id: 3, bank: 'L', bankAngle: -45, throwAngle: 90,  intakeTdc: 270, row: 1 },
      { id: 4, bank: 'R', bankAngle:  45, throwAngle: 180, intakeTdc: 180, row: 1 },
      { id: 5, bank: 'L', bankAngle: -45, throwAngle: 270, intakeTdc: 450, row: 2 },
      { id: 6, bank: 'R', bankAngle:  45, throwAngle: 0,   intakeTdc: 360, row: 2 },
      { id: 7, bank: 'L', bankAngle: -45, throwAngle: 180, intakeTdc: 540, row: 3 },
      { id: 8, bank: 'R', bankAngle:  45, throwAngle: 270, intakeTdc: 90,  row: 3 },
    ],
  },

  v8_flat: {
    id: 'v8_flat',
    name: 'V8 Flat-Plane',
    shortDesc: '90° Bank · 180° Crank Pins',
    type: 'v',
    vAngle: 90,
    firingOrder: [1, 8, 3, 6, 4, 5, 2, 7],
    // Firing every 90° alternating banks with 180° flat crank (0, 180, 180, 0)
    cylinders: [
      { id: 1, bank: 'L', bankAngle: -45, throwAngle: 0,   intakeTdc: 0,   row: 0 },
      { id: 2, bank: 'R', bankAngle:  45, throwAngle: 0,   intakeTdc: 540, row: 0 },
      { id: 3, bank: 'L', bankAngle: -45, throwAngle: 180, intakeTdc: 180, row: 1 },
      { id: 4, bank: 'R', bankAngle:  45, throwAngle: 180, intakeTdc: 360, row: 1 },
      { id: 5, bank: 'L', bankAngle: -45, throwAngle: 180, intakeTdc: 450, row: 2 },
      { id: 6, bank: 'R', bankAngle:  45, throwAngle: 180, intakeTdc: 270, row: 2 },
      { id: 7, bank: 'L', bankAngle: -45, throwAngle: 0,   intakeTdc: 630, row: 3 },
      { id: 8, bank: 'R', bankAngle:  45, throwAngle: 0,   intakeTdc: 90,  row: 3 },
    ],
  },

  v10: {
    id: 'v10',
    name: 'V10',
    shortDesc: '72° Bank · Even-Fire',
    type: 'v',
    vAngle: 72,
    firingOrder: [1, 10, 9, 4, 3, 6, 5, 8, 7, 2],
    // Even fire every 72°
    cylinders: [
      { id: 1,  bank: 'L', bankAngle: -36, throwAngle: 0,   intakeTdc: 0,   row: 0 },
      { id: 2,  bank: 'R', bankAngle:  36, throwAngle: 72,  intakeTdc: 648, row: 0 },
      { id: 3,  bank: 'L', bankAngle: -36, throwAngle: 144, intakeTdc: 288, row: 1 },
      { id: 4,  bank: 'R', bankAngle:  36, throwAngle: 216, intakeTdc: 216, row: 1 },
      { id: 5,  bank: 'L', bankAngle: -36, throwAngle: 288, intakeTdc: 432, row: 2 },
      { id: 6,  bank: 'R', bankAngle:  36, throwAngle: 0,   intakeTdc: 360, row: 2 },
      { id: 7,  bank: 'L', bankAngle: -36, throwAngle: 72,  intakeTdc: 576, row: 3 },
      { id: 8,  bank: 'R', bankAngle:  36, throwAngle: 144, intakeTdc: 504, row: 3 },
      { id: 9,  bank: 'L', bankAngle: -36, throwAngle: 216, intakeTdc: 144, row: 4 },
      { id: 10, bank: 'R', bankAngle:  36, throwAngle: 288, intakeTdc: 72,  row: 4 },
    ],
  },
};

function getEngineConfig(layout, v8Crank) {
  if (layout === 'v8') {
    return v8Crank === 'flat' ? ENGINE_CONFIGS.v8_flat : ENGINE_CONFIGS.v8_cross;
  }
  return ENGINE_CONFIGS[layout] || ENGINE_CONFIGS.inline4;
}

/**
 * Smooth valve lift profile (0 to 1) based on 720° stroke phase.
 * Intake valve opens slightly before 0° and closes slightly after 180°.
 * Exhaust valve opens slightly before 540° and closes slightly after 720°.
 */
function getValveLift(phaseDeg) {
  const p = ((phaseDeg % 720) + 720) % 720;

  // Intake lobe: active ~ 0..195°
  let intake = 0;
  if (p >= 0 && p <= 195) {
    intake = Math.sin((p / 195) * Math.PI);
    intake = Math.pow(intake, 0.85);
  }

  // Exhaust lobe: active ~ 525..720°
  let exhaust = 0;
  if (p >= 525 && p <= 720) {
    exhaust = Math.sin(((p - 525) / 195) * Math.PI);
    exhaust = Math.pow(exhaust, 0.85);
  }

  return { intake, exhaust };
}

/**
 * Spark plug ignition intensity (0 to 1) around Power TDC (360°).
 */
function getSparkIntensity(phaseDeg) {
  const p = ((phaseDeg % 720) + 720) % 720;
  const dist = Math.abs(p - 360);
  if (dist < 18) {
    return 1 - dist / 18;
  }
  return 0;
}
