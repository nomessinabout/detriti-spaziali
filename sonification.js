const datasetId = "L1__2026_07_06__13_42_41__LED155V_lensreduction_rotation_10min_WORKING_mediana.npy";
const gridSize = 16;
const datasetDurationMs = 10 * 60 * 1000;
const defaultPlaybackRate = 0.8;
const threshold = 0.15;
const maxPitchShiftCents = 240;
const maxBeatFrequency = 12;
const attackTime = 0.035;
const releaseTime = 0.9;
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
const voices = [
  { note: "A", octave: 2, quadrant: "Bottom left", left: 0, bottom: 8, x: -1.2, z: -1 },
  { note: "D#", octave: 3, quadrant: "Bottom right", left: 8, bottom: 8, x: 1.2, z: -1 },
  { note: "A", octave: 3, quadrant: "Top left", left: 0, bottom: 0, x: -1.2, z: 1 },
  { note: "D#", octave: 4, quadrant: "Top right", left: 8, bottom: 0, x: 1.2, z: 1 },
];
const screenQuadrants = [2, 3, 0, 1];
const canvas = document.querySelector("#detector");
const playButton = document.querySelector("#play");
const stopButton = document.querySelector("#stop");
const waveformButtons = document.querySelectorAll(".waveform-toggle");
const noteSelects = document.querySelectorAll(".note-select");
const octaveSelects = document.querySelectorAll(".octave-select");
const speedSlider = document.querySelector("#speed");
const speedValue = document.querySelector("#speed-value");
const status = document.querySelector("#status");
const errorMessage = document.querySelector("#error");
const littleEndian = new Uint8Array(new Uint16Array([1]).buffer)[0] === 1;

let samples;
let frameCount = 0;
let playbackRate = defaultPlaybackRate;
let frameDurationSeconds = datasetDurationMs / 1000 / 11400 / playbackRate;
let frameIndex = 0;
let percentile1 = 0;
let percentile99 = 1;
let audioContext;
let audioVoices = [];
let playbackTimer;
let playing = false;
let enabledVoices = voices.map(() => true);
let waveforms = voices.map(() => "sine");
let hoveredQuadrant = -1;
let focusedQuadrant = 0;
let keyboardFocused = false;

function noteFrequency(note, octave) {
  const semitones = {
    C: 0,
    "C#": 1,
    D: 2,
    "D#": 3,
    E: 4,
    F: 5,
    "F#": 6,
    G: 7,
    "G#": 8,
    A: 9,
    "A#": 10,
    B: 11,
  };
  const midi = (octave + 1) * 12 + semitones[note];
  return 440 * 2 ** ((midi - 69) / 12);
}

function voiceName(voice) {
  return `${voice.note}${voice.octave}`;
}

voices.forEach((voice) => {
  voice.frequency = noteFrequency(voice.note, voice.octave);
});

function showError(message) {
  errorMessage.textContent = message;
  errorMessage.hidden = false;
  status.textContent = "Could not load or play the sonification.";
}

function normalized(value) {
  const span = percentile99 - percentile1;
  if (span <= 0) return 0;
  return Math.max(0, Math.min(1, (value - percentile1) / span));
}

function sampleAt(frame, y, x) {
  return samples[frame * gridSize * gridSize + y * gridSize + x];
}

function averageArea(frame, left, bottom, width, height) {
  let total = 0;
  for (let y = bottom; y < bottom + height; y += 1) {
    for (let x = left; x < left + width; x += 1) {
      total += normalized(sampleAt(frame, y, x));
    }
  }
  return total / (width * height);
}

function colorFor(value, grayscale = false) {
  const scaled = normalized(value) * (colorStops.length - 1);
  const lower = Math.floor(scaled);
  const upper = Math.min(colorStops.length - 1, lower + 1);
  const blend = scaled - lower;
  const channels = colorStops[lower].map((channel, index) =>
    Math.round(channel + (colorStops[upper][index] - channel) * blend));
  if (grayscale) {
    const luminance = Math.round(channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722);
    return `rgb(${luminance}, ${luminance}, ${luminance})`;
  }
  return `rgb(${channels.join(",")})`;
}

