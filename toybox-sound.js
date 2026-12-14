// Procedural Web Audio soundscape for Chapter 6: Toy Box Battle.
export function createToyboxSound(){
  let ctx=null
  let muted=false

  function ensure(){
    if(muted)return null
    if(!ctx){
      const Audio=window.AudioContext||window.webkitAudioContext
      if(Audio)ctx=new Audio()
    }
    if(ctx&&ctx.state==='suspended')ctx.resume().catch(()=>{})
    return ctx
  }

  function tone(freq,dur=.24,type='sine',vol=.08,delay=0,endFreq=null){
    const ac=ensure()
    if(!ac)return
    const now=ac.currentTime+delay
    const osc=ac.createOscillator()
    const gain=ac.createGain()
    osc.type=type
    osc.frequency.setValueAtTime(freq,now)
    if(endFreq!==null)osc.frequency.exponentialRampToValueAtTime(Math.max(20,endFreq),now+dur)
    gain.gain.setValueAtTime(.0001,now)
    gain.gain.linearRampToValueAtTime(vol,now+.012)
    gain.gain.exponentialRampToValueAtTime(.0001,now+dur)
    osc.connect(gain)
    gain.connect(ac.destination)
    osc.start(now)
    osc.stop(now+dur+.02)
  }

  function jump(high=false){
    if(high){
      tone(340,.22,'triangle',.085,0,820)
      tone(640,.18,'sine',.05,.04,1040)
    }else{
      tone(300,.18,'sine',.075,0,580)
    }
  }

  function windUp(){
    for(let i=0;i<6;i++){
      tone(520+i*85,.06,'square',.04,i*.055,680+i*90)
    }
  }

  function blockPlace(){
    tone(190,.16,'triangle',.12,0,120)
    tone(440,.22,'sine',.08,.06,660)
  }

  function trainWhistle(){
    tone(587.33,.28,'triangle',.08,0)
    tone(739.99,.28,'triangle',.07,0)
    tone(587.33,.36,'triangle',.08,.32)
    tone(880,.36,'triangle',.07,.32)
  }

  function switchTrack(){
    tone(320,.1,'square',.05,0,520)
    tone(640,.18,'triangle',.07,.07,880)
  }

  function planeWhoosh(){
    tone(260,.36,'sine',.065,0,620)
    tone(420,.32,'triangle',.04,.06,860)
  }

  function drumBoom(){
    tone(135,.32,'sine',.14,0,58)
    tone(240,.2,'triangle',.08,.02,110)
  }

  function jackPop(){
    const notes=[392,440,494,587,784]
    notes.forEach((f,i)=>tone(f,.14,'triangle',.075,i*.07))
    tone(988,.3,'sine',.1,.36,1320)
  }

  function pinsStrike(){
    for(let i=0;i<5;i++){
      tone(680+Math.random()*420,.12,'triangle',.065,i*.04,340)
    }
  }

  function switchChar(){
    tone(440,.12,'sine',.07,0,660)
    tone(660,.16,'triangle',.06,.06,880)
  }

  function stringShoot(){
    tone(540,.14,'triangle',.075,0,1040)
    tone(820,.1,'sine',.04,.03,1280)
  }

  function giantPop(){
    tone(220,.2,'square',.06,0,520)
    tone(520,.3,'triangle',.09,.07,980)
  }

  function chime(step=0){
    const notes=[523.25,659.25,783.99,987.77,1174.66]
    const f=notes[step%notes.length]
    tone(f,.42,'sine',.085,0)
    tone(f*1.5,.48,'triangle',.04,.06)
  }

  function fanfare(){
    const melody=[523.25,659.25,783.99,1046.5,987.77,1174.66,1318.5]
    melody.forEach((f,i)=>{
      tone(f,.42,'sine',.085,i*.11)
      tone(f*.5,.5,'triangle',.04,i*.11)
    })
  }

  return {
    unlock:ensure,
    setMuted(v){muted=!!v},
    get muted(){return muted},
    jump,windUp,blockPlace,trainWhistle,switchTrack,planeWhoosh,drumBoom,jackPop,pinsStrike,switchChar,stringShoot,giantPop,chime,fanfare
  }
}
