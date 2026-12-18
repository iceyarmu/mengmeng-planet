// Procedural Web Audio Synthesizer for Mega Theme Park (zero external audio files).
// Covers coaster chain lift & wind rush, canyon river roar & splashdown, oceanarium underwater chime & bubbles,
// classic rides, footsteps, and celebrations — synced with world-save.js mute state.

export function createParkSound() {
  let ctx = null, master = null, noiseBuf = null
  let windNode = null, windFilter = null, windGain = null
  let riverNode = null, riverFilter = null, riverGain = null
  let muted = false, paused = false
  let chainTimer = 0, bubbleTimer = 0, stepTimer = 0

  function fade() {
    if (!ctx || !master) return
    const now = ctx.currentTime
    master.gain.cancelScheduledValues(now)
    master.gain.setTargetAtTime(muted || paused ? 0 : 0.78, now, 0.04)
  }

  function unlock() {
    if (muted) return
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return
    try {
      if (!ctx) {
        ctx = new AC()
        master = ctx.createGain()
        master.gain.value = 0
        master.connect(ctx.destination)

        const len = ctx.sampleRate * 2
        noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate)
        const d = noiseBuf.getChannelData(0)
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1

        // Coaster wind rush loop
        windNode = ctx.createBufferSource()
        windNode.buffer = noiseBuf
        windNode.loop = true
        windFilter = ctx.createBiquadFilter()
        windFilter.type = 'bandpass'
        windFilter.frequency.value = 600
        windFilter.Q.value = 1.1
        windGain = ctx.createGain()
        windGain.gain.value = 0
        windNode.connect(windFilter).connect(windGain).connect(master)
        windNode.start()

        // Rafting canyon river ambient loop
        riverNode = ctx.createBufferSource()
        riverNode.buffer = noiseBuf
        riverNode.loop = true
        riverFilter = ctx.createBiquadFilter()
        riverFilter.type = 'lowpass'
        riverFilter.frequency.value = 780
        riverGain = ctx.createGain()
        riverGain.gain.value = 0
        riverNode.connect(riverFilter).connect(riverGain).connect(master)
        riverNode.start()

        fade()
      }
      if (ctx.state !== 'running') ctx.resume().catch(() => {})
    } catch {}
  }

  function setMuted(v) {
    muted = !!v
    fade()
    if (!muted) unlock()
  }

  function setPaused(v) {
    paused = !!v
    fade()
  }

  function tone(freq, dur = 0.24, vol = 0.075, type = 'sine', endFreq = freq * 1.35, delay = 0) {
    if (!ctx || muted || paused) return
    try {
      const start = ctx.currentTime + delay
      const osc = ctx.createOscillator()
      const g = ctx.createGain()
      osc.type = type
      osc.frequency.setValueAtTime(freq, start)
      if (endFreq && endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + dur * 0.72)
      }
      g.gain.setValueAtTime(0.0001, start)
      g.gain.linearRampToValueAtTime(vol, start + 0.014)
      g.gain.exponentialRampToValueAtTime(0.0001, start + dur)
      osc.connect(g).connect(master)
      osc.start(start)
      osc.stop(start + dur + 0.04)
    } catch {}
  }

  function noiseBurst(freq, dur, vol, Q = 1.0, delay = 0) {
    if (!ctx || !noiseBuf || muted || paused) return
    try {
      const start = ctx.currentTime + delay
      const src = ctx.createBufferSource()
      src.buffer = noiseBuf
      const f = ctx.createBiquadFilter()
      f.type = 'bandpass'
      f.frequency.value = freq
      f.Q.value = Q
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, start)
      g.gain.linearRampToValueAtTime(vol, start + Math.min(0.03, dur * 0.15))
      g.gain.exponentialRampToValueAtTime(0.0001, start + dur)
      src.connect(f).connect(g).connect(master)
      src.start(start, Math.random() * 1.2)
      src.stop(start + dur + 0.03)
    } catch {}
  }

  // Legacy-compatible beep sound(freq)
  function beep(frequency = 520) {
    tone(frequency, 0.26, 0.072, 'sine', frequency * 1.48)
  }

  function chainClick() {
    tone(190 + Math.random() * 25, 0.055, 0.045, 'square', 95)
    noiseBurst(1600, 0.04, 0.03, 2.5)
  }

  function splash(big = false) {
    noiseBurst(big ? 420 : 680, big ? 0.95 : 0.42, big ? 0.28 : 0.14, 0.65)
    noiseBurst(big ? 1600 : 1900, big ? 0.85 : 0.35, big ? 0.18 : 0.09, 0.9, 0.05)
    if (big) tone(240, 0.35, 0.07, 'triangle', 92)
  }

  function bubble() {
    const base = 360 + Math.random() * 340
    tone(base, 0.14, 0.032, 'sine', base * 1.85)
  }

  function auroraChime() {
    ;[523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((hz, i) => {
      tone(hz, 0.65, 0.055, 'sine', hz * 1.01, i * 0.09)
      tone(hz * 2, 0.38, 0.02, 'triangle', hz * 2, i * 0.09 + 0.02)
    })
  }

  function teleportWhoosh() {
    tone(320, 0.32, 0.06, 'sine', 960)
    tone(640, 0.28, 0.04, 'triangle', 1280, 0.06)
    noiseBurst(1200, 0.24, 0.06, 1.4)
  }

  function iceCreamJingle() {
    ;[659.25, 783.99, 1046.5, 880, 1046.5, 1318.5].forEach((hz, i) => {
      tone(hz, 0.24, 0.065, 'triangle', hz * 1.01, i * 0.085)
    })
  }

  function vendingDispense() {
    // Coin clink + mechanical drop + fizzy soda pop!
    tone(1480, 0.09, 0.06, 'sine', 1960, 0)
    tone(1860, 0.11, 0.055, 'sine', 2200, 0.07)
    tone(180, 0.14, 0.08, 'triangle', 92, 0.22)
    noiseBurst(2800, 0.38, 0.09, 1.2, 0.34)
    tone(784, 0.22, 0.05, 'sine', 1046.5, 0.44)
  }

  function stationBell() {
    tone(880, 0.42, 0.065, 'sine', 876, 0)
    tone(1760, 0.22, 0.025, 'triangle', 1756, 0)
    tone(880, 0.48, 0.06, 'sine', 876, 0.24)
  }

  function eatWarm() {
    tone(440, 0.18, 0.055, 'sine', 587, 0)
    tone(587, 0.22, 0.055, 'sine', 784, 0.11)
    noiseBurst(1100, 0.24, 0.045, 0.9, 0.05)
  }

  function footstep(run = false) {
    if (!ctx || muted || paused || stepTimer > 0) return
    stepTimer = run ? 0.22 : 0.31
    noiseBurst(1100 + Math.random() * 400, 0.06, run ? 0.045 : 0.028, 1.2)
    tone(125 + Math.random() * 25, 0.055, 0.02, 'triangle', 75)
  }

  function fireworkLaunch() {
    tone(420 + Math.random() * 140, 0.42, 0.036, 'sine', 1280 + Math.random() * 320)
    noiseBurst(2200, 0.36, 0.032, 2.2)
  }

  function fireworkBurst(isFinale = false) {
    noiseBurst(isFinale ? 260 : 340, isFinale ? 0.95 : 0.62, isFinale ? 0.22 : 0.14, 0.65)
    noiseBurst(1700 + Math.random() * 600, isFinale ? 0.72 : 0.46, isFinale ? 0.11 : 0.065, 1.4, 0.04)
    tone(isFinale ? 118 : 155, isFinale ? 0.42 : 0.24, isFinale ? 0.11 : 0.065, 'triangle', 48)
    if (isFinale) {
      ;[1318, 1568, 2093].forEach((hz, i) => tone(hz, 0.22, 0.024, 'sine', hz * 0.92, 0.08 + i * 0.06))
    }
  }

  function buggyBell() {
    tone(1174.66, 0.26, 0.065, 'sine', 1170, 0)
    tone(1567.98, 0.32, 0.065, 'sine', 1562, 0.13)
  }

  function raceBeep(isGo = false) {
    if (isGo) {
      tone(880, 0.38, 0.095, 'triangle', 1046.5, 0)
      tone(1318.5, 0.36, 0.075, 'sine', 1318.5, 0.04)
    } else {
      tone(523.25, 0.18, 0.075, 'triangle', 520, 0)
    }
  }

  function yachtHorn() {
    tone(220, 0.52, 0.08, 'sawtooth', 216, 0)
    tone(277.18, 0.52, 0.06, 'triangle', 274, 0.02)
  }

  function bump() {
    tone(145, 0.12, 0.055, 'triangle', 74)
    noiseBurst(520, 0.08, 0.045, 1.1)
  }

  function balloonVent() {
    noiseBurst(1400, 0.45, 0.065, 0.85)
    tone(480, 0.34, 0.04, 'sine', 290)
  }

  function rideFanfare() {
    ;[523.25, 659.25, 783.99, 1046.5].forEach((hz, i) => {
      tone(hz, 0.34, 0.065, 'triangle', hz * 1.01, i * 0.085)
    })
  }

  function update(dt, {
    coasterSpeed = 0,
    coasterLift = false,
    raftNear = 0,
    raftRapids = 0,
    insideAquarium = false
  } = {}) {
    stepTimer = Math.max(0, stepTimer - dt)
    if (!ctx || muted || paused) return
    const now = ctx.currentTime

    // Coaster wind rush scales with speed
    const windLvl = coasterSpeed > 6 ? Math.min(0.22, (coasterSpeed - 6) * 0.008) : 0
    windGain?.gain.setTargetAtTime(windLvl, now, 0.12)
    windFilter?.frequency.setTargetAtTime(360 + coasterSpeed * 38, now, 0.12)

    // Coaster chain lift clack
    if (coasterLift) {
      chainTimer -= dt
      if (chainTimer <= 0) {
        chainTimer = 0.22
        chainClick()
      }
    } else chainTimer = 0

    // Canyon river roar
    const riverLvl = Math.min(0.16, raftNear * 0.075 + raftRapids * 0.09)
    riverGain?.gain.setTargetAtTime(riverLvl, now, 0.22)
    riverFilter?.frequency.setTargetAtTime(480 + raftRapids * 950, now, 0.2)

    // Oceanarium ambient gentle underwater bubbles
    if (insideAquarium) {
      bubbleTimer -= dt
      if (bubbleTimer <= 0) {
        bubbleTimer = 1.6 + Math.random() * 2.4
        bubble()
      }
    }
  }

  return {
    unlock,
    setMuted,
    setPaused,
    beep,
    tone,
    splash,
    bubble,
    auroraChime,
    teleportWhoosh,
    iceCreamJingle,
    vendingDispense,
    stationBell,
    eatWarm,
    footstep,
    fireworkLaunch,
    fireworkBurst,
    buggyBell,
    raceBeep,
    yachtHorn,
    bump,
    balloonVent,
    rideFanfare,
    update
  }
}
