(function (global) {
  "use strict";

  var STORAGE_KEY = "flipSfxPreset";

  function allIds() {
    var ids = global.FlipSfx ? global.FlipSfx.PRESET_IDS.slice() : [];
    if (global.FlipSfxFiles) {
      ids = ids.concat(global.FlipSfxFiles.FILE_IDS);
    }
    return ids;
  }

  function getPreset() {
    try {
      var v = localStorage.getItem(STORAGE_KEY);
      if (v && allIds().indexOf(v) !== -1) return v;
    } catch (e) {}
    if (global.FlipSfxFiles && global.FlipSfxFiles.DEFAULT_ID) {
      return global.FlipSfxFiles.DEFAULT_ID;
    }
    return global.FlipSfx ? global.FlipSfx.DEFAULT_PRESET : "snap";
  }

  function setPreset(id) {
    if (allIds().indexOf(id) === -1) return false;
    try {
      localStorage.setItem(STORAGE_KEY, id);
      return true;
    } catch (e) {
      return false;
    }
  }

  function isFilePreset(id) {
    return id && id.indexOf("file-") === 0;
  }

  function play(audioCtx, toFront, presetId) {
    if (global.GameMute && global.GameMute.isMuted()) return;
    var id = presetId || getPreset();
    if (isFilePreset(id)) {
      if (global.FlipSfxFiles) FlipSfxFiles.play(id, toFront);
      return;
    }
    if (audioCtx && global.FlipSfx) FlipSfx.play(audioCtx, toFront, id);
  }

  function labelForPreset(id) {
    if (isFilePreset(id) && global.FlipSfxFiles) {
      var m = FlipSfxFiles.getMeta(id);
      return m ? m.name + " (" + id + ")" : id;
    }
    if (global.FlipSfx) {
      var p = FlipSfx.PRESETS.filter(function (x) { return x.id === id; })[0];
      if (p) return p.name + " (" + id + ")";
    }
    return id;
  }

  global.FlipAudio = {
    getPreset: getPreset,
    setPreset: setPreset,
    play: play,
    allIds: allIds,
    labelForPreset: labelForPreset,
    isFilePreset: isFilePreset
  };
})(typeof window !== "undefined" ? window : globalThis);