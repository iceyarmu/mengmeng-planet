// Procedural Dynamic Web Audio BGM & Ambient Soundscape Engine for Mengmeng Planet & 《布布回家记》.
// Zero external MP3 dependencies, dynamically responds to mood/time/hemisphere/flight/rain/sunrise,
// and stays synchronized with world-save.js global mute state!
import {getMuted,setMuted as persistMuted} from './world-save.js'

const NOTE={
  C3:130.81,D3:146.83,E3:164.81,F3:174.61,G3:196.00,A3:220.00,B3:246.94,
  C4:261.63,D4:293.66,E4:329.63,F4:349.23,Fs4:369.99,G4:392.00,A4:440.00,Bb4:466.16,B4:493.88,
  C5:523.25,D5:587.33,E5:659.25,F5:698.46,Fs5:739.99,G5:783.99,A5:880.00,B5:987.77,C6:1046.5
}

const TRACKS={
  home:{
    bpm:76,wave:'sine',padWave:'sine',
    chords:[[NOTE.C3,NOTE.E4,NOTE.G4],[NOTE.A3,NOTE.E4,NOTE.A4],[NOTE.F3,NOTE.A4,NOTE.C5],[NOTE.G3,NOTE.D4,NOTE.G4]],
    melody:[NOTE.E5,0,NOTE.G5,0,NOTE.A5,NOTE.G5,NOTE.E5,0, NOTE.D5,NOTE.E5,NOTE.G5,0,NOTE.E5,0,NOTE.C5,0]
  },
  room:{
    bpm:106,wave:'triangle',padWave:'sine',
    chords:[[NOTE.C3,NOTE.E4,NOTE.G4],[NOTE.F3,NOTE.A4,NOTE.C5],[NOTE.G3,NOTE.B4,NOTE.D5],[NOTE.C3,NOTE.G4,NOTE.E5]],
    melody:[NOTE.C5,NOTE.E5,NOTE.G5,NOTE.A5,NOTE.G5,0,NOTE.E5,NOTE.D5, NOTE.C5,NOTE.D5,NOTE.E5,NOTE.G5,NOTE.C6,0,NOTE.G5,0]
  },
  park:{
    bpm:96,wave:'triangle',padWave:'sine',
    chords:[[NOTE.F3,NOTE.A4,NOTE.C5],[NOTE.C3,NOTE.G4,NOTE.E5],[NOTE.G3,NOTE.B4,NOTE.D5],[NOTE.C3,NOTE.E4,NOTE.G4]],
    melody:[NOTE.C5,NOTE.A4,NOTE.F4,NOTE.A4,NOTE.C5,NOTE.D5,NOTE.E5,0, NOTE.D5,NOTE.B4,NOTE.G4,NOTE.B4,NOTE.D5,NOTE.E5,NOTE.C5,0]
  },
  midnight:{
    bpm:74,wave:'sine',padWave:'triangle',
    chords:[[NOTE.A3,NOTE.C5,NOTE.E5],[NOTE.F3,NOTE.A4,NOTE.C5],[NOTE.D3,NOTE.F4,NOTE.A4],[NOTE.E3,NOTE.G4,NOTE.B4]],
    melody:[NOTE.E5,0,NOTE.A5,NOTE.G5,NOTE.E5,0,NOTE.C5,0, NOTE.D5,NOTE.F5,NOTE.E5,0,NOTE.B4,0,NOTE.A4,0]
  },
  sydney:{
    bpm:78,wave:'sine',padWave:'triangle',
    chords:[[NOTE.D3,NOTE.Fs4,NOTE.A4],[NOTE.B3,NOTE.D4,NOTE.Fs4],[NOTE.G3,NOTE.B4,NOTE.D5],[NOTE.A3,NOTE.E4,NOTE.A4]],
    melody:[NOTE.A4,0,NOTE.Fs5,NOTE.E5,NOTE.D5,0,NOTE.B4,0, NOTE.A4,NOTE.B4,NOTE.D5,0,NOTE.E5,0,NOTE.Fs5,0]
  },
  ocean:{
    bpm:92,wave:'triangle',padWave:'sine',
    chords:[[NOTE.G3,NOTE.B4,NOTE.D5],[NOTE.E3,NOTE.G4,NOTE.B4],[NOTE.C3,NOTE.E4,NOTE.G4],[NOTE.D3,NOTE.Fs4,NOTE.A4]],
    melody:[NOTE.G4,NOTE.B4,NOTE.D5,NOTE.G5,NOTE.Fs5,NOTE.D5, NOTE.E5,NOTE.B4,NOTE.G4,NOTE.A4,NOTE.B4,NOTE.D5]
  },
  book:{
    bpm:102,wave:'sine',padWave:'triangle',
    chords:[[NOTE.C3,NOTE.E4,NOTE.G4],[NOTE.F3,NOTE.A4,NOTE.C5],[NOTE.G3,NOTE.B4,NOTE.D5],[NOTE.C3,NOTE.G4,NOTE.E5]],
    melody:[NOTE.E5,NOTE.G5,NOTE.C6,NOTE.G5,NOTE.A5,NOTE.G5,NOTE.E5,NOTE.D5, NOTE.C5,NOTE.E5,NOTE.G5,NOTE.A5,NOTE.G5,0,NOTE.E5,0]
  },
  airport:{
    bpm:112,wave:'triangle',padWave:'sine',
    chords:[[NOTE.F3,NOTE.A4,NOTE.C5],[NOTE.D3,NOTE.F4,NOTE.A4],[NOTE.G3,NOTE.Bb4,NOTE.D5],[NOTE.C3,NOTE.G4,NOTE.E5]],
    melody:[NOTE.C5,NOTE.F5,NOTE.A5,0,NOTE.G5,NOTE.F5,NOTE.D5,0, NOTE.E5,NOTE.G5,NOTE.A5,NOTE.G5,NOTE.F5,0,NOTE.C5,0]
  },
  balcony:{
    bpm:88,wave:'sine',padWave:'sine',
    // Warm Beijing Pentatonic Dawn (C-D-E-G-A)
    chords:[[NOTE.C3,NOTE.E4,NOTE.G4],[NOTE.A3,NOTE.E4,NOTE.A4],[NOTE.F3,NOTE.C5,NOTE.A4],[NOTE.G3,NOTE.D4,NOTE.G4]],
    melody:[NOTE.G4,NOTE.A4,NOTE.C5,0,NOTE.E5,NOTE.D5,NOTE.C5,0, NOTE.A4,NOTE.C5,NOTE.D5,NOTE.E5,NOTE.G5,0,NOTE.E5,0]
  },
  reunion:{
    bpm:84,wave:'sine',padWave:'triangle',
    chords:[[NOTE.A3,NOTE.C5,NOTE.E5],[NOTE.F3,NOTE.A4,NOTE.C5],[NOTE.C3,NOTE.E4,NOTE.G4],[NOTE.G3,NOTE.B4,NOTE.D5]],
    melody:[NOTE.E5,0,NOTE.C5,NOTE.D5,NOTE.E5,NOTE.G5,NOTE.A5,0, NOTE.G5,NOTE.E5,NOTE.D5,NOTE.C5,NOTE.D5,0,NOTE.E5,0]
  }
}

