// Procedural Web Audio Synthesizer for "蔚蓝秘境 · 奇幻海洋馆" (Standalone Indoor Aquarium).
// Pure Web Audio API (zero external audio files): ethereal bubbles, water splashes,
// dolphin chirps, aurora wind chimes, soft marble hall footsteps, and deep-sea ambience.

export function createAquariumSound() {
  let ctx = null
  let master = null
  let noiseBuf = null
  let ambNode = null
  let ambGain = null
  let muted = false
  let paused = false
  let stepTimer = 0
  let ambBubbleTimer = 1.4

  function fade() {
    if (!ctx || !master) return
    const now = ctx.currentTime
    master.gain.cancelScheduledValues(now)
    master.gain.setTargetAtTime(muted || paused ? 0 : 0.78, now, 0.05)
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

        // Reusable 2-second white noise buffer for splashes, ambience & footsteps
        const len = ctx.sampleRate * 2
        noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate)
        const data = noiseBuf.getChannelData(0)
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1

        // Subtle deep-sea filtered ambience murmur
        ambNode = ctx.createBufferSource()
        ambNode.buffer = noiseBuf
        ambNode.loop = true
        const ambFilter = ctx.createBiquadFilter()
        ambFilter.type = 'lowpass'
        ambFilter.frequency.value = 280
        ambFilter.Q.value = 0.7
        ambGain = ctx.createGain()
        ambGain.gain.value = 0.032
        ambNode.connect(ambFilter).connect(ambGain).connect(master)
        ambNode.start()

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

  function tone(freq, dur = 0.24, vol = 0.07, type = 'sine', endFreq = freq, delay = 0) {
    if (!ctx || muted || paused) return
    try {
      const start = ctx.currentTime + delay
      const osc = ctx.createOscillator()
      const g = ctx.createGain()
      osc.type = type
      osc.frequency.setValueAtTime(Math.max(20, freq), start)
      if (endFreq && endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + dur * 0.78)
      }
      g.gain.setValueAtTime(0.0001, start)
      g.gain.linearRampToValueAtTime(vol, start + Math.min(0.02, dur * 0.18))
      g.gain.exponentialRampToValueAtTime(0.0001, start + dur)
      osc.connect(g).connect(master)
      osc.start(start)
      osc.stop(start + dur + 0.04)
    } catch {}
  }

  function noiseBurst(freq, dur, vol, Q = 1.0, delay = 0, type = 'bandpass') {
    if (!ctx || !noiseBuf || muted || paused) return
    try {
      const start = ctx.currentTime + delay
      const src = ctx.createBufferSource()
      src.buffer = noiseBuf
      const f = ctx.createBiquadFilter()
      f.type = type
      f.frequency.value = freq
      f.Q.value = Q
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, start)
      g.gain.linearRampToValueAtTime(vol, start + Math.min(0.03, dur * 0.16))
      g.gain.exponentialRampToValueAtTime(0.0001, start + dur)
      src.connect(f).connect(g).connect(master)
      src.start(start, Math.random() * 1.1)
      src.stop(start + dur + 0.04)
    } catch {}
  }

  function beep(frequency = 560) {
    tone(frequency, 0.22, 0.068, 'sine', frequency * 1.42)
    tone(frequency * 1.5, 0.16, 0.028, 'triangle', frequency * 1.8, 0.04)
  }

  function bubble(count = 1) {
    if (!ctx || muted || paused) return
    const n = Math.max(1, Math.min(8, count))
    for (let i = 0; i < n; i++) {
      const base = 320 + Math.random() * 440
      const d = i * (0.055 + Math.random() * 0.05)
      tone(base, 0.15, 0.034, 'sine', base * (1.75 + Math.random() * 0.45), d)
    }
  }

  function splash(big = false) {
    if (!ctx || muted || paused) return
    noiseBurst(big ? 440 : 720, big ? 0.92 : 0.44, big ? 0.26 : 0.14, 0.65, 0, 'bandpass')
    noiseBurst(big ? 1800 : 2100, big ? 0.78 : 0.36, big ? 0.16 : 0.085, 0.85, 0.05, 'bandpass')
    if (big) {
      tone(220, 0.32, 0.075, 'triangle', 82, 0)
      bubble(4)
    } else {
      bubble(2)
    }
  }

  function dolphinChirp() {
    if (!ctx || muted || paused) return
    // Playful dolphin whistle-chirp with quick frequency bends + clicks
    try {
      const now = ctx.currentTime
      const osc = ctx.createOscillator()
      const g = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(1650, now)
      osc.frequency.exponentialRampToValueAtTime(3400, now + 0.09)
      osc.frequency.exponentialRampToValueAtTime(2100, now + 0.17)
      osc.frequency.exponentialRampToValueAtTime(3950, now + 0.28)
      osc.frequency.exponentialRampToValueAtTime(2500, now + 0.38)
      g.gain.setValueAtTime(0.0001, now)
      g.gain.linearRampToValueAtTime(0.085, now + 0.025)
      g.gain.exponentialRampToValueAtTime(0.045, now + 0.2)
      g.gain.linearRampToValueAtTime(0.075, now + 0.27)
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.42)
      osc.connect(g).connect(master)
      osc.start(now)
      osc.stop(now + 0.46)
    } catch {}
    // Second cheerful harmonic echo
    tone(2400, 0.18, 0.04, 'triangle', 3600, 0.16)
    tone(1900, 0.12, 0.032, 'sine', 2900, 0.36)
  }

  function auroraChime() {
    if (!ctx || muted || paused) return
    // Ethereal luminous deep-sea pentatonic wind chimes
    const notes = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.51, 1567.98]
    notes.forEach((hz, i) => {
      const delay = i * 0.085
      tone(hz, 0.78, 0.052, 'sine', hz * 1.008, delay)
      tone(hz * 2, 0.45, 0.018, 'triangle', hz * 2.01, delay + 0.02)
    })
    bubble(5)
  }

  function footstep(run = false) {
    if (!ctx || muted || paused || stepTimer > 0) return
    stepTimer = run ? 0.22 : 0.32
    // Soft glossy aquarium gallery floor tap
    noiseBurst(1250 + Math.random() * 350, 0.055, run ? 0.038 : 0.024, 1.35)
    tone(145 + Math.random() * 30, 0.06, 0.018, 'triangle', 88)
  }

  function update(dt) {
    stepTimer = Math.max(0, stepTimer - dt)
    if (!ctx || muted || paused) return
    ambBubbleTimer -= dt
    if (ambBubbleTimer <= 0) {
      ambBubbleTimer = 2.0 + Math.random() * 2.8
      bubble(Math.random() < 0.35 ? 2 : 1)
    }
  }

  return {
    unlock,
    setMuted,
    setPaused,
    beep,
    bubble,
    splash,
    dolphinChirp,
    auroraChime,
    footstep,
    update
  }
}
