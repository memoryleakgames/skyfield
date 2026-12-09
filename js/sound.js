// Sound, all synthesized. Short and soft, like the art: a thump, a net, a doink, a small crowd. Mute is remembered.
(function () {
  "use strict";
  let ac = null, out = null, noise = null, wind = null, muted = false;
  try { muted = localStorage.getItem("endless-overtime-mute") === "1"; } catch (e) { /* private mode */ }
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
  const SOUNDS = {
    kick(v) { tone(150, 55, 0.16, 0.5 * (0.5 + v), "sine"); hiss(1800, 1.2, 0.05, 0.25 * (0.5 + v)); },
    punt(v) { tone(130, 50, 0.18, 0.5 * (0.5 + v), "sine"); hiss(1400, 1, 0.06, 0.3 * (0.5 + v)); },
    ground(v) { tone(95, 50, 0.12, 0.25 * Math.min(1, v), "sine"); },
    thump(v) { tone(120, 60, 0.14, 0.4 * Math.min(1, v + 0.4), "sine"); hiss(700, 1.5, 0.08, 0.15); },
    glove(v) { hiss(2200, 0.8, 0.06, 0.35); tone(180, 90, 0.08, 0.3, "sine"); },
    net(v) { hiss(3200, 0.6, 0.45, 0.22 * Math.min(1, v + 0.3), 0, 0.03); },
    post(v) { tone(880, 860, 0.6, 0.22 * Math.min(1, v + 0.3), "triangle"); tone(1320, 1300, 0.4, 0.08, "sine"); },
    doink() { tone(620, 600, 0.7, 0.28, "triangle"); tone(930, 910, 0.5, 0.1, "sine"); },
    cheer() { hiss(1100, 0.5, 1.6, 0.18, 0, 0.25); hiss(2400, 0.7, 1.3, 0.08, 0.05, 0.3); for (let i = 0; i < 6; i++) hiss(1600 + Math.random() * 1200, 6, 0.12, 0.06, 0.1 + Math.random() * 1); },
    aww() { const t = ac.currentTime, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; b.type = "bandpass"; b.Q.value = 3; b.frequency.setValueAtTime(900, t); b.frequency.exponentialRampToValueAtTime(380, t + 1.1); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + 0.2); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2); s.connect(b); b.connect(g); g.connect(out); s.start(t); s.stop(t + 1.3); },
    whistle() { tone(2300, 2250, 0.18, 0.1, "sine"); tone(2300, 2280, 0.3, 0.1, "sine", 0.22); },
    click() { tone(900, 700, 0.04, 0.08, "square"); },
    over() { tone(392, 392, 0.25, 0.12, "triangle"); tone(330, 330, 0.25, 0.12, "triangle", 0.22); tone(262, 250, 0.5, 0.12, "triangle", 0.44); }
  };
  function play(n, v) { if (!ok() || !SOUNDS[n]) return; try { SOUNDS[n](v === undefined ? 1 : v); } catch (e) { /* never break the game for a sound */ } }
  // A quiet bed of wind, louder with the mph
  function setWind(mph) {
    if (!ok()) return;
    if (!wind) { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; b.type = "lowpass"; b.frequency.value = 500; g.gain.value = 0; s.connect(b); b.connect(g); g.connect(out); s.start(); wind = { g, b }; }
    const a = Math.min(0.09, Math.abs(mph) * 0.004); wind.g.gain.setTargetAtTime(a, ac.currentTime, 0.4); wind.b.frequency.setTargetAtTime(350 + Math.abs(mph) * 18, ac.currentTime, 0.4);
  }
  function mute(m) { muted = m; try { localStorage.setItem("endless-overtime-mute", m ? "1" : "0"); } catch (e) { /* fine */ } if (ac) (m ? ac.suspend() : ac.resume()).catch(() => {}); if (!m) unlock(); }
  document.addEventListener("visibilitychange", () => { if (ac) (document.hidden || muted ? ac.suspend() : ac.resume()).catch(() => {}); });
  EO.SND = { unlock, play, setWind, mute, get muted() { return muted; } };
})();
