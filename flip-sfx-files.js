(function (global) {
  "use strict";

  var FILES = [
    {
      id: "file-oga-contact1",
      name: "카드 스침 (짧음)",
      desc: "OpenGameArt CC0 · BMacZero — contact1",
      src: "sounds/flip/oga-contact1.wav"
    },
    {
      id: "file-oga-contact2",
      name: "카드 스침 (중간)",
      desc: "OpenGameArt CC0 · BMacZero — contact2",
      src: "sounds/flip/oga-contact2.wav"
    },
    {
      id: "file-oga-cut",
      name: "카드 컷",
      desc: "OpenGameArt CC0 · BMacZero — cut",
      src: "sounds/flip/oga-cut.wav"
    },
    {
      id: "file-kenney-switch1",
      name: "스위치 1",
      desc: "Kenney UI Audio CC0 — switch1",
      src: "sounds/flip/kenney-switch1.wav"
    },
    {
      id: "file-kenney-switch2",
      name: "스위치 2",
      desc: "Kenney UI Audio CC0 — switch2",
      src: "sounds/flip/kenney-switch2.wav"
    },
    {
      id: "file-kenney-click1",
      name: "클릭 1",
      desc: "Kenney UI Audio CC0 — click1",
      src: "sounds/flip/kenney-click1.wav"
    }
  ];

  var FILE_IDS = FILES.map(function (f) { return f.id; });
  var pool = {};

  function getMeta(id) {
    for (var i = 0; i < FILES.length; i++) {
      if (FILES[i].id === id) return FILES[i];
    }
    return null;
  }

  function getAudio(src) {
    if (!pool[src]) pool[src] = new Audio(src);
    return pool[src];
  }

  function play(id, toFront) {
    var meta = getMeta(id);
    if (!meta) return;
    var a = getAudio(meta.src);
    a.volume = toFront ? 0.58 : 0.46;
    a.playbackRate = toFront ? 1 : 0.9;
    try {
      a.currentTime = 0;
    } catch (e) {}
    var p = a.play();
    if (p && p.catch) p.catch(function () {});
  }

  global.FlipSfxFiles = {
    FILES: FILES,
    FILE_IDS: FILE_IDS,
    play: play,
    getMeta: getMeta
  };
})(typeof window !== "undefined" ? window : globalThis);