(function (global) {
  "use strict";

  var DEFAULT_ID = "file-book-page-turn";
  var FILE_GAIN = 1.48;

  var FILES = [
    {
      id: "file-book-page-turn",
      name: "책 페이지 넘김",
      desc: "Kenney RPG Audio CC0 · page-turn (jinglescript mirror)",
      src: "sounds/flip/book-page-turn.wav"
    },
    {
      id: "file-book-flip-1",
      name: "책 장 넘김 (짧음)",
      desc: "Kenney RPG Audio CC0 · bookFlip2",
      src: "sounds/flip/book-flip-1.wav"
    },
    {
      id: "file-book-place",
      name: "책 올려놓기",
      desc: "Kenney RPG Audio CC0 · bookPlace1",
      src: "sounds/flip/book-place-1.wav"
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

  function playHtmlFallback(meta, toFront) {
    var a = htmlPool[meta.src];
    if (!a) {
      a = new Audio(meta.src);
      htmlPool[meta.src] = a;
    }
    a.volume = Math.min(1, (toFront ? 1 : 0.9) * FILE_GAIN * 0.72);
    a.playbackRate = toFront ? 1 : 0.92;
    try {
      a.currentTime = 0;
    } catch (e) {}
    var p = a.play();
    if (p && p.catch) p.catch(function () {});
  }

  function play(id, toFront) {
    var meta = getMeta(id);
    if (!meta) return;
    var ctx = ensureCtx();
    if (!ctx) {
      playHtmlFallback(meta, toFront);
      return;
    }
    loadBuffer(meta.src)
      .then(function (buf) {
        var src = ctx.createBufferSource();
        src.buffer = buf;
        src.playbackRate.value = toFront ? 1 : 0.92;
        var g = ctx.createGain();
        g.gain.value = (toFront ? 1 : 0.88) * FILE_GAIN;
        src.connect(g);
        g.connect(ctx.destination);
        src.start(0);
      })
      .catch(function () {
        playHtmlFallback(meta, toFront);
      });
  }

  global.FlipSfxFiles = {
    FILES: FILES,
    FILE_IDS: FILE_IDS,
    DEFAULT_ID: DEFAULT_ID,
    play: play,
    getMeta: getMeta
  };
})(typeof window !== "undefined" ? window : globalThis);