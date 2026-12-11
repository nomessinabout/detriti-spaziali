const elements = {
  dataset: document.querySelector("#dataset"),
  play: document.querySelector("#play"),
  stop: document.querySelector("#stop"),
  playbackSpeed: document.querySelector("#playback-speed"),
  speedValue: document.querySelector("#speed-value"),
  patternThreshold: document.querySelector("#pattern-threshold"),
  thresholdValue: document.querySelector("#threshold-value"),
  frameSlider: document.querySelector("#frame-slider"),
  frameLabel: document.querySelector("#frame-label"),
  patternOverlay: document.querySelector("#pattern-overlay"),
  patternMix: document.querySelector("#pattern-mix"),
  visualizer: document.querySelector(".visualizer"),
  controls: document.querySelector(".controls"),
  detectorLayout: document.querySelector(".detector-layout"),
  detectorWrap: document.querySelector(".detector-wrap"),
  frameControl: document.querySelector(".frame-slider"),
  status: document.querySelector("#status"),
  audioStatus: document.querySelector("#audio-status"),
  error: document.querySelector("#error"),
  detector: document.querySelector("#detector"),
  lightcurve: document.querySelector("#lightcurve"),
  pixelTitle: document.querySelector("#pixel-title"),
  pixelValue: document.querySelector("#pixel-value"),
  lightcurveEnd: document.querySelector("#lightcurve-end"),
  pixelThreshold: document.querySelector("#pixel-threshold"),
  pixelState: document.querySelector("#pixel-state"),
  clearArmed: document.querySelector("#clear-armed"),
};

const colorStops = [
  [68, 1, 84],
  [72, 40, 120],
  [62, 73, 137],
  [49, 104, 142],
  [38, 130, 142],
  [31, 158, 137],
  [108, 206, 90],
  [182, 222, 43],
  [253, 231, 37],
];
const littleEndian = new Uint8Array(new Uint16Array([1]).buffer)[0] === 1;
let patternThreshold = 0.28;
const pixelScaleMidi = [60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79, 81, 83, 84, 86];
const instrumentRows = [
  {
    label: "Keys / synth",
    blockRow: 0,
    tracks: [
      ["keys_chord_left", "Chord L"],
      ["keys_melody_left", "Melody L"],
      ["keys_melody_right", "Melody R"],
      ["keys_chord_right", "Chord R"],
    ],
  },
  {
    label: "Drums",
    blockRow: 1,
    tracks: [
      ["drum_kick_left", "Kick L"],
      ["drum_snare", "Snare"],
      ["drum_tom", "Tom"],
      ["drum_kick_right", "Kick R"],
    ],
  },
  {
    label: "Bass",
    blockRow: 2,
    tracks: [
      ["bass_left", "Bass L"],
      ["bass_run_left", "Run L"],
      ["bass_run_right", "Run R"],
      ["bass_right", "Bass R"],
    ],
  },
  {
    label: "Percussion",
    blockRow: 3,
    tracks: [
      ["perc_shaker_left", "Shaker L"],
      ["perc_tom", "Tom"],
      ["perc_clave", "Rimshot"],
      ["perc_shaker_right", "Shaker R"],
    ],
  },
];
const patternTemplate = `setcps(0.5)

// Keys / synth
$: note("{{keys_chord_left.pattern}}").s("triangle").gain({{keys_chord_left.volume}}).room({{keys_chord_left.reverb}}).delay({{keys_chord_left.delay}}).pan({{keys_chord_left.pan}})
$: note("{{keys_melody_left.pattern}}").s("sine").gain({{keys_melody_left.volume}}).room({{keys_melody_left.reverb}}).delay({{keys_melody_left.delay}}).pan({{keys_melody_left.pan}})
$: note("{{keys_melody_right.pattern}}").s("sine").gain({{keys_melody_right.volume}}).room({{keys_melody_right.reverb}}).delay({{keys_melody_right.delay}}).pan({{keys_melody_right.pan}})
$: note("{{keys_chord_right.pattern}}").s("triangle").gain({{keys_chord_right.volume}}).room({{keys_chord_right.reverb}}).delay({{keys_chord_right.delay}}).pan({{keys_chord_right.pan}})

// Drums
$: stack(s("{{drum_kick_left.pattern}}").speed(0.82), s("hh*8").gain(0.22)).gain({{drum_kick_left.volume}}).room({{drum_kick_left.reverb}}).delay({{drum_kick_left.delay}}).pan({{drum_kick_left.pan}})
$: s("{{drum_snare.pattern}}").gain({{drum_snare.volume}}).room({{drum_snare.reverb}}).delay({{drum_snare.delay}}).pan({{drum_snare.pan}})
$: s("{{drum_tom.pattern}}").gain({{drum_tom.volume}}).room({{drum_tom.reverb}}).delay({{drum_tom.delay}}).pan({{drum_tom.pan}})
$: stack(s("{{drum_kick_right.pattern}}").speed(1.16), s("hh*8").gain(0.22)).gain({{drum_kick_right.volume}}).room({{drum_kick_right.reverb}}).delay({{drum_kick_right.delay}}).pan({{drum_kick_right.pan}})

// Bass
$: note("{{bass_left.pattern}}").s("sawtooth").lpf(180).gain({{bass_left.volume}}).room({{bass_left.reverb}}).delay({{bass_left.delay}}).pan({{bass_left.pan}})
$: note("{{bass_run_left.pattern}}").s("triangle").lpf(520).gain({{bass_run_left.volume}}).room({{bass_run_left.reverb}}).delay({{bass_run_left.delay}}).pan({{bass_run_left.pan}})
$: note("{{bass_run_right.pattern}}").s("triangle").lpf(520).gain({{bass_run_right.volume}}).room({{bass_run_right.reverb}}).delay({{bass_run_right.delay}}).pan({{bass_run_right.pan}})
$: note("{{bass_right.pattern}}").s("sawtooth").lpf(180).gain({{bass_right.volume}}).room({{bass_right.reverb}}).delay({{bass_right.delay}}).pan({{bass_right.pan}})

// Percussion
$: s("{{perc_shaker_left.pattern}}").gain({{perc_shaker_left.volume}}).room({{perc_shaker_left.reverb}}).delay({{perc_shaker_left.delay}}).pan({{perc_shaker_left.pan}})
$: s("{{perc_tom.pattern}}").gain({{perc_tom.volume}}).room({{perc_tom.reverb}}).delay({{perc_tom.delay}}).pan({{perc_tom.pan}})
$: s("{{perc_clave.pattern}}").gain({{perc_clave.volume}}).room({{perc_clave.reverb}}).delay({{perc_clave.delay}}).pan({{perc_clave.pan}})
$: s("{{perc_shaker_right.pattern}}").gain({{perc_shaker_right.volume}}).room({{perc_shaker_right.reverb}}).delay({{perc_shaker_right.delay}}).pan({{perc_shaker_right.pan}})`;
const patternModes = {
  keys_chord_left: {
    quiet: "c5 ~ [eb5 g5] ~ bb5 ~ [g5 eb5] ~",
    full: "<[c3,eb3,g3,bb3] ~ [f3,ab3,c4,eb4] ~>",
  },
  keys_chord_right: {
    quiet: "g5 ~ [bb5 c6] ~ eb6 ~ [c6 bb5] ~",
    full: "<[g3,bb3,c4,eb4] ~ [c4,eb4,f4,ab4] ~>",
  },
  keys_melody_left: {
    quiet: "c5 [~ eb5] ~ [g5 bb5] ~ eb5 ~ [c5 g5]",
    full: "c4 eb4 g4 bb4",
  },
  keys_melody_right: {
    quiet: "g5 [~ bb5] ~ [c6 eb6] ~ bb5 ~ [g5 c6]",
    full: "g4 bb4 c5 eb5",
  },
  drum_kick_left: {
    quiet: "bd [~ bd] ~ ~",
    full: "bd*4",
  },
  drum_kick_right: {
    quiet: "bd [~ bd] ~ ~",
    full: "bd*4",
  },
  drum_snare: {
    quiet: "~ ~ sd ~",
    full: "~ sd ~ sd",
  },
  drum_tom: {
    quiet: "~ ~ ~ lt",
    full: "~ ~ lt [~ lt]",
  },
  bass_left: {
    quiet: "c2 ~ ~ c2",
    full: "c2 ~ c2 ~",
  },
  bass_right: {
    quiet: "c2 ~ ~ c2",
    full: "c2 ~ c2 ~",
  },
  bass_run_left: {
    quiet: "~ [g3 eb3] ~ c3",
    full: "c3 eb3 g3 bb3",
  },
  bass_run_right: {
    quiet: "~ [bb3 g3] ~ eb3",
    full: "g3 bb3 c4 eb4",
  },
  perc_shaker_left: {
    quiet: "hh*4",
    full: "hh*8",
  },
  perc_shaker_right: {
    quiet: "hh*4",
    full: "hh*8",
  },
  perc_tom: {
    quiet: "~ ~ lt ~",
    full: "~ lt ~ [lt lt]",
  },
  perc_clave: {
    quiet: "~ rs ~ ~",
    full: "~ rs ~ rs",
  },
};
const baseFrameIntervalMs = 100;
const patternMixButtons = [];
function createPatternMixControls() {
  instrumentRows.forEach((row) => {
    row.tracks.forEach(([, label], column) => {
      const sector = row.blockRow * 4 + column;
      const container = document.createElement("div");
      container.className = "pattern-sector";
      container.dataset.sector = String(sector);
      for (const mode of ["mute", "solo"]) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = `pattern-${mode}`;
        button.dataset.sector = String(sector);
        button.dataset.mode = mode;
        button.disabled = true;
        button.setAttribute("aria-label", `${mode === "mute" ? "Mute" : "Solo"} ${label}`);
        button.setAttribute("aria-pressed", "false");
        button.textContent = mode === "mute" ? "M" : "S";
        container.append(button);
        patternMixButtons.push(button);
      }
      elements.patternMix.append(container);
    });
  });
}
createPatternMixControls();