function prepareCanvas() {
  const ratio = window.devicePixelRatio || 1;
  const size = Math.max(1, Math.round(canvas.clientWidth));
  const pixelSize = Math.round(size * ratio);
  if (canvas.width !== pixelSize || canvas.height !== pixelSize) {
    canvas.width = pixelSize;
    canvas.height = pixelSize;
  }
  const context = canvas.getContext("2d");
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  return { context, size };
}

function drawFrame() {
  if (!samples) return;
  const { context: ctx, size } = prepareCanvas();
  const cellSize = size / gridSize;
  ctx.clearRect(0, 0, size, size);
  for (let y = 0; y < gridSize; y += 1) {
    for (let x = 0; x < gridSize; x += 1) {
      const voiceIndex = (y < gridSize / 2 ? 0 : 2) + (x < gridSize / 2 ? 0 : 1);
      ctx.fillStyle = colorFor(sampleAt(frameIndex, y, x), !enabledVoices[voiceIndex]);
      ctx.fillRect(x * cellSize, (gridSize - 1 - y) * cellSize, cellSize, cellSize);
    }
  }

  ctx.save();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.32)";
  ctx.lineWidth = Math.max(0.65, size / 900);
  for (let grid = 0; grid <= gridSize; grid += 1) {
    const position = grid * cellSize;
    ctx.beginPath();
    ctx.moveTo(position, 0);
    ctx.lineTo(position, size);
    ctx.moveTo(0, position);
    ctx.lineTo(size, position);
    ctx.stroke();
  }
  ctx.strokeStyle = "rgba(237, 242, 247, 0.9)";
  ctx.lineWidth = Math.max(1.2, size / 420);
  ctx.beginPath();
  ctx.moveTo(size / 2, 0);
  ctx.lineTo(size / 2, size);
  ctx.moveTo(0, size / 2);
  ctx.lineTo(size, size / 2);
  ctx.stroke();
  const highlightedQuadrant = hoveredQuadrant >= 0
    ? hoveredQuadrant
    : keyboardFocused
      ? focusedQuadrant
      : -1;
  if (highlightedQuadrant >= 0) {
    const screenSlot = screenQuadrants.indexOf(highlightedQuadrant);
    const column = screenSlot % 2;
    const row = Math.floor(screenSlot / 2);
    const left = column * size / 2;
    const top = row * size / 2;
    ctx.save();
    ctx.beginPath();
    ctx.rect(left, top, size / 2, size / 2);
    ctx.clip();
    ctx.strokeStyle = "#5eead4";
    ctx.lineWidth = Math.max(1, size / 320);
    for (let grid = 0; grid <= gridSize; grid += 1) {
      const position = grid * cellSize;
      ctx.beginPath();
      ctx.moveTo(position, 0);
      ctx.lineTo(position, size);
      ctx.moveTo(0, position);
      ctx.lineTo(size, position);
      ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = "#5eead4";
    ctx.lineWidth = Math.max(1.5, size / 240);
    ctx.strokeRect(left + 1, top + 1, size / 2 - 2, size / 2 - 2);
  }
  ctx.restore();
}

function voiceControls(frame, voice, state) {
  const lower = averageArea(frame, voice.left, voice.bottom, 8, 4);
  const upper = averageArea(frame, voice.left, voice.bottom + 4, 8, 4);
  const mean = (upper + lower) / 2;
  const upward = Math.max(0, (upper - threshold) / (1 - threshold));
  const downward = Math.max(0, (lower - threshold) / (1 - threshold));
  const smooth = (current, target) => {
    const time = target > current ? attackTime : releaseTime;
    const amount = 1 - Math.exp(-frameDurationSeconds / time);
    return current + (target - current) * amount;
  };
  state.upperActivity = smooth(state.upperActivity, upward);
  state.lowerActivity = smooth(state.lowerActivity, downward);
  state.intensity = smooth(state.intensity, mean);
  const activity = Math.max(state.upperActivity, state.lowerActivity);
  const cents = (state.upperActivity - state.lowerActivity) * maxPitchShiftCents;
  const gain = 0.035 + state.intensity * 0.18;
  return {
    frequency: voice.frequency * 2 ** (cents / 1200),
    companionFrequency: voice.frequency * 2 ** (cents / 1200) + activity * maxBeatFrequency,
    gain,
    companionGain: gain * activity * 0.55,
  };
}

