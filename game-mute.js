(function (global) {
  "use strict";

  var STORAGE_KEY = "gameMuted";

  function isMuted() {
    try {
      return localStorage.getItem(STORAGE_KEY) === "1";
    } catch (e) {
      return false;
    }
  }

  function setMuted(on) {
    try {
      localStorage.setItem(STORAGE_KEY, on ? "1" : "0");
    } catch (e) {}
    syncMuteButton();
  }

  function toggle() {
    setMuted(!isMuted());
  }

  function syncMuteButton() {
    var btn = document.getElementById("mute-btn");
    if (!btn) return;
    var on = isMuted();
    btn.setAttribute("aria-pressed", on ? "true" : "false");
    btn.textContent = on ? "🔇" : "🔊";
    btn.setAttribute("aria-label", on ? "음소거 해제" : "음소거");
    btn.classList.toggle("active", on);
  }

  function initMuteButton() {
    var btn = document.getElementById("mute-btn");
    if (!btn || btn._muteBound) return;
    btn._muteBound = true;
    syncMuteButton();
    btn.addEventListener("click", function () {
      toggle();
    });
  }

  global.GameMute = {
    isMuted: isMuted,
    setMuted: setMuted,
    toggle: toggle,
    initMuteButton: initMuteButton
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initMuteButton);
  } else {
    initMuteButton();
  }
})(typeof window !== "undefined" ? window : globalThis);