const interactiveControls = [
  elements.dataset,
  elements.play,
  elements.stop,
  elements.playbackSpeed,
  elements.patternThreshold,
  elements.frameSlider,
  elements.patternOverlay,
  ...patternMixButtons,
  elements.clearArmed,
];
for (const control of interactiveControls) control.disabled = true;

let dataset;
let samples;
let frameCount = 0;
let width = 0;
let height = 0;
let frameIndex = 0;
let playbackTimer;
let enabledPixels = new Uint8Array(0);
let pixelAboveThreshold = new Uint8Array(0);
let audioContext;
let pixelAudioOutput;
let pixelEcho;
let pixelEchoFeedback;
let pixelEchoWet;
let pixelReverb;
let pixelReverbWet;
const pixelOscillators = new Set();
let hoveredPixel;
let selectedPixel = { x: 0, y: 0 };
let keyboardFocused = false;
let showPatternOverlay = false;
const mutedSectors = new Set();
const soloSectors = new Set();
let strudel;
let strudelLoadPromise;
let strudelActive = false;
let strudelStarting = false;
let strudelUpdateTimer;
let strudelInitPromise;
let strudelLastUpdate = "";
let strudelLastErrorTemplate = "";
let strudelApplying = false;

function showError(message) {
  elements.error.textContent = message;
  elements.error.hidden = false;
  sizeDetector();
}

function clearError() {
  elements.error.textContent = "";
  elements.error.hidden = true;
  sizeDetector();
}

