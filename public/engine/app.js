/**
 * ICE Cutaway — Application State, Controls & Live Firing-Order Timeline
 */

const state = {
  layout: 'inline4',
  v8Crank: 'cross',
  valvetrain: 'dohc',
  rpm: 120,
  isPlaying: true,
  showLabels: true,
  crankAngle: 0, // 0 to 720 degrees
};

// Logarithmic mapping for smooth slow-motion to high-rev RPM slider
const RPM_MIN = 10;
const RPM_MAX = 8000;

function sliderToRpm(val) {
  const t = Math.max(0, Math.min(1, val / 1000));
  return Math.round(RPM_MIN * Math.pow(RPM_MAX / RPM_MIN, t));
}

function rpmToSlider(rpm) {
  const clamped = Math.max(RPM_MIN, Math.min(RPM_MAX, rpm));
  return Math.round(1000 * (Math.log(clamped / RPM_MIN) / Math.log(RPM_MAX / RPM_MIN)));
}

// DOM Elements
const canvas = document.getElementById('engineCanvas');
const renderer = new EngineRenderer(canvas);

const engineSubtitle = document.getElementById('engineSubtitle');
const crankAngleReadout = document.getElementById('crankAngleReadout');
const cyl1StrokeReadout = document.getElementById('cyl1StrokeReadout');
const firingOrderSeq = document.getElementById('firingOrderSeq');
const timelineRows = document.getElementById('timelineRows');
const v8CrankGroup = document.getElementById('v8CrankGroup');

const rpmSlider = document.getElementById('rpmSlider');
const rpmReadout = document.getElementById('rpmReadout');
const playPauseBtn = document.getElementById('playPauseBtn');
const playIcon = document.getElementById('playIcon');
const pauseIcon = document.getElementById('pauseIcon');
const playPauseLabel = document.getElementById('playPauseLabel');
const stepBackBtn = document.getElementById('stepBackBtn');
const stepFwdBtn = document.getElementById('stepFwdBtn');
const toggleLabelsBtn = document.getElementById('toggleLabelsBtn');

let playheadEls = [];

/**
 * Builds the 720° firing-order timeline strip for the active engine config.
 */
function buildTimeline() {
  const config = getEngineConfig(state.layout, state.v8Crank);
  timelineRows.innerHTML = '';
  playheadEls = [];

  firingOrderSeq.textContent = config.firingOrder.join(' – ');
  engineSubtitle.textContent = `${config.name} · ${state.valvetrain.toUpperCase()} · ${config.shortDesc}`;

  for (const cyl of config.cylinders) {
    const row = document.createElement('div');
    row.className = 'timeline-row';

    const tag = document.createElement('div');
    tag.className = 'cyl-tag';
    tag.textContent = `CYL ${cyl.id}`;

    const track = document.createElement('div');
    track.className = 'timeline-track';

    // Paint the 4 stroke segments across 0–720° accounting for wrap-around
    const strokes = [
      { name: 'intake', start: cyl.intakeTdc, len: 180 },
      { name: 'compression', start: (cyl.intakeTdc + 180) % 720, len: 180 },
      { name: 'power', start: (cyl.intakeTdc + 360) % 720, len: 180 },
      { name: 'exhaust', start: (cyl.intakeTdc + 540) % 720, len: 180 },
    ];

    for (const s of strokes) {
      if (s.start + s.len <= 720) {
        const seg = document.createElement('div');
        seg.className = `stroke-seg ${s.name}`;
        seg.style.left = `${(s.start / 720) * 100}%`;
        seg.style.width = `${(s.len / 720) * 100}%`;
        track.appendChild(seg);
      } else {
        const part1 = 720 - s.start;
        const part2 = s.len - part1;

        const seg1 = document.createElement('div');
        seg1.className = `stroke-seg ${s.name}`;
        seg1.style.left = `${(s.start / 720) * 100}%`;
        seg1.style.width = `${(part1 / 720) * 100}%`;
        track.appendChild(seg1);

        const seg2 = document.createElement('div');
        seg2.className = `stroke-seg ${s.name}`;
        seg2.style.left = '0%';
        seg2.style.width = `${(part2 / 720) * 100}%`;
        track.appendChild(seg2);
      }
    }

    const playhead = document.createElement('div');
    playhead.className = 'playhead';
    track.appendChild(playhead);
    playheadEls.push(playhead);

    row.appendChild(tag);
    row.appendChild(track);
    timelineRows.appendChild(row);
  }
}