function updateAudio(frame) {
  if (!audioContext || !audioVoices.length) return;
  const now = audioContext.currentTime;
  voices.forEach((voice, index) => {
    const controls = voiceControls(frame, voice, audioVoices[index]);
    const { oscillator, gain, companion, companionGain } = audioVoices[index];
    oscillator.frequency.setTargetAtTime(controls.frequency, now, attackTime);
    companion.frequency.setTargetAtTime(controls.companionFrequency, now, attackTime);
    gain.gain.setTargetAtTime(enabledVoices[index] ? controls.gain : 0, now, attackTime);
    companionGain.gain.setTargetAtTime(
      enabledVoices[index] ? controls.companionGain : 0,
      now,
      attackTime,
    );
  });
}

function updateGridLabel() {
  const states = voices.map((voice, index) =>
    `${voiceName(voice)} ${enabledVoices[index] ? "on" : "off"}`);
  canvas.setAttribute(
    "aria-label",
    `Interactive photon grid. Click a quadrant to toggle its tone. Use arrow keys to select a quadrant, then Enter or Space to toggle it. ${states.join(", ")}.`,
  );
}

function toggleQuadrant(index) {
  enabledVoices[index] = !enabledVoices[index];
  drawFrame();
  updateAudio(frameIndex);
  updateGridLabel();
  status.textContent = `${voiceName(voices[index])} ${enabledVoices[index] ? "on" : "off"}`;
}

function updateWaveformButton(index) {
  const button = waveformButtons[index];
  const waveform = waveforms[index];
  button.textContent = `${voiceName(voices[index])} · ${
    waveform === "sine" ? "Sine" : "Sawtooth"
  }`;
  button.setAttribute("aria-pressed", String(waveform === "sine"));
}

function toggleWaveform(index) {
  waveforms[index] = waveforms[index] === "sine" ? "sawtooth" : "sine";
  const audioVoice = audioVoices[index];
  if (audioVoice) {
    audioVoice.oscillator.type = waveforms[index];
    audioVoice.companion.type = waveforms[index];
  }
  updateWaveformButton(index);
  status.textContent = `${voices[index].quadrant} · ${voiceName(voices[index])}: ${waveforms[index]}`;
}

function updatePitch(index) {
  const voice = voices[index];
  voice.frequency = noteFrequency(voice.note, voice.octave);
  updateWaveformButton(index);
  updateGridLabel();
  updateAudio(frameIndex);
  status.textContent = `${voice.quadrant} · ${voiceName(voice)} selected`;
}

function updatePlaybackSpeed() {
  playbackRate = Number(speedSlider.value);
  frameDurationSeconds = frameCount
    ? datasetDurationMs / 1000 / frameCount / playbackRate
    : datasetDurationMs / 1000 / 11400 / playbackRate;
  speedValue.value = `${playbackRate.toFixed(2)}×`;
  if (playing) {
    window.clearInterval(playbackTimer);
    playbackTimer = window.setInterval(
      advanceFrame,
      datasetDurationMs / frameCount / playbackRate,
    );
  }
}

function quadrantAt(event) {
  const bounds = canvas.getBoundingClientRect();
  const x = (event.clientX - bounds.left) / bounds.width;
  const y = (event.clientY - bounds.top) / bounds.height;
  if (x < 0 || x > 1 || y < 0 || y > 1) return -1;
  const screenSlot = (y < 0.5 ? 0 : 2) + (x < 0.5 ? 0 : 1);
  return screenQuadrants[screenSlot];
}