function sizeDetector() {
  const reservedRows = [
    elements.controls,
    elements.frameControl,
    elements.status,
    elements.audioStatus,
  ];
  if (!elements.error.hidden) reservedRows.push(elements.error);
  const rowGap = Number.parseFloat(getComputedStyle(elements.visualizer).rowGap);
  const reservedHeight = reservedRows.reduce((total, row) => total + row.offsetHeight, 0)
    + rowGap * reservedRows.length;
  const availableHeight = Math.max(0, elements.visualizer.clientHeight - reservedHeight);
  const sideBySide = window.matchMedia("(min-width: 760px)").matches;
  const columnWidth = elements.detectorLayout.clientWidth * (sideBySide ? 0.52 : 1);
  const size = Math.floor(Math.min(columnWidth, 920, availableHeight));
  const width = `${size}px`;
  if (elements.detectorWrap.style.width !== width) elements.detectorWrap.style.width = width;
}

function sampleAt(frame, y, x) {
  return samples[frame * width * height + y * width + x];
}

function prepareCanvas(canvas) {
  const ratio = window.devicePixelRatio || 1;
  const logicalWidth = Math.max(1, Math.round(canvas.clientWidth));
  const logicalHeight = Math.max(1, Math.round(canvas.clientHeight));
  const pixelWidth = Math.round(logicalWidth * ratio);
  const pixelHeight = Math.round(logicalHeight * ratio);

  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
  }

  const context = canvas.getContext("2d");
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  return { context, width: logicalWidth, height: logicalHeight };
}

function colorFor(value) {
  const span = dataset.percentile99 - dataset.percentile1;
  const amount = span > 0
    ? Math.max(0, Math.min(1, (value - dataset.percentile1) / span))
    : 0;
  const scaled = amount * (colorStops.length - 1);
  const lower = Math.floor(scaled);
  const upper = Math.min(colorStops.length - 1, lower + 1);
  const blend = scaled - lower;
  const channels = colorStops[lower].map((channel, index) =>
    Math.round(channel + (colorStops[upper][index] - channel) * blend));
  return `rgb(${channels.join(",")})`;
}

function normalizedLight(frame, y, x) {
  const span = dataset.percentile99 - dataset.percentile1;
  if (span <= 0) return 0;
  return Math.max(0, Math.min(1, (sampleAt(frame, y, x) - dataset.percentile1) / span));
}

function pixelIndex(x, y) {
  return y * width + x;
}

function armedPixelCount() {
  return enabledPixels.reduce((count, remaining) => count + (remaining > 0 ? 1 : 0), 0);
}

function updatePixelReadout() {
  elements.pixelState.textContent = `${armedPixelCount()} pixels armed`;
  elements.clearArmed.disabled = armedPixelCount() === 0;
  elements.detector.setAttribute(
    "aria-label",
    `16 by 16 detector. ${armedPixelCount()} pixels armed. Click pixels to arm or disarm their notes. Use arrow keys and Enter or Space to toggle a pixel.`,
  );
}

function updatePixelPanel(cell) {
  if (!samples || !cell) return;
  const index = pixelIndex(cell.x, cell.y);
  const value = sampleAt(frameIndex, cell.y, cell.x);
  const normalized = normalizedLight(frameIndex, cell.y, cell.x);
  elements.pixelTitle.textContent = `Pixel x=${cell.x}, y=${cell.y}`;
  elements.pixelValue.textContent =
    `Frame ${frameIndex + 1} · ${value.toPrecision(5)} photons · ${Math.round(normalized * 100)}% of display range`;
  const remaining = enabledPixels[index];
  elements.pixelState.textContent = `${armedPixelCount()} pixels armed · this pixel ${
    remaining ? `active (${remaining} trigger${remaining === 1 ? "" : "s"} remaining)` : "inactive"
  }`;
  elements.lightcurveEnd.textContent = `Frame ${frameCount.toLocaleString()}`;
  drawLightcurve(cell);
}

function drawLightcurve(cell) {
  const { context: ctx, width: chartWidth, height: chartHeight } = prepareCanvas(elements.lightcurve);
  const padding = { left: 34, right: 8, top: 8, bottom: 8 };
  const plotWidth = chartWidth - padding.left - padding.right;
  const plotHeight = chartHeight - padding.top - padding.bottom;
  if (plotWidth <= 0 || plotHeight <= 0) return;
  ctx.clearRect(0, 0, chartWidth, chartHeight);
  ctx.fillStyle = "#101923";
  ctx.fillRect(0, 0, chartWidth, chartHeight);

  ctx.strokeStyle = "rgba(169, 190, 204, 0.18)";
  ctx.lineWidth = 1;
  for (const fraction of [0, 0.5, 1]) {
    const y = padding.top + plotHeight * fraction;
    ctx.beginPath();
    ctx.moveTo(padding.left, y);
    ctx.lineTo(chartWidth - padding.right, y);
    ctx.stroke();
  }

  ctx.fillStyle = "#91a4b2";
  ctx.font = "9px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  ctx.fillText("1.0", padding.left - 4, padding.top);
  ctx.fillText("0.5", padding.left - 4, padding.top + plotHeight / 2);
  ctx.fillText("0", padding.left - 4, padding.top + plotHeight);

  const thresholdY = padding.top + plotHeight * (1 - patternThreshold);
  ctx.save();
  ctx.setLineDash([4, 3]);
  ctx.strokeStyle = "#f3bb62";
  ctx.beginPath();
  ctx.moveTo(padding.left, thresholdY);
  ctx.lineTo(chartWidth - padding.right, thresholdY);
  ctx.stroke();
  ctx.restore();

  const framesPerColumn = Math.max(1, Math.ceil(frameCount / plotWidth));
  ctx.strokeStyle = "#65dfc8";
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  for (let column = 0; column < plotWidth; column += 1) {
    const startFrame = Math.floor(column * frameCount / plotWidth);
    const endFrame = Math.min(frameCount, startFrame + framesPerColumn);
    let minimum = 1;
    let maximum = 0;
    for (let frame = startFrame; frame < endFrame; frame += 1) {
      const intensity = normalizedLight(frame, cell.y, cell.x);
      minimum = Math.min(minimum, intensity);
      maximum = Math.max(maximum, intensity);
    }
    const x = padding.left + column;
    ctx.moveTo(x, padding.top + plotHeight * (1 - maximum));
    ctx.lineTo(x, padding.top + plotHeight * (1 - minimum));
  }
  ctx.stroke();

  const currentX = padding.left + plotWidth * frameIndex / Math.max(1, frameCount - 1);
  const currentIntensity = normalizedLight(frameIndex, cell.y, cell.x);
  const currentY = padding.top + plotHeight * (1 - currentIntensity);
  ctx.strokeStyle = "#ffffff";
  ctx.beginPath();
  ctx.moveTo(currentX, padding.top);
  ctx.lineTo(currentX, padding.top + plotHeight);
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(currentX, currentY, 2.5, 0, Math.PI * 2);
  ctx.fill();
}