function updateReadouts() {
  const angle = ((state.crankAngle % 720) + 720) % 720;
  crankAngleReadout.textContent = `${angle.toFixed(1).padStart(5, '0')}°`;

  const config = getEngineConfig(state.layout, state.v8Crank);
  const c1 = config.cylinders[0];
  const phase1 = ((angle - c1.intakeTdc) % 720 + 720) % 720;
  const sInfo = getStrokeInfo(phase1);
  cyl1StrokeReadout.textContent = sInfo.label;
  cyl1StrokeReadout.style.color = sInfo.color;

  const pct = `${(angle / 720) * 100}%`;
  for (const ph of playheadEls) {
    ph.style.left = pct;
  }
}

function setActiveButton(groupId, attr, value) {
  const group = document.getElementById(groupId);
  if (!group) return;
  for (const btn of group.querySelectorAll('button')) {
    btn.classList.toggle('active', btn.dataset[attr] === value);
  }
}

// Event Bindings
document.getElementById('layoutButtons').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-layout]');
  if (!btn) return;
  state.layout = btn.dataset.layout;
  setActiveButton('layoutButtons', 'layout', state.layout);
  v8CrankGroup.classList.toggle('hidden', state.layout !== 'v8');
  buildTimeline();
  updateReadouts();
});

document.getElementById('crankButtons').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-crank]');
  if (!btn) return;
  state.v8Crank = btn.dataset.crank;
  setActiveButton('crankButtons', 'crank', state.v8Crank);
  buildTimeline();
  updateReadouts();
});

document.getElementById('valvetrainButtons').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-valvetrain]');
  if (!btn) return;
  state.valvetrain = btn.dataset.valvetrain;
  setActiveButton('valvetrainButtons', 'valvetrain', state.valvetrain);
  const config = getEngineConfig(state.layout, state.v8Crank);
  engineSubtitle.textContent = `${config.name} · ${state.valvetrain.toUpperCase()} · ${config.shortDesc}`;
});

rpmSlider.addEventListener('input', () => {
  state.rpm = sliderToRpm(Number(rpmSlider.value));
  rpmReadout.textContent = state.rpm.toLocaleString();
});

function togglePlayPause() {
  state.isPlaying = !state.isPlaying;
  playIcon.classList.toggle('hidden', state.isPlaying);
  pauseIcon.classList.toggle('hidden', !state.isPlaying);
  playPauseLabel.textContent = state.isPlaying ? 'Pause' : 'Play';
}

playPauseBtn.addEventListener('click', togglePlayPause);

function stepCrank(deltaDeg) {
  if (state.isPlaying) {
    togglePlayPause();
  }
  state.crankAngle = ((state.crankAngle + deltaDeg) % 720 + 720) % 720;
  updateReadouts();
  renderer.render(state);
}

stepBackBtn.addEventListener('click', () => stepCrank(-15));
stepFwdBtn.addEventListener('click', () => stepCrank(15));

toggleLabelsBtn.addEventListener('click', () => {
  state.showLabels = !state.showLabels;
  toggleLabelsBtn.classList.toggle('active', state.showLabels);
  toggleLabelsBtn.setAttribute('aria-pressed', String(state.showLabels));
});

// Keyboard shortcuts
window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT') return;
  if (e.code === 'Space') {
    e.preventDefault();
    togglePlayPause();
  } else if (e.code === 'ArrowLeft') {
    e.preventDefault();
    stepCrank(-15);
  } else if (e.code === 'ArrowRight') {
    e.preventDefault();
    stepCrank(15);
  }
});

// Responsive Resize
window.addEventListener('resize', () => {
  renderer.resize();
  renderer.render(state);
});

// Init
rpmSlider.value = rpmToSlider(state.rpm);
rpmReadout.textContent = state.rpm.toLocaleString();
buildTimeline();
updateReadouts();

// Animation Loop
let lastTime = performance.now();
function animate(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (state.isPlaying) {
    // 1 RPM = 6 degrees per second; cap visual aliasing subtly above ~600 RPM
    // while keeping motion visibly faster as RPM climbs to 8,000.
    const degPerSec = state.rpm <= 600
      ? state.rpm * 6
      : 3600 + (state.rpm - 600) * 1.15;
    state.crankAngle = (state.crankAngle + degPerSec * dt) % 720;
    updateReadouts();
  }

  renderer.render(state);
  requestAnimationFrame(animate);
}

requestAnimationFrame(animate);
