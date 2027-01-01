/**
 * High-DPI Canvas 2D renderer for internal combustion engine cutaways.
 * Renders:
 *  1) Detailed front end-view cutaway (showing true bank angle, valvetrain, spark, labels)
 *  2) All-cylinder bank phasing view (showing every cylinder & crank throw in real time)
 */

class EngineRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.dpr = window.devicePixelRatio || 1;
    this.width = 0;
    this.height = 0;
    this.resize();
  }

  resize() {
    const rect = this.canvas.parentElement.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(300, rect.width);
    this.height = Math.max(240, rect.height);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  render(state) {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const config = getEngineConfig(state.layout, state.v8Crank);

    ctx.clearRect(0, 0, w, h);

    // Subtle divider between end-view cutaway and all-cylinder view on wide screens
    const isWide = w >= 680;
    const cutawayW = isWide ? w * 0.48 : w;
    const bankX = isWide ? cutawayW + 10 : 0;
    const bankW = isWide ? w - bankX - 14 : 0;

    // 1. Draw Front End-View Cutaway
    this.drawFrontCutaway(ctx, config, state, cutawayW * 0.5, h * (config.type === 'boxer' ? 0.52 : 0.68), cutawayW, h);

    if (isWide) {
      // Hairline separator
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cutawayW, 20);
      ctx.lineTo(cutawayW, h - 20);
      ctx.stroke();
      ctx.restore();

      // View titles
      ctx.save();
      ctx.font = '600 10px "Inter", sans-serif';
      ctx.fillStyle = 'rgba(139, 150, 168, 0.7)';
      ctx.letterSpacing = '0.08em';
      ctx.fillText('CUTAWAY END VIEW', 18, 22);
      ctx.fillText(`ALL CYLINDERS (${config.cylinders.length}) · BANK PHASING`, bankX + 8, 22);
      ctx.restore();

      // 2. Draw All-Cylinder Bank Phasing View
      this.drawBankOverview(ctx, config, state, bankX, 38, bankW, h - 54);
    } else {
      ctx.save();
      ctx.font = '600 10px "Inter", sans-serif';
      ctx.fillStyle = 'rgba(139, 150, 168, 0.7)';
      ctx.fillText(`${config.name.toUpperCase()} CUTAWAY`, 14, 20);
      ctx.restore();
    }
  }

  /**
   * Draws a single cylinder bank assembly in local coordinates where:
   *  - (0, 0) is the crank center
   *  - Negative Y is "up" toward the cylinder head (TDC)
   */
  drawCylinderAssembly(ctx, opts) {
    const {
      bankAngleDeg,
      phaseDeg,
      crankPinDeg,
      valvetrain,
      bore,
      strokeR,
      rodLen,
      pistonH,
      showDetails = true,
      cylLabel = null,
    } = opts;

    const strokeInfo = getStrokeInfo(phaseDeg);
    const { intake, exhaust } = getValveLift(phaseDeg);
    const spark = getSparkIntensity(phaseDeg);

    // Local crank angle relative to cylinder TDC (0° = TDC)
    const thetaRad = (phaseDeg * Math.PI) / 180;
    const crankPinX = strokeR * Math.sin(thetaRad);
    const crankPinY = -strokeR * Math.cos(thetaRad);

    // Exact slider-crank piston pin Y (negative Y is up)
    const underSqrt = Math.max(0.01, rodLen * rodLen - crankPinX * crankPinX);
    const pistonPinY = crankPinY - Math.sqrt(underSqrt);

    const tdcY = -(strokeR + rodLen);
    const deckY = tdcY - pistonH * 0.52;
    const headTopY = deckY - bore * 0.52;
    const pistonTopY = pistonPinY - pistonH * 0.48;
    const chamberTopY = deckY - bore * 0.12;
    const chamberH = Math.max(4, pistonTopY - chamberTopY);

    ctx.save();
    ctx.rotate((bankAngleDeg * Math.PI) / 180);

    // --- Cylinder Liner / Block Cutaway ---
    const wallT = Math.max(4, bore * 0.12);
    const cylBottomY = -strokeR + rodLen * 0.12;
    const innerHalf = bore / 2;

    // Outer block shadow
    ctx.fillStyle = '#1b2230';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(-innerHalf - wallT, headTopY, bore + wallT * 2, cylBottomY - headTopY, [6, 6, 2, 2]);
    ctx.fill();
    ctx.stroke();

    // Inner cylinder bore dark cavity
    ctx.fillStyle = '#0a0d12';
    ctx.fillRect(-innerHalf, chamberTopY, bore, cylBottomY - chamberTopY);

    // --- Combustion Chamber Gas Fill (Color-coded by stroke) ---
    const gasGrad = ctx.createLinearGradient(0, chamberTopY, 0, pistonTopY);
    if (strokeInfo.name === 'intake') {
      gasGrad.addColorStop(0, 'rgba(56, 189, 248, 0.55)');
      gasGrad.addColorStop(1, 'rgba(56, 189, 248, 0.15)');
    } else if (strokeInfo.name === 'compression') {
      const intensity = 0.25 + strokeInfo.progress * 0.5;
      gasGrad.addColorStop(0, `rgba(245, 158, 11, ${intensity})`);
      gasGrad.addColorStop(1, `rgba(245, 158, 11, ${intensity * 0.35})`);
    } else if (strokeInfo.name === 'power') {
      const fade = 1 - strokeInfo.progress * 0.65;
      gasGrad.addColorStop(0, `rgba(255, 190, 92, ${0.85 * fade})`);
      gasGrad.addColorStop(0.35, `rgba(249, 115, 22, ${0.75 * fade})`);
      gasGrad.addColorStop(1, `rgba(220, 38, 38, ${0.35 * fade})`);
    } else {
      gasGrad.addColorStop(0, 'rgba(148, 163, 184, 0.38)');
      gasGrad.addColorStop(1, 'rgba(100, 116, 139, 0.14)');
    }
    ctx.fillStyle = gasGrad;
    ctx.fillRect(-innerHalf + 1, chamberTopY, bore - 2, chamberH);

    // --- Valves (SOHC = 1 intake + 1 exhaust, DOHC = 2 intake + 2 exhaust visually paired) ---
    const valveTravel = bore * 0.14;
    const isDOHC = valvetrain === 'dohc';
    const intakeLiftY = intake * valveTravel;
    const exhaustLiftY = exhaust * valveTravel;

    const drawValve = (vx, liftY, color, stemW) => {
      const seatY = chamberTopY + 1;
      const headY = seatY + liftY;
      const headW = isDOHC ? bore * 0.18 : bore * 0.25;

      // Stem
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = stemW;
      ctx.beginPath();
      ctx.moveTo(vx, headTopY + 4 + liftY);
      ctx.lineTo(vx, headY);
      ctx.stroke();

      // Valve head
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(vx - headW / 2, headY);
      ctx.lineTo(vx + headW / 2, headY);
      ctx.stroke();
    };

    if (showDetails) {
      if (isDOHC) {
        drawValve(-bore * 0.32, intakeLiftY, intake > 0.05 ? '#38bdf8' : '#64748b', 1.8);
        drawValve(-bore * 0.16, intakeLiftY, intake > 0.05 ? '#38bdf8' : '#64748b', 1.8);
        drawValve(bore * 0.16, exhaustLiftY, exhaust > 0.05 ? '#cbd5e1' : '#64748b', 1.8);
        drawValve(bore * 0.32, exhaustLiftY, exhaust > 0.05 ? '#cbd5e1' : '#64748b', 1.8);
      } else {
        drawValve(-bore * 0.25, intakeLiftY, intake > 0.05 ? '#38bdf8' : '#64748b', 2.2);
        drawValve(bore * 0.25, exhaustLiftY, exhaust > 0.05 ? '#cbd5e1' : '#64748b', 2.2);
      }

      // Camshaft lobes rotating at half crank speed
      const camAngleRad = (phaseDeg * 0.5 * Math.PI) / 180;
      const drawCam = (cx, cy, r, angle) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(angle);
        ctx.fillStyle = '#334155';
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.35, r * 0.65, r * 1.15, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };

      const camR = Math.max(4, bore * 0.1);
      if (isDOHC) {
        drawCam(-bore * 0.24, headTopY + 5, camR, camAngleRad);
        drawCam(bore * 0.24, headTopY + 5, camR, camAngleRad + 1.2);
      } else {
        drawCam(0, headTopY + 4, camR * 1.15, camAngleRad);
      }
    }

    // --- Spark Plug ---
    const plugTipY = chamberTopY + 4;
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = Math.max(2, bore * 0.06);
    ctx.beginPath();
    ctx.moveTo(0, headTopY - 6);
    ctx.lineTo(0, plugTipY - 2);
    ctx.stroke();

    // Ceramic insulator band
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-bore * 0.055, headTopY - 2, bore * 0.11, bore * 0.14);

    // Spark ignition flash!
    if (spark > 0.02) {
      ctx.save();
      const glowR = bore * (0.28 + spark * 0.25);
      const sg = ctx.createRadialGradient(0, plugTipY + 2, 1, 0, plugTipY + 2, glowR);
      sg.addColorStop(0, `rgba(255, 255, 255, ${spark})`);
      sg.addColorStop(0.35, `rgba(253, 224, 71, ${spark * 0.85})`);
      sg.addColorStop(0.7, `rgba(249, 115, 22, ${spark * 0.45})`);
      sg.addColorStop(1, 'rgba(249, 115, 22, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(0, plugTipY + 2, glowR, 0, Math.PI * 2);
      ctx.fill();

      // Tiny lightning arc
      ctx.strokeStyle = `rgba(255, 255, 255, ${spark})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, plugTipY - 1);
      ctx.lineTo(-2, plugTipY + 3);
      ctx.lineTo(2, plugTipY + 5);
      ctx.lineTo(0, plugTipY + 9);
      ctx.stroke();
      ctx.restore();
    }

    // --- Piston ---
    const pistonGrad = ctx.createLinearGradient(-innerHalf, 0, innerHalf, 0);
    pistonGrad.addColorStop(0, '#64748b');
    pistonGrad.addColorStop(0.3, '#cbd5e1');
    pistonGrad.addColorStop(0.7, '#94a3b8');
    pistonGrad.addColorStop(1, '#475569');
    ctx.fillStyle = pistonGrad;
    ctx.beginPath();
    ctx.roundRect(-innerHalf + 2, pistonTopY, bore - 4, pistonH, [3, 3, 2, 2]);
    ctx.fill();

    // Piston compression rings
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.4;
    for (let r = 1; r <= 2; r++) {
      const ry = pistonTopY + r * (pistonH * 0.16);
      ctx.beginPath();
      ctx.moveTo(-innerHalf + 2, ry);
      ctx.lineTo(innerHalf - 2, ry);
      ctx.stroke();
    }

    // --- Connecting Rod ---
    ctx.save();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = Math.max(4, bore * 0.15);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, pistonPinY);
    ctx.lineTo(crankPinX, crankPinY);
    ctx.stroke();

    // Inner rod channel
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = Math.max(1.5, bore * 0.055);
    ctx.beginPath();
    ctx.moveTo(0, pistonPinY);
    ctx.lineTo(crankPinX, crankPinY);
    ctx.stroke();
    ctx.restore();

    // Wrist pin
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, pistonPinY, Math.max(2.5, bore * 0.075), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Crank pin journal
    ctx.fillStyle = '#f97316';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(crankPinX, crankPinY, Math.max(3, bore * 0.09), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Optional cylinder number tag inside block
    if (cylLabel) {
      ctx.save();
      ctx.translate(0, headTopY - 14);
      ctx.rotate((-bankAngleDeg * Math.PI) / 180);
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.fillStyle = strokeInfo.color;
      ctx.textAlign = 'center';
      ctx.fillText(cylLabel, 0, 0);
      ctx.restore();
    }

    ctx.restore();

    // Return world-space anchor points for optional callout labels
    const rad = (bankAngleDeg * Math.PI) / 180;
    const toWorld = (lx, ly) => ({
      x: lx * Math.cos(rad) - ly * Math.sin(rad),
      y: lx * Math.sin(rad) + ly * Math.cos(rad),
    });

    return {
      piston: toWorld(innerHalf, pistonPinY - pistonH * 0.12),
      conrod: toWorld(crankPinX * 0.5, (pistonPinY + crankPinY) * 0.5),
      crankThrow: toWorld(crankPinX, crankPinY),
      intakeValve: toWorld(-bore * 0.25, chamberTopY + intakeLiftY),
      exhaustValve: toWorld(bore * 0.25, chamberTopY + exhaustLiftY),
      sparkPlug: toWorld(0, headTopY - 2),
      camshaft: toWorld(valvetrain === 'dohc' ? bore * 0.24 : 0, headTopY + 5),
    };
  }

  drawFrontCutaway(ctx, config, state, cx, cy, areaW, areaH) {
    const isBoxer = config.type === 'boxer';
    const isInline = config.type === 'inline';

    // Adaptive sizing to fit container cleanly on desktop & mobile
    const scale = Math.min(areaW / (isBoxer ? 380 : 280), areaH / (isBoxer ? 260 : 300));
    const bore = 54 * scale;
    const strokeR = 26 * scale;
    const rodLen = 68 * scale;
    const pistonH = 30 * scale;

    ctx.save();
    ctx.translate(cx, cy);

    // Crankcase circular housing
    const caseR = strokeR + 22 * scale;
    ctx.fillStyle = '#141922';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, caseR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Crankshaft counterweight disc rotating with cylinder 1
    const c1 = config.cylinders[0];
    const crankAngleRad = (state.crankAngle * Math.PI) / 180;
    ctx.save();
    ctx.rotate(crankAngleRad);
    ctx.fillStyle = '#242c3b';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, strokeR + 7 * scale, Math.PI * 0.15, Math.PI * 0.85);
    ctx.lineTo(0, -strokeR * 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    let anchors = null;

    if (isInline) {
      const phase = ((state.crankAngle - c1.intakeTdc) % 720 + 720) % 720;
      anchors = this.drawCylinderAssembly(ctx, {
        bankAngleDeg: 0,
        phaseDeg: phase,
        crankPinDeg: state.crankAngle,
        valvetrain: state.valvetrain,
        bore,
        strokeR,
        rodLen,
        pistonH,
        showDetails: true,
        cylLabel: 'C1',
      });
    } else {
      // Draw front pair: Cylinder 1 (Left bank) and Cylinder 2 (Right bank)
      const c2 = config.cylinders[1];
      const p1 = ((state.crankAngle - c1.intakeTdc) % 720 + 720) % 720;
      const p2 = ((state.crankAngle - c2.intakeTdc) % 720 + 720) % 720;

      anchors = this.drawCylinderAssembly(ctx, {
        bankAngleDeg: c1.bankAngle,
        phaseDeg: p1,
        crankPinDeg: state.crankAngle + c1.throwAngle,
        valvetrain: state.valvetrain,
        bore,
        strokeR,
        rodLen,
        pistonH,
        showDetails: true,
        cylLabel: 'C1',
      });

      this.drawCylinderAssembly(ctx, {
        bankAngleDeg: c2.bankAngle,
        phaseDeg: p2,
        crankPinDeg: state.crankAngle + c2.throwAngle,
        valvetrain: state.valvetrain,
        bore,
        strokeR,
        rodLen,
        pistonH,
        showDetails: true,
        cylLabel: 'C2',
      });
    }

    // Center crankshaft main bearing hub
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, 7 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Optional Part Callout Labels
    if (state.showLabels && anchors) {
      this.drawCallouts(ctx, anchors, areaW, areaH, scale, state.valvetrain, config.type);
    }

    ctx.restore();
  }

  drawCallouts(ctx, anchors, areaW, areaH, scale, valvetrain, engineType) {
    const labels = [
      { pt: anchors.sparkPlug, text: 'Spark Plug', dx: engineType === 'inline' ? 68 * scale : -18 * scale, dy: -22 * scale, align: engineType === 'inline' ? 'left' : 'right' },
      { pt: anchors.camshaft, text: valvetrain === 'dohc' ? 'DOHC Cams' : 'SOHC Cam', dx: 64 * scale, dy: -4 * scale, align: 'left' },
      { pt: anchors.intakeValve, text: 'Intake Valve', dx: -64 * scale, dy: 4 * scale, align: 'right' },
      { pt: anchors.exhaustValve, text: 'Exhaust Valve', dx: 64 * scale, dy: 18 * scale, align: 'left' },
      { pt: anchors.piston, text: 'Piston', dx: 58 * scale, dy: 0, align: 'left' },
      { pt: anchors.conrod, text: 'Conrod', dx: -56 * scale, dy: 12 * scale, align: 'right' },
      { pt: anchors.crankThrow, text: 'Crank Throw', dx: 48 * scale, dy: 24 * scale, align: 'left' },
    ];

    ctx.save();
    ctx.font = '500 10px "Inter", sans-serif';
    for (const item of labels) {
      const lx = item.pt.x + item.dx;
      const ly = item.pt.y + item.dy;

      // Leader line
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(item.pt.x, item.pt.y);
      ctx.lineTo(lx, ly);
      ctx.stroke();

      // Dot
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(item.pt.x, item.pt.y, 2, 0, Math.PI * 2);
      ctx.fill();

      // Text
      ctx.fillStyle = '#cbd5e1';
      ctx.textAlign = item.align;
      ctx.textBaseline = 'middle';
      const pad = item.align === 'left' ? 5 : -5;
      ctx.fillText(item.text, lx + pad, ly);
    }
    ctx.restore();
  }

  /**
   * Side-by-side overview showing all cylinders in the engine firing in phase.
   */
  drawBankOverview(ctx, config, state, x, y, w, h) {
    const cyls = config.cylinders;
    const count = cyls.length;
    const cols = count <= 4 ? count : Math.ceil(count / 2);
    const rows = count <= 4 ? 1 : 2;

    const cellW = w / cols;
    const cellH = h / rows;

    const bore = Math.min(cellW * 0.56, 46);
    const strokeR = Math.min(cellH * 0.14, 18);
    const rodLen = Math.min(cellH * 0.24, 34);
    const pistonH = Math.min(bore * 0.52, 22);

    ctx.save();
    for (let i = 0; i < count; i++) {
      const c = cyls[i];
      const col = rows === 1 ? i : Math.floor(i / 2);
      const row = rows === 1 ? 0 : i % 2;

      const cx = x + col * cellW + cellW * 0.5;
      const cy = y + row * cellH + cellH * 0.78;
      const phase = ((state.crankAngle - c.intakeTdc) % 720 + 720) % 720;
      const sInfo = getStrokeInfo(phase);

      ctx.save();
      ctx.translate(cx, cy);

      this.drawCylinderAssembly(ctx, {
        bankAngleDeg: 0,
        phaseDeg: phase,
        crankPinDeg: state.crankAngle + c.throwAngle,
        valvetrain: state.valvetrain,
        bore,
        strokeR,
        rodLen,
        pistonH,
        showDetails: true,
        cylLabel: `C${c.id}`,
      });

      // Stroke label beneath crank
      ctx.font = '600 8.5px "JetBrains Mono", monospace';
      ctx.fillStyle = sInfo.color;
      ctx.textAlign = 'center';
      ctx.fillText(sInfo.label, 0, strokeR + 18);

      ctx.restore();
    }
    ctx.restore();
  }
}
