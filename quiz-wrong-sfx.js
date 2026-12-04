(function (global) {
  "use strict";

  var STORAGE_KEY = "quizWrongSfxPreset";
  var DEFAULT_ID = "quiz-error-007";
  var GAIN = 0.95;
  var NONE_ID = "quiz-wrong-none";

  var FILES = [
    {
      id: "quiz-error-007",
      name: "짧은 저음 부저",
      desc: "Kenney Interface CC0 · error_007",
      src: "sounds/quiz-wrong/error_007.wav"
    },
    {
      id: NONE_ID,
      name: "소리 없음",
      desc: "",
      src: ""
    }
  ];

  var FILE_IDS = FILES.map(function (f) { return f.id; });
  var buffers = {};
  var audioCtx = null;
  var htmlPool = {};

  function getMeta(id) {
    for (var i = 0; i < FILES.length; i++) {
      if (FILES[i].id === id) return FILES[i];
    }
    return null;
  }

  function getPreset() {
    try {
      var v = localStorage.getItem(STORAGE_KEY);
      if (v === "quiz-error-001") {
        localStorage.setItem(STORAGE_KEY, DEFAULT_ID);
        return DEFAULT_ID;
      }
      if (v && FILE_IDS.indexOf(v) !== -1) return v;
    } catch (e) {}
    return DEFAULT_ID;
  }

  function setPreset(id) {
    if (FILE_IDS.indexOf(id) === -1) return false;
    try {
      localStorage.setItem(STORAGE_KEY, id);
      return true;
    } catch (e) {
      return false;
    }
  }

  function labelForPreset(id) {
    var m = getMeta(id);
    return m ? m.name + " (" + id + ")" : id;
  }

  function ensureCtx() {
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === "suspended") audioCtx.resume();
    } catch (e) {}
    return audioCtx;
  }

  function loadBuffer(src) {
    if (buffers[src]) return Promise.resolve(buffers[src]);
    return fetch(src)
      .then(function (r) {
        if (!r.ok) throw new Error("fetch");
        return r.arrayBuffer();
      })
      .then(function (ab) {
        var ctx = ensureCtx();
        if (!ctx) throw new Error("no ctx");
        return ctx.decodeAudioData(ab);
      })
      .then(function (buf) {
        buffers[src] = buf;
        return buf;
      });
  }

  function playHtmlFallback(meta) {
    var a = htmlPool[meta.src];
    if (!a) {
      a = new Audio(meta.src);
      htmlPool[meta.src] = a;
    }
    a.volume = Math.min(1, GAIN * 0.75);
    try {
      a.currentTime = 0;
    } catch (e) {}
    var p = a.play();
    if (p && p.catch) p.catch(function () {});
  }

  function play(presetId) {
    if (global.GameMute && global.GameMute.isMuted()) return;
    var id = presetId || getPreset();
    if (id === NONE_ID) return;
    var meta = getMeta(id);
    if (!meta || !meta.src) return;
    var ctx = ensureCtx();
    if (!ctx) {
      playHtmlFallback(meta);
      return;
    }
    loadBuffer(meta.src)
      .then(function (buf) {
        var src = ctx.createBufferSource();
        src.buffer = buf;
        var g = ctx.createGain();
        g.gain.value = GAIN;
        src.connect(g);
        g.connect(ctx.destination);
        src.start(0);
      })
      .catch(function () {
        playHtmlFallback(meta);
      });
  }

  global.QuizWrongSfx = {
    FILES: FILES,
    FILE_IDS: FILE_IDS,
    DEFAULT_ID: DEFAULT_ID,
    NONE_ID: NONE_ID,
    getPreset: getPreset,
    setPreset: setPreset,
    labelForPreset: labelForPreset,
    play: play
  };
})(typeof window !== "undefined" ? window : globalThis);