// Procedural Web Audio soundscape for Chapter 2: Under the Blanket Kingdom.
export function createBlanketSound(){
  let ctx=null
  let muted=false
  let lullabyTimer=0
  let lullabyStep=0

  function ensure(){
    if(muted)return null
    if(!ctx){
      const Audio=window.AudioContext||window.webkitAudioContext
      if(Audio)ctx=new Audio()
    }
    if(ctx&&ctx.state==='suspended')ctx.resume().catch(()=>{})
    return ctx
  }

  function tone(freq,dur=.25,type='sine',vol=.08,delay=0,endFreq=null){
    const ac=ensure()
    if(!ac)return
    const now=ac.currentTime+delay
    const osc=ac.createOscillator()
    const gain=ac.createGain()
    osc.type=type
    osc.frequency.setValueAtTime(freq,now)
    if(endFreq!==null)osc.frequency.exponentialRampToValueAtTime(Math.max(20,endFreq),now+dur)
    gain.gain.setValueAtTime(.0001,now)
    gain.gain.linearRampToValueAtTime(vol,now+.015)
    gain.gain.exponentialRampToValueAtTime(.0001,now+dur)
    osc.connect(gain)
    gain.connect(ac.destination)
    osc.start(now)
    osc.stop(now+dur+.02)
  }

  function jump(lowGrav=false){
    if(lowGrav){
      tone(340,.28,'sine',.075,0,660)
      tone(510,.22,'triangle',.04,.04,840)
    }else{
      tone(290,.18,'sine',.075,0,520)
    }
  }

  function bounce(strength=1){
    const base=180+strength*70
    tone(base,.28,'sine',.11,0,base*2.1)
    tone(base*1.5,.2,'triangle',.055,.03,base*2.6)
  }

  function ball(on){
    if(on)tone(380,.16,'triangle',.07,0,220)
    else tone(240,.16,'triangle',.07,0,430)
  }

  function stringShoot(){
    tone(520,.14,'triangle',.075,0,980)
    tone(780,.1,'sine',.04,.03,1240)
  }

  function stringPull(){
    tone(260,.26,'triangle',.085,0,440)
    tone(420,.22,'sine',.05,.09,680)
  }

  function pop(big=false){
    if(big){
      tone(190,.12,'sine',.14,0,620)
      tone(520,.28,'triangle',.1,.05,1120)
      tone(780,.42,'sine',.08,.12,1380)
      tone(1040,.55,'sine',.06,.2,1560)
    }else{
      tone(240,.09,'sine',.11,0,760)
      tone(680,.12,'triangle',.05,.03,940)
    }
  }

  function chime(step=0){
    const notes=[523.25,659.25,783.99,1046.5]
    const f=notes[step%notes.length]
    tone(f,.45,'sine',.085,0)
    tone(f*1.5,.55,'triangle',.045,.07)
  }

  function rumble(){
    tone(95,.7,'sine',.09,0,64)
    tone(142,.65,'triangle',.045,.05,88)
  }

  function boing(){
    tone(220,.32,'sawtooth',.045,0,120)
    tone(150,.28,'sine',.07,.06,300)
  }

  function scaleBeep(){
    tone(880,.08,'sine',.06,0)
    tone(1174,.14,'sine',.06,.09)
  }

  function fanfare(){
    const melody=[523.25,659.25,783.99,1046.5,987.77,1046.5]
    melody.forEach((f,i)=>{
      tone(f,.42,'sine',.085,i*.13)
      tone(f*.5,.5,'triangle',.04,i*.13)
    })
  }

  const lullaby=[523.25,659.25,783.99,659.25,587.33,698.46,880,783.99,659.25,587.33,523.25,392]
  function tickLullaby(dt,active){
    if(!active||muted){lullabyTimer=0;return}
    lullabyTimer-=dt
    if(lullabyTimer<=0){
      const f=lullaby[lullabyStep%lullaby.length]
      tone(f,.55,'sine',.055,0)
      tone(f*2,.32,'sine',.018,.02)
      lullabyStep++
      lullabyTimer=.48
    }
  }

  return {
    unlock:ensure,
    setMuted(v){muted=!!v},
    get muted(){return muted},
    jump,bounce,ball,stringShoot,stringPull,pop,chime,rumble,boing,scaleBeep,fanfare,tickLullaby
  }
}