function initializePixelAudio() {
  if (audioContext) return;
  audioContext = new AudioContext();
  const compressor = audioContext.createDynamicsCompressor();
  compressor.threshold.value = -18;
  compressor.knee.value = 12;
  compressor.ratio.value = 4;
  compressor.attack.value = 0.003;
  compressor.release.value = 0.15;
  compressor.connect(audioContext.destination);
  pixelAudioOutput = compressor;
  pixelEcho = audioContext.createDelay(1);
  pixelEcho.delayTime.value = 0.24;
  pixelEchoFeedback = audioContext.createGain();
  pixelEchoFeedback.gain.value = 0.22;
  pixelEchoWet = audioContext.createGain();
  pixelEchoWet.gain.value = 0.2;
  pixelEcho.connect(pixelEchoFeedback).connect(pixelEcho);
  pixelEcho.connect(pixelEchoWet).connect(pixelAudioOutput);

  const reverbLength = Math.floor(audioContext.sampleRate * 1.8);
  const impulse = audioContext.createBuffer(2, reverbLength, audioContext.sampleRate);
  for (let channel = 0; channel < impulse.numberOfChannels; channel += 1) {
    const data = impulse.getChannelData(channel);
    for (let sample = 0; sample < reverbLength; sample += 1) {
      const decay = (1 - sample / reverbLength) ** 3;
      data[sample] = (Math.random() * 2 - 1) * decay;
    }
  }
  pixelReverb = audioContext.createConvolver();
  pixelReverb.buffer = impulse;
  pixelReverbWet = audioContext.createGain();
  pixelReverbWet.gain.value = 0.16;
  pixelReverb.connect(pixelReverbWet).connect(pixelAudioOutput);
}

function playPixelNote(x, y, intensity, volumeScale = 1) {
  if (!audioContext || audioContext.state !== "running") return;
  const pitch = pixelScaleMidi[Math.max(0, Math.min(pixelScaleMidi.length - 1, y))];
  const frequency = 440 * 2 ** ((pitch - 69) / 12);
  const pan = (x / Math.max(1, width - 1)) * 2 - 1;
  const now = audioContext.currentTime;
  const fundamental = audioContext.createOscillator();
  const tine = audioContext.createOscillator();
  const strike = audioContext.createOscillator();
  const fundamentalGain = audioContext.createGain();
  const tineGain = audioContext.createGain();
  const strikeGain = audioContext.createGain();
  const envelope = audioContext.createGain();
  const filter = audioContext.createBiquadFilter();
  const panner = audioContext.createStereoPanner();
  const level = (0.025 + intensity * 0.02) * volumeScale;
  fundamental.type = "sine";
  fundamental.frequency.value = frequency;
  tine.type = "sine";
  tine.frequency.value = frequency * 2.01;
  strike.type = "sine";
  strike.frequency.value = frequency * 4;
  fundamentalGain.gain.value = level * 0.72;
  tineGain.gain.value = level * 0.22;
  strikeGain.gain.setValueAtTime(level * 0.035, now);
  strikeGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
  envelope.gain.setValueAtTime(0.0001, now);
  envelope.gain.linearRampToValueAtTime(1, now + 0.009);
  envelope.gain.exponentialRampToValueAtTime(0.32, now + 0.18);
  envelope.gain.exponentialRampToValueAtTime(0.0001, now + 0.75);
  filter.type = "lowpass";
  filter.frequency.value = 4200;
  filter.Q.value = 0.45;
  panner.pan.value = pan;
  fundamental.connect(fundamentalGain);
  tine.connect(tineGain);
  strike.connect(strikeGain);
  fundamentalGain.connect(envelope);
  tineGain.connect(envelope);
  strikeGain.connect(envelope);
  envelope.connect(filter).connect(panner);
  panner.connect(pixelAudioOutput);
  panner.connect(pixelEcho);
  panner.connect(pixelReverb);
  const oscillators = [fundamental, tine, strike];
  for (const oscillator of oscillators) {
    pixelOscillators.add(oscillator);
    oscillator.addEventListener("ended", () => {
      pixelOscillators.delete(oscillator);
      if (pixelOscillators.has(fundamental) || pixelOscillators.has(tine) || pixelOscillators.has(strike)) return;
      for (const node of [
        fundamental, tine, strike, fundamentalGain, tineGain, strikeGain, envelope, filter, panner,
      ]) {
        node.disconnect();
      }
    }, { once: true });
    oscillator.start(now);
    oscillator.stop(now + 0.75);
  }
}

function stopPixelAudio() {
  if (!audioContext) return;
  const now = audioContext.currentTime;
  for (const oscillator of pixelOscillators) oscillator.stop(now);
  pixelOscillators.clear();
  pixelEchoWet.gain.cancelScheduledValues(now);
  pixelEchoWet.gain.setTargetAtTime(0, now, 0.02);
  pixelEchoFeedback.gain.cancelScheduledValues(now);
  pixelEchoFeedback.gain.setTargetAtTime(0, now, 0.02);
  pixelReverbWet.gain.cancelScheduledValues(now);
  pixelReverbWet.gain.setTargetAtTime(0, now, 0.02);
}

