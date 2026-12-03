(function (global) {
  "use strict";

  var STORAGE_KEY = "flipSfxPreset";
  var DEFAULT_PRESET = "snap";
  var PRESET_IDS = ["current", "paper", "thick", "snap", "soft"];

  var PRESETS = [
    { id: "current", name: "현재", desc: "기존 짧은 밴디패스 노이즈 (비교용)" },
    { id: "paper", name: "종이 카드", desc: "가벼운 스치는 소리 + 짧은 고역→저역 스윕" },
    { id: "thick", name: "두꺼운 카드", desc: "짧은 저역 툭 + 중역 마찰 노이즈" },
    { id: "snap", name: "플라스틱 스냅", desc: "날카로운 짧은 찰칵 + 얇은 고역" },
    { id: "soft", name: "부드러운 넘김", desc: "긴 감쇠, 낮은 볼륨, 완만한 스윕" }
  ];

  function getPreset() {
    try {
      var v = localStorage.getItem(STORAGE_KEY);
      if (v && PRESET_IDS.indexOf(v) !== -1) return v;
    } catch (e) {}
    return DEFAULT_PRESET;
  }

  function setPreset(id) {
    if (PRESET_IDS.indexOf(id) === -1) return false;
    try {
      localStorage.setItem(STORAGE_KEY, id);
      return true;
    } catch (e) {
      return false;
    }
  }

  function noiseBuffer(ctx, durationMs, peak) {
    var len = Math.max(1, Math.floor((ctx.sampleRate * durationMs) / 1000));
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * peak;
    return buf;
  }

  function gainEnvelope(g, ctx, t, totalSec, peak, attackRatio, holdRatio) {
    var attack = Math.max(0.001, totalSec * (attackRatio != null ? attackRatio : 0.12));
    var holdEnd = totalSec * (holdRatio != null ? holdRatio : 0.55);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + attack);
    if (holdEnd > attack) {
      g.gain.setValueAtTime(peak * 0.65, t + holdEnd);
    }
    g.gain.exponentialRampToValueAtTime(0.0001, t + totalSec);
  }

  function playBandpassNoise(ctx, dest, ms, freq, Q, noisePeak, master, attackRatio) {
    var dur = ms / 1000;
    var src = ctx.createBufferSource();
    src.buffer = noiseBuffer(ctx, ms, noisePeak);
    var bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = freq;
    bp.Q.value = Q != null ? Q : 1.2;
    var g = ctx.createGain();
    gainEnvelope(g, ctx, ctx.currentTime, dur, master != null ? master : 0.32, attackRatio);
    src.connect(bp);
    bp.connect(g);
    g.connect(dest);
    src.start();
    src.stop(ctx.currentTime + dur + 0.02);
  }

  function playSweepNoise(ctx, dest, ms, fStart, fEnd, Q, noisePeak, master) {
    var t = ctx.currentTime;
    var dur = ms / 1000;
    var src = ctx.createBufferSource();
    src.buffer = noiseBuffer(ctx, ms, noisePeak);
    var bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.Q.value = Q != null ? Q : 1.4;
    bp.frequency.setValueAtTime(Math.max(80, fStart), t);
    bp.frequency.exponentialRampToValueAtTime(Math.max(80, fEnd), t + dur * 0.92);
    var g = ctx.createGain();
    gainEnvelope(g, ctx, t, dur, master != null ? master : 0.3, 0.08);
    src.connect(bp);
    bp.connect(g);
    g.connect(dest);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  function playSineThump(ctx, dest, hz, ms, master) {
    var t = ctx.currentTime;
    var dur = ms / 1000;
    var osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.value = hz;
    var g = ctx.createGain();
    gainEnvelope(g, ctx, t, dur, master != null ? master : 0.22, 0.06, 0.35);
    osc.connect(g);
    g.connect(dest);
    osc.start(t);
    osc.stop(t + dur + 0.01);
  }

  function playClick(ctx, dest, master) {
    var t = ctx.currentTime;
    var len = Math.max(2, Math.floor(ctx.sampleRate * 0.003));
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var d = buf.getChannelData(0);
    d[0] = 1;
    for (var i = 1; i < len; i++) d[i] = 0;
    var src = ctx.createBufferSource();
    src.buffer = buf;
    var bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 4200;
    bp.Q.value = 6;
    var g = ctx.createGain();
    g.gain.setValueAtTime(master != null ? master : 0.12, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.012);
    src.connect(bp);
    bp.connect(g);
    g.connect(dest);
    src.start(t);
    src.stop(t + 0.02);
  }

  function presetCurrent(ctx, dest, toFront) {
    playBandpassNoise(ctx, dest, 70, toFront ? 2600 : 1900, 1.2, 0.5, 0.35);
  }

  function presetPaper(ctx, dest, toFront) {
    var mul = toFront ? 1 : 0.88;
    playSweepNoise(
      ctx,
      dest,
      toFront ? 42 : 38,
      (toFront ? 3800 : 3200) * mul,
      (toFront ? 950 : 720) * mul,
      1.5,
      0.45,
      0.34
    );
    playBandpassNoise(ctx, dest, 18, toFront ? 5200 : 4100, 2.2, 0.35, 0.14, 0.04);
  }

  function presetThick(ctx, dest, toFront) {
    playSineThump(ctx, dest, toFront ? 105 : 88, 16, toFront ? 0.26 : 0.22);
    playBandpassNoise(ctx, dest, 44, toFront ? 1400 : 1100, 0.9, 0.42, toFront ? 0.3 : 0.26);
    playBandpassNoise(ctx, dest, 22, toFront ? 2800 : 2200, 1.6, 0.28, 0.12, 0.05);
  }

  function presetSnap(ctx, dest, toFront) {
    playClick(ctx, dest, toFront ? 0.14 : 0.11);
    playBandpassNoise(ctx, dest, 28, toFront ? 4800 : 3900, 7, 0.4, toFront ? 0.22 : 0.18, 0.02);
    playSweepNoise(ctx, dest, 24, toFront ? 3600 : 3000, 1200, 4, 0.3, 0.1);
  }

  function presetSoft(ctx, dest, toFront) {
    playSweepNoise(
      ctx,
      dest,
      92,
      toFront ? 2200 : 1800,
      toFront ? 600 : 480,
      0.7,
      0.38,
      toFront ? 0.22 : 0.18
    );
  }

  var runners = {
    current: presetCurrent,
    paper: presetPaper,
    thick: presetThick,
    snap: presetSnap,
    soft: presetSoft
  };

  var SYNTH_GAIN = 1.48;

  function play(ctx, toFront, presetId) {
    if (!ctx) return;
    var id = presetId || getPreset();
    var bus = ctx.createGain();
    bus.gain.value = SYNTH_GAIN;
    bus.connect(ctx.destination);
    if (runners[id]) runners[id](ctx, bus, !!toFront);
    else runners[DEFAULT_PRESET](ctx, bus, !!toFront);
  }

  global.FlipSfx = {
    PRESETS: PRESETS,
    PRESET_IDS: PRESET_IDS,
    DEFAULT_PRESET: DEFAULT_PRESET,
    getPreset: getPreset,
    setPreset: setPreset,
    play: play
  };
})(typeof window !== "undefined" ? window : globalThis);