const SUNRISE_MELODY=[NOTE.C5,NOTE.E5,NOTE.G5,NOTE.C6,NOTE.B5,NOTE.G5,NOTE.A5,NOTE.G5, NOTE.F5,NOTE.A5,NOTE.G5,NOTE.E5,NOTE.D5,NOTE.G5,NOTE.C6,0]
const SUNRISE_CHORDS=[[NOTE.C3,NOTE.E4,NOTE.G4],[NOTE.F3,NOTE.A4,NOTE.C5],[NOTE.G3,NOTE.B4,NOTE.D5],[NOTE.C3,NOTE.G4,NOTE.C5]]

export function createStoryBgm(chapterId,{volume=.52}={}){
  let trackId=chapterId
  let ctx=null,master=null,filter=null
  let rainNode=null,rainGain=null
  let running=false,muted=getMuted()
  let mood='default'
  let stepIdx=0,timer=null

  function ensure(){
    if(!ctx){
      const AC=window.AudioContext||window.webkitAudioContext
      if(!AC)return null
      ctx=new AC()
      filter=ctx.createBiquadFilter()
      filter.type='lowpass'
      filter.frequency.value=2200
      master=ctx.createGain()
      master.gain.value=muted?0:volume
      filter.connect(master).connect(ctx.destination)

      const len=ctx.sampleRate*2
      const buf=ctx.createBuffer(1,len,ctx.sampleRate)
      const d=buf.getChannelData(0)
      for(let i=0;i<len;i++)d[i]=Math.random()*2-1
      rainNode=ctx.createBufferSource()
      rainNode.buffer=buf;rainNode.loop=true
      const rf=ctx.createBiquadFilter()
      rf.type='bandpass';rf.frequency.value=chapterId==='ocean'?420:1150;rf.Q.value=.8
      rainGain=ctx.createGain()
      rainGain.gain.value=0
      rainNode.connect(rf).connect(rainGain).connect(master)
      rainNode.start()
    }
    if(ctx.state==='suspended')ctx.resume().catch(()=>{})
    return ctx
  }

  function playNote(freq,dur,type='sine',vol=.038,delay=0){
    if(!ctx||!filter||muted||document.hidden||!freq)return
    const now=ctx.currentTime+delay
    const osc=ctx.createOscillator()
    const g=ctx.createGain()
    osc.type=type
    osc.frequency.setValueAtTime(freq,now)
    g.gain.setValueAtTime(.0001,now)
    g.gain.linearRampToValueAtTime(vol,now+.025)
    g.gain.exponentialRampToValueAtTime(.0001,now+dur)
    osc.connect(g).connect(filter)
    osc.start(now);osc.stop(now+dur+.05)
  }

  function tick(){
    if(!running)return
    const track=TRACKS[trackId]??TRACKS.sydney
    const isSunrise=(mood==='sunrise'||mood==='dawn')
    const isFreeze=(mood==='freeze')
    const isNight=(mood==='night')
    const chords=isSunrise?SUNRISE_CHORDS:track.chords
    const melody=isSunrise?SUNRISE_MELODY:track.melody
    const bpm=track.bpm*(isFreeze?.58:isNight?.86:mood==='flight'||mood==='boss'?1.15:isSunrise?.92:1)
    const stepMs=(60000/bpm)/2

    if(ctx&&!muted&&!document.hidden){
      const now=ctx.currentTime
      const targetFreq=isFreeze?780:isNight?1300:mood==='rain'?1400:mood==='beijing'||mood==='3d'?1900:isSunrise?3200:2350
      filter.frequency.setTargetAtTime(targetFreq,now,.35)
      const ambLevel=mood==='rain'?.034:(trackId==='ocean'&&mood!=='bath')?.016:0
      rainGain.gain.setTargetAtTime(ambLevel,now,.5)

      if(stepIdx%4===0){
        const ch=chords[Math.floor(stepIdx/4)%chords.length]
        const transpose=mood==='bath'?1.122:(mood==='beijing'||mood==='3d')?1.0595:1.0
        ch.forEach((f,i)=>playNote(f*transpose,stepMs*.0038,track.padWave,i===0?.024:.016,i*.03))
      }
      const mFreq=melody[stepIdx%melody.length]
      if(mFreq){
        const transpose=mood==='bath'?1.122:(mood==='beijing'||mood==='3d')?1.0595:1.0
        const oct=(mood==='flight'||isSunrise)?1.0:(mood==='freeze'?.5:1.0)
        const wave=(mood==='2d')?'triangle':track.wave
        playNote(mFreq*oct*transpose,stepMs*.0024,wave,.028,0)
        if(isSunrise||trackId==='book'||trackId==='balcony'||trackId==='home'){
          playNote(mFreq*2*oct*transpose,stepMs*.0016,'sine',.009,.02)
        }
      }
      stepIdx++
    }
    timer=setTimeout(tick,stepMs)
  }

  return {
    start(){
      if(running){
        if(ctx&&ctx.state==='suspended')ctx.resume().catch(()=>{})
        return
      }
      ensure()
      running=true
      tick()
    },
    stop(){
      running=false
      clearTimeout(timer)
    },
    setMuted(v,persist=false){
      muted=!!v
      if(persist)persistMuted(muted)
      if(master&&ctx)master.gain.setTargetAtTime(muted?0:volume,ctx.currentTime,.08)
    },
    get muted(){return muted},
    setMood(m){
      mood=m||'default'
    },
    setTrack(id){
      if(TRACKS[id])trackId=id
    }
  }
}