function resumePixelEffects() {
  const now = audioContext.currentTime;
  pixelEchoWet.gain.setTargetAtTime(0.2, now, 0.02);
  pixelEchoFeedback.gain.setTargetAtTime(0.22, now, 0.02);
  pixelReverbWet.gain.setTargetAtTime(0.16, now, 0.02);
}

function updatePixelThresholds(frame, trigger) {
  const releaseThreshold = Math.max(0, patternThreshold - 0.08);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const index = pixelIndex(x, y);
      const intensity = normalizedLight(frame, y, x);
      if (intensity <= releaseThreshold) {
        pixelAboveThreshold[index] = 0;
      } else if (intensity >= patternThreshold && !pixelAboveThreshold[index]) {
        pixelAboveThreshold[index] = 1;
        if (trigger && enabledPixels[index]) {
          playPixelNote(x, y, intensity, enabledPixels[index] / 5);
          enabledPixels[index] -= 1;
          updatePixelReadout();
        }
      }
    }
  }
}

function averageArea(frame, left, bottom, size) {
  let rawTotal = 0;
  let normalizedTotal = 0;
  for (let y = bottom; y < bottom + size; y += 1) {
    for (let x = left; x < left + size; x += 1) {
      const value = sampleAt(frame, y, x);
      rawTotal += value;
      normalizedTotal += normalizedLight(frame, y, x);
    }
  }
  const sampleCount = size * size;
  return {
    raw: rawTotal / sampleCount,
    normalized: normalizedTotal / sampleCount,
  };
}

function sectorForTrack(blockRow, column) {
  return blockRow * 4 + column;
}

function isSectorMuted(sector) {
  return mutedSectors.has(sector) || (soloSectors.size > 0 && !soloSectors.has(sector));
}

function updatePatternMixButtons() {
  for (const button of patternMixButtons) {
    const sector = Number(button.dataset.sector);
    const active = button.dataset.mode === "mute"
      ? mutedSectors.has(sector)
      : soloSectors.has(sector);
    button.setAttribute("aria-pressed", String(active));
  }
}

function applyPatternMix() {
  updatePatternMixButtons();
  drawHeatmap();
  if (strudelActive) {
    applyStrudelCode().catch((error) => {
      showError(error instanceof Error ? error.message : String(error));
    });
  }
}

function togglePatternSector(sector, mode) {
  const sectors = mode === "mute" ? mutedSectors : soloSectors;
  if (sectors.has(sector)) sectors.delete(sector);
  else sectors.add(sector);
  applyPatternMix();
}

function patternControlValues(frame) {
  const values = {};
  instrumentRows.forEach((row) => {
    row.tracks.forEach(([id], columnIndex) => {
      const blockBottom = height - (row.blockRow + 1) * 4;
      const blockLeft = columnIndex * 4;
      const blockAverage = averageArea(frame, blockLeft, blockBottom, 4);
      const reverb = averageArea(frame, blockLeft, blockBottom + 2, 2).normalized;
      const volume = averageArea(frame, blockLeft + 2, blockBottom + 2, 2).normalized;
      const delay = averageArea(frame, blockLeft, blockBottom, 2).normalized;
      const quiet = blockAverage.normalized < patternThreshold;
      const volumeScale = id === "drum_snare" ? 0.15 : 1;
      const muted = isSectorMuted(sectorForTrack(row.blockRow, columnIndex));
      values[id] = {
        average: blockAverage.raw,
        normalizedAverage: blockAverage.normalized,
        quiet,
        muted,
        threshold: patternThreshold,
        reverb: reverb * 0.5,
        volume: muted ? 0 : (0.05 + volume * 0.95) * (quiet ? 0.18 : 1) * volumeScale,
        delay: delay * 0.5,
        pan: [0.05, 0.35, 0.65, 0.95][columnIndex],
        pattern: patternModes[id][quiet ? "quiet" : "full"],
      };
    });
  });
  return values;
}

function getEvaluatedStrudelCode() {
  const controls = patternControlValues(frameIndex);
  const code = patternTemplate.replace(
    /\{\{([a-z_]+)\.(volume|reverb|delay|pan|pattern)\}\}/g,
    (placeholder, track, parameter) => {
      const value = controls[track]?.[parameter];
      if (value === undefined) {
        throw new Error(`Unknown Strudel control placeholder: ${placeholder}`);
      }
      return parameter === "pattern" ? value : value.toFixed(3);
    },
  );
  const invalidPlaceholder = code.match(/\{\{[^}]*\}\}/);
  if (invalidPlaceholder) {
    throw new Error(`Unrecognized Strudel control placeholder: ${invalidPlaceholder[0]}`);
  }
  return code;
}

async function applyStrudelCode() {
  if (!strudel || !strudelActive) return;
  const code = getEvaluatedStrudelCode();
  if (code === strudelLastUpdate || strudelLastErrorTemplate === code || strudelApplying) return;
  strudelApplying = true;
  try {
    await strudel.transpiler(code);
    await strudel.evaluate(code, true);
    strudelLastUpdate = code;
    strudelLastErrorTemplate = "";
  } catch (error) {
    strudelLastErrorTemplate = code;
    throw error;
  } finally {
    strudelApplying = false;
  }
}

async function preloadStrudel() {
  if (!strudelLoadPromise) {
    strudelLoadPromise = import("https://esm.sh/@strudel/web@1.3.0");
  }
  try {
    strudel = await strudelLoadPromise;
    return strudel;
  } catch (error) {
    strudelLoadPromise = undefined;
    throw error;
  }
}

