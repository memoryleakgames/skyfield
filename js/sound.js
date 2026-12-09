// Sound, all synthesized. Short and soft, like the art: thumps, bells and glass, no crowd. Mute is remembered.
(function () {
  "use strict";
  let ac = null, out = null, noise = null, wind = null, muted = false;
  try { muted = (localStorage.getItem("skyfield-mute") ?? localStorage.getItem("endless-overtime-mute")) === "1"; } catch (e) { /* private mode */ }
  function unlock() {
    if (muted) return;
    try {
      if (!ac) {
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
        try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) { /* older Safari */ }
        ac = new AC(); out = ac.createGain(); out.gain.value = 0.7; out.connect(ac.destination);
        noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (ac.state !== "running") ac.resume().catch(() => {});
    } catch (e) { ac = null; }
  }
  const ok = () => ac && !muted && ac.state === "running";
  function tone(f0, f1, dur, vol, type, at) { const t = ac.currentTime + (at || 0), o = ac.createOscillator(), g = ac.createGain(); o.type = type || "sine"; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.02); }
  function hiss(f, q, dur, vol, at, attack) { const t = ac.currentTime + (at || 0), s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; b.type = "bandpass"; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + (attack || 0.006)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + dur + 0.05); }
  // Tuned to the floating islands (polish pass, 9 Dec 2026): soft and glassy, no crowd. Hits ring like a small bell,
  // impacts on blocks are a low thump with an energy zing, glass and rims ping.
  const bell = (f, vol, at, dur) => { tone(f, f * 0.998, dur || 1.1, vol, "sine", at); tone(f * 2.01, f * 2, (dur || 1.1) * 0.5, vol * 0.25, "sine", at); };
  const zing = (v, at) => tone(500, 2600, 0.16, 0.07 * Math.min(1, v + 0.4), "triangle", at);
  const SOUNDS = {
    kick(v) { tone(150, 55, 0.16, 0.45 * (0.5 + v), "sine"); hiss(1500, 1.2, 0.05, 0.16 * (0.5 + v)); },
    punt(v) { tone(130, 50, 0.18, 0.45 * (0.5 + v), "sine"); hiss(1200, 1, 0.06, 0.2 * (0.5 + v)); },
    ground(v) { tone(240, 130, 0.07, 0.16 * Math.min(1, v), "triangle"); hiss(2600, 2, 0.03, 0.05 * Math.min(1, v)); },
    thump(v) { tone(110, 50, 0.2, 0.38 * Math.min(1, v + 0.4), "sine"); zing(v, 0.01); },
    glove(v) { tone(150, 70, 0.16, 0.34, "sine"); zing(v, 0.01); },
    net(v) { hiss(3000, 0.6, 0.4, 0.14 * Math.min(1, v + 0.3), 0, 0.03); },
    post(v) { bell(880, 0.16 * Math.min(1, v + 0.3), 0, 0.6); },
    rim(v) { bell(660, 0.15 * Math.min(1, v + 0.3), 0, 0.45); tone(1990, 1980, 0.12, 0.04, "sine"); },
    glass(v) { bell(1568, 0.12 * Math.min(1, v + 0.3), 0, 0.5); bell(2349, 0.05, 0.02, 0.35); },
    doink() { bell(620, 0.24, 0, 0.8); },
    // a hit: a rising bell arpeggio over a soft shimmer
    cheer() { [523, 659, 784, 1047].forEach((f, i) => bell(f, 0.13, i * 0.075)); hiss(6500, 0.8, 1.1, 0.035, 0.05, 0.2); },
    bonus() { [1319, 1568].forEach((f, i) => bell(f, 0.08, 0.34 + i * 0.07, 0.9)); },
    // a miss: two soft falling notes
    aww() { tone(392, 388, 0.32, 0.09, "triangle"); tone(311, 300, 0.5, 0.09, "triangle", 0.2); },
    swap() { hiss(900, 0.7, 0.7, 0.06, 0, 0.3); },
    whistle() { tone(2300, 2250, 0.18, 0.08, "sine"); tone(2300, 2280, 0.3, 0.08, "sine", 0.22); },
    click() { tone(900, 700, 0.04, 0.06, "square"); },
    over() { tone(392, 392, 0.25, 0.1, "triangle"); tone(330, 330, 0.25, 0.1, "triangle", 0.22); tone(262, 250, 0.5, 0.1, "triangle", 0.44); }
  };
  function play(n, v) { if (!ok() || !SOUNDS[n]) return; try { SOUNDS[n](v === undefined ? 1 : v); } catch (e) { /* never break the game for a sound */ } }
  // A quiet bed of wind, louder with the mph
  function setWind(mph) {
    if (!ok()) return;
    if (!wind) { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; b.type = "lowpass"; b.frequency.value = 500; g.gain.value = 0; s.connect(b); b.connect(g); g.connect(out); s.start(); wind = { g, b }; }
    const a = Math.min(0.09, Math.abs(mph) * 0.004); wind.g.gain.setTargetAtTime(a, ac.currentTime, 0.4); wind.b.frequency.setTargetAtTime(350 + Math.abs(mph) * 18, ac.currentTime, 0.4);
  }
  function mute(m) { muted = m; try { localStorage.setItem("skyfield-mute", m ? "1" : "0"); } catch (e) { /* fine */ } if (ac) (m ? ac.suspend() : ac.resume()).catch(() => {}); if (!m) unlock(); }
  document.addEventListener("visibilitychange", () => { if (ac) (document.hidden || muted ? ac.suspend() : ac.resume()).catch(() => {}); });
  EO.SND = { unlock, play, setWind, mute, get muted() { return muted; } };
})();