function createAudio() {
  audioContext = new AudioContext();
  const compressor = audioContext.createDynamicsCompressor();
  compressor.threshold.value = -12;
  compressor.knee.value = 6;
  compressor.ratio.value = 8;
  compressor.attack.value = 0.003;
  compressor.release.value = 0.15;
  compressor.connect(audioContext.destination);
  audioVoices = voices.map((voice, index) => {
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    const companion = audioContext.createOscillator();
    const companionGain = audioContext.createGain();
    const panner = audioContext.createPanner();
    oscillator.type = waveforms[index];
    companion.type = waveforms[index];
    oscillator.frequency.value = voice.frequency;
    companion.frequency.value = voice.frequency;
    panner.panningModel = "HRTF";
    panner.distanceModel = "inverse";
    panner.refDistance = 1;
    panner.maxDistance = 1;
    panner.rolloffFactor = 0;
    panner.positionX.value = voice.x;
    panner.positionZ.value = voice.z;
    gain.gain.value = 0;
    companionGain.gain.value = 0;
    oscillator.connect(gain).connect(panner);
    companion.connect(companionGain).connect(panner);
    panner.connect(compressor);
    oscillator.start();
    companion.start();
    return {
      oscillator,
      gain,
      companion,
      companionGain,
      upperActivity: 0,
      lowerActivity: 0,
      intensity: 0,
    };
  });
  updateAudio(frameIndex);
}

function advanceFrame() {
  frameIndex = (frameIndex + 1) % frameCount;
  drawFrame();
  updateAudio(frameIndex);
  status.textContent = `Frame ${frameIndex + 1} of ${frameCount.toLocaleString()}`;
}

async function startPlayback() {
  if (playing) return;
  errorMessage.hidden = true;
  playButton.disabled = true;
  try {
    if (!audioContext) createAudio();
    await audioContext.resume();
    playing = true;
    updateAudio(frameIndex);
    playbackTimer = window.setInterval(advanceFrame, datasetDurationMs / frameCount / playbackRate);
    stopButton.disabled = false;
    status.textContent = `Playing · frame ${frameIndex + 1} of ${frameCount.toLocaleString()}`;
  } catch (error) {
    stopPlayback();
    showError(error instanceof Error ? error.message : String(error));
  } finally {
    playButton.disabled = false;
  }
}

function stopPlayback() {
  if (playbackTimer !== undefined) {
    window.clearInterval(playbackTimer);
    playbackTimer = undefined;
  }
  playing = false;
  if (audioContext && audioVoices.length) {
    const now = audioContext.currentTime;
    for (const { gain, companionGain } of audioVoices) {
      gain.gain.cancelScheduledValues(now);
      gain.gain.setTargetAtTime(0, now, 0.035);
      companionGain.gain.cancelScheduledValues(now);
      companionGain.gain.setTargetAtTime(0, now, 0.035);
    }
  }
  stopButton.disabled = true;
  playButton.disabled = !samples;
  if (samples && !errorMessage.hidden) return;
  if (samples) status.textContent = `Stopped · frame ${frameIndex + 1} of ${frameCount.toLocaleString()}`;
}

function loadSamples(buffer, metadata) {
  if (buffer.byteLength !== metadata.byteLength) {
    throw new Error(
      `Binary data size mismatch: expected ${metadata.byteLength} bytes, got ${buffer.byteLength}.`,
    );
  }
  if (buffer.byteLength % Float32Array.BYTES_PER_ELEMENT !== 0) {
    throw new Error("Dataset is not aligned to float32 samples.");
  }
  if (littleEndian) return new Float32Array(buffer);
  const view = new DataView(buffer);
  const result = new Float32Array(buffer.byteLength / Float32Array.BYTES_PER_ELEMENT);
  for (let index = 0; index < result.length; index += 1) {
    result[index] = view.getFloat32(index * Float32Array.BYTES_PER_ELEMENT, true);
  }
  return result;
}