async function startStrudel() {
  if (strudelActive || strudelStarting) return;
  clearError();
  strudelStarting = true;
  elements.audioStatus.textContent = "Loading Strudel and drum samples…";
  try {
    if (!strudel) await preloadStrudel();
    if (playbackTimer === undefined) return;
    if (!strudelInitPromise) {
      strudelInitPromise = strudel.initStrudel({
        prebake: () => strudel.samples("github:tidalcycles/dirt-samples"),
      });
    }
    await strudelInitPromise;
    if (playbackTimer === undefined) return;
    strudelActive = true;
    strudelLastUpdate = "";
    strudelLastErrorTemplate = "";
    await applyStrudelCode();
    strudelUpdateTimer = window.setInterval(() => {
      applyStrudelCode().catch((error) => {
        showError(error instanceof Error ? error.message : String(error));
      });
    }, 500);
    elements.audioStatus.textContent = "Audio playing with the detector animation.";
  } catch (error) {
    if (strudelActive && strudel) strudel.hush();
    if (!strudelActive) strudelInitPromise = undefined;
    strudelActive = false;
    elements.audioStatus.textContent = "Could not start audio.";
    showError(error instanceof Error ? error.message : String(error));
  } finally {
    strudelStarting = false;
  }
}

function stopStrudel() {
  if (strudelUpdateTimer !== undefined) {
    window.clearInterval(strudelUpdateTimer);
    strudelUpdateTimer = undefined;
  }
  if (strudel && strudelActive) strudel.hush();
  strudelActive = false;
  strudelLastUpdate = "";
  strudelLastErrorTemplate = "";
  elements.audioStatus.textContent = "Audio stopped.";
}

function drawHeatmap() {
  const { context: ctx, width: canvasWidth, height: canvasHeight } = prepareCanvas(elements.detector);
  const cellSize = Math.min(canvasWidth / width, canvasHeight / height);
  const left = (canvasWidth - cellSize * width) / 2;
  const top = (canvasHeight - cellSize * height) / 2;
  const plotSize = cellSize * width;

  ctx.clearRect(0, 0, canvasWidth, canvasHeight);
  ctx.fillStyle = "#111923";
  ctx.fillRect(left, top, plotSize, plotSize);

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const cellLeft = left + x * cellSize;
      const cellTop = top + (height - 1 - y) * cellSize;
      ctx.fillStyle = colorFor(sampleAt(frameIndex, y, x));
      ctx.fillRect(cellLeft, cellTop, cellSize, cellSize);
    }
  }

  if (showPatternOverlay) drawPatternOverlay(ctx, left, top, cellSize);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (!enabledPixels[pixelIndex(x, y)]) continue;
      const cellLeft = left + x * cellSize;
      const cellTop = top + (height - 1 - y) * cellSize;
      const remaining = enabledPixels[pixelIndex(x, y)];
      ctx.fillStyle = `rgba(255, 48, 48, ${remaining * 0.11})`;
      ctx.fillRect(cellLeft, cellTop, cellSize, cellSize);
    }
  }

  ctx.save();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.26)";
  ctx.lineWidth = Math.max(0.5, cellSize * 0.025);
  for (let x = 0; x <= width; x += 1) {
    const position = left + x * cellSize;
    ctx.beginPath();
    ctx.moveTo(position, top);
    ctx.lineTo(position, top + plotSize);
    ctx.stroke();
  }
  for (let y = 0; y <= height; y += 1) {
    const position = top + y * cellSize;
    ctx.beginPath();
    ctx.moveTo(left, position);
    ctx.lineTo(left + plotSize, position);
    ctx.stroke();
  }
  ctx.strokeStyle = "rgba(255, 255, 255, 0.8)";
  ctx.lineWidth = Math.max(1, cellSize * 0.06);
  for (let block = 0; block <= width; block += 4) {
    const x = left + block * cellSize;
    const y = top + block * cellSize;
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x, top + plotSize);
    ctx.moveTo(left, y);
    ctx.lineTo(left + plotSize, y);
    ctx.stroke();
  }
  const highlightedPixel = hoveredPixel ?? (keyboardFocused ? selectedPixel : undefined);
  if (highlightedPixel) {
    const cellTop = top + (height - 1 - highlightedPixel.y) * cellSize;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = Math.max(1.5, cellSize * 0.1);
    ctx.strokeRect(
      left + highlightedPixel.x * cellSize + ctx.lineWidth / 2,
      cellTop + ctx.lineWidth / 2,
      cellSize - ctx.lineWidth,
      cellSize - ctx.lineWidth,
    );
  }
  ctx.restore();
}

function drawPatternOverlay(ctx, left, top, cellSize) {
  const blockSize = cellSize * 4;
  const fontSize = Math.max(7, Math.min(13, blockSize * 0.075));
  const values = patternControlValues(frameIndex);
  ctx.save();
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  instrumentRows.forEach((row) => {
    row.tracks.forEach(([id, label], column) => {
      const controls = values[id];
      const x = left + column * blockSize;
      const y = top + row.blockRow * blockSize;
      const padding = Math.max(3, blockSize * 0.06);
      ctx.fillStyle = controls.quiet ? "rgba(112, 67, 31, 0.66)" : "rgba(12, 88, 78, 0.54)";
      if (controls.muted) ctx.fillStyle = "rgba(75, 75, 75, 0.72)";
      ctx.fillRect(x, y, blockSize, blockSize);
      ctx.strokeStyle = controls.quiet ? "#f2bd6b" : "#5eead4";
      if (controls.muted) ctx.strokeStyle = "#a8a8a8";
      ctx.lineWidth = Math.max(1, blockSize * 0.012);
      ctx.strokeRect(x + 1, y + 1, blockSize - 2, blockSize - 2);

      ctx.fillStyle = "#ffffff";
      if (controls.muted) ctx.fillStyle = "#d0d0d0";
      ctx.font = `600 ${fontSize}px system-ui, sans-serif`;
      ctx.fillText(label, x + padding, y + padding, blockSize - padding * 2);
      ctx.fillStyle = controls.quiet ? "#ffe0ad" : "#c8fff4";
      if (controls.muted) ctx.fillStyle = "#b5b5b5";
      ctx.font = `${fontSize * 0.88}px system-ui, sans-serif`;
      const lineHeight = fontSize * 1.2;
      const lines = [
        controls.quiet ? "Low energy" : "High energy",
        `Vol ${Math.round(controls.volume * 100)}%`,
        `Reverb ${Math.round(controls.reverb * 100)}%`,
        `Delay ${Math.round(controls.delay * 100)}%`,
      ];
      lines.forEach((line, index) => {
        ctx.fillText(line, x + padding, y + padding + fontSize * 1.25 + index * lineHeight, blockSize - padding * 2);
      });
    });
  });
  ctx.restore();
}

