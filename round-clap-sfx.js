(function (global) {
  "use strict";

  var STORAGE_KEY = "roundClapSfxPreset";
  var MIGRATION_KEY = "roundClapCheerConfirm004";
  var DEFAULT_ID = "clap-cheer";
  var SYNTH_ID = "clap-synth";
  var NONE_ID = "clap-none";
  var GAIN = 1.35;

  var FILES = [
    {
      id: "clap-well-done",
      name: "박수 (Well Done)",
      desc: "OpenGameArt CC0 · qubodup",
      src: "sounds/clap/well-done-clap.ogg"
    },
    {
      id: "clap-applause",
      name: "박수 (관객)",
      desc: "CC0 · jinglescript / Stable Audio 세트",
      src: "sounds/clap/applause-crowd.wav"
    },
    {
      id: "clap-cheer",
      name: "짧은 환호",
      desc: "Kenney Interface CC0 · confirmation_004",
      src: "sounds/match-ok/confirmation_004.wav"
    },
    {
      id: "clap-fanfare",
      name: "짧은 팡파레",
      desc: "Kenney Interface CC0 · maximize_003",
      src: "sounds/clap/fanfare-maximize.wav"
    },
    {
      id: SYNTH_ID,
      name: "합성 박수 (예전)",
      desc: "Web Audio 노이즈 연속",
      src: ""
    },
    {
      id: NONE_ID,
      name: "박수 없음",
      desc: "폭죽만",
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
      if (localStorage.getItem(MIGRATION_KEY) !== "1") {
        localStorage.setItem(STORAGE_KEY, DEFAULT_ID);
        localStorage.setItem(MIGRATION_KEY, "1");
        return DEFAULT_ID;
      }
      var v = localStorage.getItem(STORAGE_KEY);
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
    a.volume = Math.min(1, GAIN * 0.78);
    try {
      a.currentTime = 0;
    } catch (e) {}
    var p = a.play();
    if (p && p.catch) p.catch(function () {});
  }

  function playFile(meta) {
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

  function playSynth(sharedAudioCtx) {
    var ctx = sharedAudioCtx || ensureCtx();
    if (!ctx || !global.playClapSynth) return;
    global.playClapSynth(ctx);
  }

  function play(sharedAudioCtx) {
    if (global.GameMute && global.GameMute.isMuted()) return;
    var id = getPreset();
    if (id === NONE_ID) return;
    if (id === SYNTH_ID) {
      playSynth(sharedAudioCtx);
      return;
    }
    var meta = getMeta(id);
    if (!meta || !meta.src) return;
    playFile(meta);
  }

  global.RoundClapSfx = {
    FILES: FILES,
    FILE_IDS: FILE_IDS,
    DEFAULT_ID: DEFAULT_ID,
    SYNTH_ID: SYNTH_ID,
    getPreset: getPreset,
    setPreset: setPreset,
    labelForPreset: labelForPreset,
    play: play
  };
})(typeof window !== "undefined" ? window : globalThis);