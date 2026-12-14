// Procedural Web Audio soundscape for Chapter 8: The Final Adventure at 5 AM.
export function createDawnSound(){
  let ctx=null
  let muted=false
  let waltzTimer=0
  let waltzStep=0

  function ensure(){
    if(muted)return null
    if(!ctx){
      const Audio=window.AudioContext||window.webkitAudioContext
      if(Audio)ctx=new Audio()
    }
    if(ctx&&ctx.state==='suspended')ctx.resume().catch(()=>{})
    return ctx
  }

  function tone(freq,dur=.28,type='sine',vol=.08,delay=0,endFreq=null){
    const ac=ensure()
    if(!ac)return
    const now=ac.currentTime+delay
    const osc=ac.createOscillator()
    const gain=ac.createGain()
    osc.type=type
    osc.frequency.setValueAtTime(freq,now)
    if(endFreq!==null)osc.frequency.exponentialRampToValueAtTime(Math.max(20,endFreq),now+dur)
    gain.gain.setValueAtTime(.0001,now)
    gain.gain.linearRampToValueAtTime(vol,now+.016)
    gain.gain.exponentialRampToValueAtTime(.0001,now+dur)
    osc.connect(gain)
    gain.connect(ac.destination)
    osc.start(now)
    osc.stop(now+dur+.02)
  }

  function jump(high=false){
    tone(high?360:310,.2,high?'triangle':'sine',.075,0,high?820:580)
  }

  function timeFreeze(on){
    if(on){
      tone(880,.42,'sine',.09,0,220)
      tone(1320,.38,'triangle',.05,.04,330)
      tone(440,.55,'sine',.07,.12,180)
    }else{
      tone(240,.32,'sine',.08,0,680)
      tone(480,.28,'triangle',.05,.05,960)
    }
  }

  function gravityFlip(inverted){
    tone(inverted?280:640,.36,'triangle',.085,0,inverted?740:260)
    tone(inverted?420:960,.3,'sine',.055,.06,inverted?1080:380)
  }

  function clockGong(){
    for(let i=0;i<3;i++){
      tone(220,.9,'sine',.1,i*.55)
      tone(440,.7,'triangle',.045,i*.55)
    }
  }

  function switchChar(){
    tone(440,.12,'sine',.07,0,660)
    tone(660,.16,'triangle',.055,.05,880)
  }

  function stringShoot(){
    tone(540,.14,'triangle',.075,0,1040)
    tone(820,.1,'sine',.04,.03,1280)
  }

  function clueChime(){
    tone(587.33,.36,'sine',.08,0)
    tone(880,.45,'triangle',.055,.08)
    tone(1174.66,.55,'sine',.06,.16)
  }

  function chime(step=0){
    const notes=[523.25,659.25,783.99,987.77,1046.5]
    const f=notes[step%notes.length]
    tone(f,.46,'sine',.085,0)
    tone(f*1.5,.5,'triangle',.04,.06)
  }

  function sunriseFinale(){
    const melody=[392,523.25,659.25,783.99,987.77,1046.5,1318.5,1567.98]
    melody.forEach((f,i)=>{
      tone(f,.7,'sine',.085,i*.16)
      tone(f*.5,.8,'triangle',.045,i*.16)
    })
  }

  // Warm nostalgic music-box waltz for the Attic Gramophone
  const waltz=[523.25,659.25,783.99,659.25,493.88,587.33,783.99,587.33,440,523.25,659.25,523.25]
  function tickWaltz(dt,active){
    if(!active||muted){waltzTimer=0;return}
    waltzTimer-=dt
    if(waltzTimer<=0){
      const f=waltz[waltzStep%waltz.length]
      tone(f,.58,'sine',.055,0)
      tone(f*2,.3,'triangle',.018,.02)
      waltzStep++
      waltzTimer=.46
    }
  }

  return {
    unlock:ensure,
    setMuted(v){muted=!!v},
    get muted(){return muted},
    jump,timeFreeze,gravityFlip,clockGong,switchChar,stringShoot,clueChime,chime,sunriseFinale,tickWaltz
  }
}