function render() {
  if (!samples) return;
  elements.frameSlider.value = String(frameIndex);
  elements.frameLabel.textContent = `Frame ${frameIndex + 1} / ${frameCount.toLocaleString()}`;
  elements.status.textContent = `${frameCount.toLocaleString()} frames · ${width} × ${height}`;
  drawHeatmap();
  if (hoveredPixel) updatePixelPanel(hoveredPixel);
}

function setFrame(frame) {
  if (!Number.isFinite(frame)) return;
  frameIndex = Math.max(0, Math.min(frameCount - 1, Math.trunc(frame)));
  updatePixelThresholds(frameIndex, false);
  render();
}

function advanceFrame() {
  frameIndex = (frameIndex + 1) % frameCount;
  updatePixelThresholds(frameIndex, true);
  render();
}

function schedulePlayback() {
  if (playbackTimer !== undefined) window.clearInterval(playbackTimer);
  playbackTimer = window.setInterval(
    advanceFrame,
    baseFrameIntervalMs / Number(elements.playbackSpeed.value),
  );
}

function detectorCellFromEvent(event) {
  if (!samples || !width || !height) return undefined;
  const bounds = elements.detector.getBoundingClientRect();
  const cellSize = Math.min(bounds.width / width, bounds.height / height);
  const left = (bounds.width - cellSize * width) / 2;
  const top = (bounds.height - cellSize * height) / 2;
  const x = Math.floor((event.clientX - bounds.left - left) / cellSize);
  const displayY = Math.floor((event.clientY - bounds.top - top) / cellSize);
  const y = height - 1 - displayY;
  if (x < 0 || x >= width || y < 0 || y >= height) return undefined;
  return { x, y };
}

function togglePixel(x, y) {
  const index = pixelIndex(x, y);
  enabledPixels[index] = enabledPixels[index] ? 0 : 5;
  const intensity = normalizedLight(frameIndex, y, x);
  pixelAboveThreshold[index] = 0;
  if (enabledPixels[index] && playbackTimer !== undefined && intensity >= patternThreshold) {
    pixelAboveThreshold[index] = 1;
    playPixelNote(x, y, intensity, enabledPixels[index] / 5);
    enabledPixels[index] -= 1;
  }
  updatePixelReadout();
  drawHeatmap();
  updatePixelPanel({ x, y });
}

function clearArmedPixels() {
  enabledPixels.fill(0);
  pixelAboveThreshold.fill(0);
  updatePixelReadout();
  drawHeatmap();
  if (hoveredPixel) updatePixelPanel(hoveredPixel);
  elements.status.textContent = "All armed pixels cleared.";
}

function showPixelLightcurve(event) {
  const cell = detectorCellFromEvent(event);
  if (!cell) {
    hoveredPixel = undefined;
    return;
  }
  if (hoveredPixel?.x === cell.x && hoveredPixel?.y === cell.y) return;
  hoveredPixel = cell;
  updatePixelPanel(cell);
  drawHeatmap();
}

function stopPlayback() {
  if (playbackTimer !== undefined) {
    window.clearInterval(playbackTimer);
    playbackTimer = undefined;
  }
  elements.play.disabled = !samples;
  elements.stop.disabled = true;
  stopStrudel();
  stopPixelAudio();
}

async function startPlayback() {
  if (!samples || playbackTimer !== undefined) return;
  elements.play.disabled = true;
  try {
    initializePixelAudio();
    await audioContext.resume();
    resumePixelEffects();
    if (frameIndex >= frameCount - 1) frameIndex = 0;
    updatePixelThresholds(frameIndex, true);
    render();
    schedulePlayback();
    elements.stop.disabled = false;
    startStrudel();
  } catch (error) {
    showError(error instanceof Error ? error.message : String(error));
    stopPlayback();
  } finally {
    elements.play.disabled = false;
  }
}

function loadSamples(buffer, metadata) {
  if (buffer.byteLength !== metadata.byteLength) {
    throw new Error(
      `Binary data size mismatch for ${metadata.label}: expected ${metadata.byteLength} bytes, got ${buffer.byteLength}.`,
    );
  }
  if (buffer.byteLength % Float32Array.BYTES_PER_ELEMENT !== 0) {
    throw new Error(`Binary data for ${metadata.label} is not aligned to float32 samples.`);
  }
  if (littleEndian) return new Float32Array(buffer);
  const view = new DataView(buffer);
  const result = new Float32Array(buffer.byteLength / Float32Array.BYTES_PER_ELEMENT);
  for (let index = 0; index < result.length; index += 1) {
    result[index] = view.getFloat32(index * Float32Array.BYTES_PER_ELEMENT, true);
  }
  return result;
}