async function initialize() {
  try {
    const manifestResponse = await fetch("data/manifest.json");
    if (!manifestResponse.ok) {
      throw new Error(`Could not load data/manifest.json (HTTP ${manifestResponse.status}).`);
    }
    const manifest = await manifestResponse.json();
    const metadata = manifest.datasets?.find((entry) => entry.id === datasetId);
    if (!metadata) throw new Error("The 10-minute dataset is missing from the manifest.");
    if (metadata.shape?.length !== 3 || metadata.shape[1] !== gridSize || metadata.shape[2] !== gridSize) {
      throw new Error(`Expected [frames, ${gridSize}, ${gridSize}] data.`);
    }
    const response = await fetch(metadata.dataFile);
    if (!response.ok) {
      throw new Error(`Could not load ${metadata.dataFile} (HTTP ${response.status}).`);
    }
    const nextSamples = loadSamples(await response.arrayBuffer(), metadata);
    frameCount = metadata.shape[0];
    if (nextSamples.length !== frameCount * gridSize * gridSize) {
      throw new Error("Sample count does not match the dataset manifest.");
    }
    samples = nextSamples;
    frameDurationSeconds = datasetDurationMs / 1000 / frameCount / playbackRate;
    percentile1 = metadata.percentile1;
    percentile99 = metadata.percentile99;
    updateGridLabel();
    drawFrame();
    playButton.disabled = false;
    status.textContent = `${frameCount.toLocaleString()} frames · 16 × 16 grid`;
  } catch (error) {
    showError(error instanceof Error ? error.message : String(error));
  }
}

playButton.addEventListener("click", startPlayback);
stopButton.addEventListener("click", stopPlayback);
for (const button of waveformButtons) {
  const index = Number(button.dataset.voice);
  button.addEventListener("click", () => toggleWaveform(index));
}
for (const select of noteSelects) {
  select.addEventListener("change", () => {
    const index = Number(select.dataset.voice);
    voices[index].note = select.value;
    updatePitch(index);
  });
}
for (const select of octaveSelects) {
  select.addEventListener("change", () => {
    const index = Number(select.dataset.voice);
    voices[index].octave = Number(select.value);
    updatePitch(index);
  });
}
speedSlider.addEventListener("input", updatePlaybackSpeed);
canvas.addEventListener("pointermove", (event) => {
  const quadrant = quadrantAt(event);
  if (hoveredQuadrant === quadrant) return;
  hoveredQuadrant = quadrant;
  drawFrame();
});
canvas.addEventListener("pointerleave", () => {
  hoveredQuadrant = -1;
  drawFrame();
});
canvas.addEventListener("click", (event) => {
  const quadrant = quadrantAt(event);
  if (quadrant >= 0) toggleQuadrant(quadrant);
});
canvas.addEventListener("focus", () => {
  keyboardFocused = true;
  drawFrame();
});
canvas.addEventListener("blur", () => {
  keyboardFocused = false;
  drawFrame();
});
canvas.addEventListener("keydown", (event) => {
  const screenSlot = screenQuadrants.indexOf(focusedQuadrant);
  let column = screenSlot % 2;
  let row = Math.floor(screenSlot / 2);
  if (event.key === "ArrowLeft") column = Math.max(0, column - 1);
  else if (event.key === "ArrowRight") column = Math.min(1, column + 1);
  else if (event.key === "ArrowUp") row = Math.max(0, row - 1);
  else if (event.key === "ArrowDown") row = Math.min(1, row + 1);
  else if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    toggleQuadrant(focusedQuadrant);
    return;
  } else {
    return;
  }
  event.preventDefault();
  focusedQuadrant = screenQuadrants[row * 2 + column];
  drawFrame();
});
window.addEventListener("resize", drawFrame);
window.addEventListener("pagehide", stopPlayback);
initialize();
