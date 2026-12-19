import {getMuted} from './world-save.js'

// Cozy Animal-Crossing-style Web Audio plush voice synthesizer (zero external audio files).
// Each plush family member has a distinct vocal timbre, pitch range, and cadence.
const PROFILES=[
  // 0: 萌萌 - bright, warm, upbeat mid-high voice
  {base:430,range:115,type:'triangle',filter:1550,step:.085,vol:.052},
  // 1: 熊哥哥 - gentle, cozy baritone bear hum
  {base:245,range:65,type:'triangle',filter:920,step:.105,vol:.056},
  // 2: 小笨笨 - playful, bouncy puppy-plush chirp
  {base:510,range:150,type:'sine',filter:1900,step:.072,vol:.048},
  // 3: 宝宝熊 - tiny, sweet high baby-plush squeak
  {base:640,range:140,type:'sine',filter:2200,step:.078,vol:.044},
  // 4: 布布 - warm caramel lyrical hum
  {base:355,range:95,type:'triangle',filter:1350,step:.092,vol:.052},
  // 5: 菜花 - gentle soft leafy melodic mid-voice
  {base:395,range:88,type:'triangle',filter:1420,step:.09,vol:.05},
  // 6: 胡萝卜 - sunny crisp upbeat bouncy voice
  {base:495,range:135,type:'sine',filter:1850,step:.074,vol:.048}
]

let ctx=null
let unlocked=false

function ensure(){
  if(getMuted()||!unlocked)return null
  const AC=window.AudioContext||window.webkitAudioContext
  if(!AC)return null
  ctx??=new AC()
  if(ctx.state==='suspended')ctx.resume().catch(()=>{})
  return ctx
}

export function unlockPlushVoice(){
  unlocked=true
  if(!getMuted())ensure()
}

function playTone(ac,t0,dur,fStart,fEnd,profile,volMul=1){
  const osc=ac.createOscillator()
  const filter=ac.createBiquadFilter()
  const gain=ac.createGain()
  osc.type=profile.type
  osc.frequency.setValueAtTime(fStart,t0)
  osc.frequency.exponentialRampToValueAtTime(Math.max(80,fEnd),t0+dur)
  filter.type='lowpass'
  filter.frequency.setValueAtTime(profile.filter,t0)
  filter.Q.value=1.4
  const peak=profile.vol*volMul
  gain.gain.setValueAtTime(.0001,t0)
  gain.gain.linearRampToValueAtTime(peak,t0+Math.min(.022,dur*.3))
  gain.gain.exponentialRampToValueAtTime(.0001,t0+dur)
  osc.connect(filter).connect(gain).connect(ac.destination)
  osc.start(t0)
  osc.stop(t0+dur+.02)
}

export function playPlushVoice(id,kind='chat'){
  const ac=ensure()
  if(!ac)return
  const p=PROFILES[id]??PROFILES[0]
  const now=ac.currentTime+.01
  if(kind==='pet'||kind==='happy'){
    // Warm rising cozy purr-hum
    playTone(ac,now,.11,p.base*.94,p.base*1.12,p,1.05)
    playTone(ac,now+.11,.16,p.base*1.12,p.base*1.28,p,1.1)
    return
  }
  if(kind==='tickle'||kind==='giggle'){
    // Bouncy 3-4 mini plush giggles
    const notes=[1.05,1.26,1.14,1.38]
    notes.forEach((m,i)=>{
      const t=now+i*.068
      playTone(ac,t,.062,p.base*m,p.base*(m+.16),p,.95)
    })
    return
  }
  if(kind==='yawn'){
    // Soft sleepy descending sigh
    playTone(ac,now,.34,p.base*1.12,p.base*.74,p,.72)
    return
  }
  if(kind==='hug'){
    // Warm cozy gentle chord
    playTone(ac,now,.24,p.base,p.base*1.06,p,.85)
    playTone(ac,now+.05,.26,p.base*1.25,p.base*1.32,p,.75)
    return
  }
  if(kind==='notice'||kind==='curious'){
    // Tiny upward "hm?" chirp
    playTone(ac,now,.095,p.base*.96,p.base*1.24,p,.78)
    return
  }
  if(kind==='shy'){
    playTone(ac,now,.09,p.base*1.08,p.base*.96,p,.75)
    playTone(ac,now+.1,.11,p.base*.98,p.base*1.14,p,.72)
    return
  }
  if(kind==='purr'){
    // Gentle continuous purr-hum during hold-rub petting
    playTone(ac,now,.14,p.base*.92,p.base*1.06,p,.68)
    return
  }
  if(kind==='munch'){
    // Cute tiny crisp snack nibbles
    for(let i=0;i<3;i++){
      playTone(ac,now+i*.11,.045,p.base*1.25+i*25,p.base*.85,p,.52)
    }
    return
  }
  if(kind==='bump'){
    // Soft startled "boop-oh!" sound
    playTone(ac,now,.07,p.base*1.32,p.base*.82,p,.85)
    playTone(ac,now+.08,.11,p.base*.9,p.base*1.05,p,.65)
    return
  }
  if(kind==='toss'){
    playTone(ac,now,.11,p.base*.95,p.base*1.35,p,.72)
    return
  }
  // Default 'chat' / 'greet': 2-3 soft babble syllables
  const count=kind==='greet'?2:3
  for(let i=0;i<count;i++){
    const jitter=(Math.random()-.45)*p.range
    const f1=p.base+jitter+(i===count-1?p.range*.22:0)
    const f2=f1*(i===count-1?1.12:.95+Math.random()*.15)
    playTone(ac,now+i*(p.step+.022),p.step,f1,f2,p,.82)
  }
}

export function playStep(id=0){
  const ac=ensure()
  if(!ac)return
  const now=ac.currentTime+.005
  const osc=ac.createOscillator()
  const filter=ac.createBiquadFilter()
  const gain=ac.createGain()
  const base=[145,112,168,195,134,154,174][id]??145
  osc.type='sine'
  osc.frequency.setValueAtTime(base*(.94+Math.random()*.12),now)
  osc.frequency.exponentialRampToValueAtTime(58,now+.042)
  filter.type='lowpass'
  filter.frequency.value=360
  gain.gain.setValueAtTime(.0001,now)
  gain.gain.linearRampToValueAtTime(.022,now+.008)
  gain.gain.exponentialRampToValueAtTime(.0001,now+.048)
  osc.connect(filter).connect(gain).connect(ac.destination)
  osc.start(now)
  osc.stop(now+.055)
}

export function playBounce(){
  const ac=ensure()
  if(!ac)return
  const now=ac.currentTime+.005
  const osc=ac.createOscillator()
  const gain=ac.createGain()
  osc.type='sine'
  osc.frequency.setValueAtTime(210,now)
  osc.frequency.exponentialRampToValueAtTime(420,now+.09)
  gain.gain.setValueAtTime(.0001,now)
  gain.gain.linearRampToValueAtTime(.042,now+.012)
  gain.gain.exponentialRampToValueAtTime(.0001,now+.12)
  osc.connect(gain).connect(ac.destination)
  osc.start(now)
  osc.stop(now+.14)
}