async function loadDataset(metadata) {
  stopPlayback();
  clearError();
  elements.status.textContent = `Loading ${metadata.label}…`;
  const response = await fetch(metadata.dataFile);
  if (!response.ok) {
    throw new Error(`Could not load ${metadata.dataFile} (HTTP ${response.status}).`);
  }
  const buffer = await response.arrayBuffer();
  const nextSamples = loadSamples(buffer, metadata);
  if (metadata.shape.length !== 3 || metadata.shape[1] !== 16 || metadata.shape[2] !== 16) {
    throw new Error(`Expected [frames, 16, 16] data; received [${metadata.shape.join(", ")}].`);
  }
  if (nextSamples.length !== metadata.shape[0] * metadata.shape[1] * metadata.shape[2]) {
    throw new Error(`Sample count does not match the manifest for ${metadata.label}.`);
  }

  dataset = metadata;
  samples = nextSamples;
  [frameCount, height, width] = metadata.shape;
  frameIndex = 0;
  enabledPixels = new Uint8Array(width * height);
  pixelAboveThreshold = new Uint8Array(width * height);
  mutedSectors.clear();
  soloSectors.clear();
  updatePatternMixButtons();
  hoveredPixel = undefined;
  elements.frameSlider.max = String(frameCount - 1);
  elements.lightcurveEnd.textContent = `Frame ${frameCount.toLocaleString()}`;
  elements.pixelThreshold.textContent = `${Math.round(patternThreshold * 100)}%`;
  for (const control of interactiveControls) control.disabled = false;
  elements.stop.disabled = true;
  updatePixelThresholds(frameIndex, false);
  updatePixelReadout();
  elements.audioStatus.textContent = "Audio ready · activate pixels to add soft electric-piano notes.";
  render();
  sizeDetector();
}

function configureEvents() {
  elements.dataset.addEventListener("change", async () => {
    const metadata = JSON.parse(elements.dataset.selectedOptions[0].dataset.metadata);
    try {
      await loadDataset(metadata);
    } catch (error) {
      showError(error instanceof Error ? error.message : String(error));
      elements.status.textContent = "Dataset could not be loaded.";
    }
  });
  elements.play.addEventListener("click", startPlayback);
  elements.stop.addEventListener("click", stopPlayback);
  elements.playbackSpeed.addEventListener("input", () => {
    const speed = Number(elements.playbackSpeed.value);
    elements.speedValue.value = `${speed.toFixed(2)}×`;
    if (playbackTimer !== undefined) schedulePlayback();
  });
  elements.patternThreshold.addEventListener("input", () => {
    patternThreshold = Number(elements.patternThreshold.value) / 100;
    const label = `${Math.round(patternThreshold * 100)}%`;
    elements.thresholdValue.value = label;
    elements.pixelThreshold.textContent = label;
    updatePixelThresholds(frameIndex, false);
    render();
    if (strudelActive) {
      applyStrudelCode().catch((error) => {
        showError(error instanceof Error ? error.message : String(error));
      });
    }
  });
  elements.frameSlider.addEventListener("input", () => {
    setFrame(Number(elements.frameSlider.value));
    if (strudelActive) {
      applyStrudelCode().catch((error) => {
        showError(error instanceof Error ? error.message : String(error));
      });
    }
  });
  elements.patternOverlay.addEventListener("click", () => {
    showPatternOverlay = !showPatternOverlay;
    elements.patternOverlay.setAttribute("aria-pressed", String(showPatternOverlay));
    elements.patternOverlay.textContent = showPatternOverlay ? "Hide pattern controls" : "Show pattern controls";
    elements.patternMix.hidden = !showPatternOverlay;
    drawHeatmap();
  });
  for (const button of patternMixButtons) {
    button.addEventListener("click", () => {
      togglePatternSector(Number(button.dataset.sector), button.dataset.mode);
    });
  }
  elements.clearArmed.addEventListener("click", clearArmedPixels);
  elements.detector.addEventListener("pointermove", showPixelLightcurve);
  elements.detector.addEventListener("pointerleave", () => {
    hoveredPixel = undefined;
    drawHeatmap();
  });
  elements.detector.addEventListener("click", (event) => {
    const cell = detectorCellFromEvent(event);
    if (!cell) return;
    selectedPixel = cell;
    hoveredPixel = cell;
    togglePixel(cell.x, cell.y);
  });
  elements.detector.addEventListener("focus", () => {
    keyboardFocused = true;
    drawHeatmap();
  });
  elements.detector.addEventListener("blur", () => {
    keyboardFocused = false;
    drawHeatmap();
  });
  elements.detector.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") selectedPixel.x = Math.max(0, selectedPixel.x - 1);
    else if (event.key === "ArrowRight") selectedPixel.x = Math.min(width - 1, selectedPixel.x + 1);
    else if (event.key === "ArrowUp") selectedPixel.y = Math.min(height - 1, selectedPixel.y + 1);
    else if (event.key === "ArrowDown") selectedPixel.y = Math.max(0, selectedPixel.y - 1);
    else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      togglePixel(selectedPixel.x, selectedPixel.y);
      return;
    } else {
      return;
    }
    event.preventDefault();
    hoveredPixel = undefined;
    updatePixelPanel(selectedPixel);
    drawHeatmap();
  });
  window.addEventListener("resize", () => {
    sizeDetector();
    render();
  });
  window.addEventListener("pagehide", stopPlayback);
}

async function initialize() {
  configureEvents();
  sizeDetector();
  try {
    const response = await fetch("data/manifest.json");
    if (!response.ok) throw new Error(`Could not load data/manifest.json (HTTP ${response.status}).`);
    const manifest = await response.json();
    if (!Array.isArray(manifest.datasets) || manifest.datasets.length === 0) {
      throw new Error("The dataset manifest does not contain any datasets.");
    }
    for (const metadata of manifest.datasets) {
      const option = document.createElement("option");
      option.value = metadata.id;
      option.textContent = metadata.id.toLowerCase().includes("meteor") ? "Meteor" : "Space debris";
      option.dataset.metadata = JSON.stringify(metadata);
      elements.dataset.append(option);
    }
    await loadDataset(manifest.datasets[0]);
  } catch (error) {
    showError(error instanceof Error ? error.message : String(error));
    elements.status.textContent = "Could not initialize the data explorer.";
  }
}

initialize();
