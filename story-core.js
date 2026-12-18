import * as T from 'three'
import {readSave,isStoryStarted,markStoryStarted,recordTrip,saveBubuOutfit} from './world-save.js'
import bubuSydneyUrl from './bubu-sydney.jpg'
import bubuHomeUrl from './bubu-home.jpg'
import './story-core.css'
import './mobile-chapter.js'

export const ROUTE_STOPS=[
  {id:'sydney',label:'悉尼夜车',icon:'🚗',keepsake:'sydney-ticket',kName:'悉尼停车票'},
  {id:'ocean',label:'灯塔海路',icon:'⛵',keepsake:'opera-origami',kName:'歌剧院折纸'},
  {id:'book',label:'世界绘本',icon:'📖',keepsake:'flight-boarding-pass',kName:'星光登机牌'},
  {id:'airport',label:'航班行李',icon:'✈️',keepsake:'pek-tag',kName:'北京T3行李牌'},
  {id:'balcony',label:'北京阳台',icon:'🌿',keepsake:'heart-rubbing',kName:'阳台铜风铃拓片'},
  {id:'reunion',label:'北京的家',icon:'🏠',keepsake:'home-photo',kName:'六点团圆合影'}
]

const SPEAKERS={
  bubu:{name:'布布',icon:'🧸',badge:'♥',cls:'bubu'},
  meng:{name:'萌萌',icon:'🐻',badge:'✦',cls:'meng'},
  bro:{name:'熊哥哥',icon:'🐻',badge:'★',cls:'bro'},
  bunny:{name:'小兔子跳跳',icon:'🐰',badge:'⚡',cls:'bunny'},
  guard:{name:'发条行李守卫',icon:'🤖',badge:'!',cls:'guard'},
  gull:{name:'悉尼海鸥',icon:'🕊️',badge:'!',cls:'gull'},
  radio:{name:'跨海电波',icon:'📡',badge:'FM',cls:'radio'}
}

// ===== Illustrated Chapter Postcards (Spoiler-Free! Keeps real Photo #2 strictly for 06:00 AM Reunion!) =====
const postcardUrlCache=new Map()
const postcardTexCache=new Map()

function drawPostcardArt(c,kind){
  const W=320,H=240
  const grad=(a,b,m=null)=>{
    const g=c.createLinearGradient(0,0,0,H)
    g.addColorStop(0,a);if(m)g.addColorStop(.55,m);g.addColorStop(1,b)
    c.fillStyle=g;c.fillRect(0,0,W,H)
  }
  const star=(x,y,r=2)=>{c.fillStyle='#fffbe8';c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
  const stamp=(txt)=>{
    c.save();c.strokeStyle='rgba(255,244,210,0.75)';c.lineWidth=2.5
    c.strokeRect(W-84,12,72,28)
    c.fillStyle='#fff7dd';c.font='bold 12px monospace';c.textAlign='center'
    c.fillText(txt,W-48,30);c.restore()
  }

  if(kind==='sydney-radio'){
    grad('#111b3b','#2f2554','#1d2e5c')
    for(let i=0;i<20;i++)star((i*47)%300,(i*29)%120,1.5+(i%2))
    // Glowing FM 98.6 Radio Wave spanning Sydney -> Beijing
    c.strokeStyle='#7af7d8';c.lineWidth=3.5;c.beginPath()
    for(let x=18;x<W-18;x+=4){
      const y=126+Math.sin(x*.08)*26*Math.sin((x/W)*Math.PI)
      if(x===18)c.moveTo(x,y);else c.lineTo(x,y)
    }
    c.stroke()
    // Opera House sails left, Beijing pagoda silhouette right
    c.fillStyle='#fff6e0'
    for(const [sx,sh] of [[24,38],[48,48],[74,30]]){
      c.beginPath();c.moveTo(sx,202);c.quadraticCurveTo(sx+12,202-sh,sx+28,202);c.fill()
    }
    c.fillStyle='#ffcf78'
    c.fillRect(236,162,48,40);c.beginPath();c.moveTo(226,164);c.lineTo(260,136);c.lineTo(294,164);c.fill()
    c.fillStyle='#ffe694';c.font='bold 24px monospace';c.textAlign='center'
    c.fillText('FM 98.6 MHz',W/2,64)
    stamp('SYD⇄PEK')
  }else if(kind==='harbour-sail'){
    grad('#0f234a','#255c82','#1c4070')
    for(let i=0;i<18;i++)star((i*53)%300,(i*23)%95,1.6)
    // Moon + reflection
    c.fillStyle='#fff2b8';c.beginPath();c.arc(248,56,22,0,Math.PI*2);c.fill()
    // Harbour Bridge arch
    c.strokeStyle='#a8c5e8';c.lineWidth=4;c.beginPath();c.arc(160,196,120,Math.PI,0);c.stroke()
    // Sea & Red-Ribbon Sailboat
    c.fillStyle='#1b5882';c.fillRect(0,174,W,66)
    c.fillStyle='#8c4b2b';c.beginPath();c.moveTo(118,176);c.lineTo(202,176);c.lineTo(188,194);c.lineTo(132,194);c.fill()
    c.fillStyle='#fff9eb';c.beginPath();c.moveTo(160,112);c.lineTo(198,172);c.lineTo(160,172);c.fill()
    c.fillStyle='#d62442';c.beginPath();c.moveTo(160,114);c.lineTo(138,124);c.lineTo(160,132);c.fill()
    stamp('SYD BAY')
  }else if(kind==='lighthouse-240'){
    grad('#162b4d','#36647a')
    // Volumetric 240° golden beam!
    c.fillStyle='rgba(255,228,128,0.42)'
    c.beginPath();c.moveTo(82,78);c.lineTo(318,22);c.lineTo(318,148);c.fill()
    // Red-and-white Hornby Lighthouse
    c.fillStyle='#f8f4e8';c.fillRect(62,76,40,126)
    c.fillStyle='#d62839'
    c.fillRect(62,96,40,22);c.fillRect(62,140,40,22)
    c.fillStyle='#ffe282';c.beginPath();c.arc(82,74,16,0,Math.PI*2);c.fill()
    c.fillStyle='#1f638a';c.fillRect(0,196,W,44)
    c.fillStyle='#fff6d8';c.font='bold 22px monospace';c.textAlign='center'
    c.fillText('240° ✦ 顺风启航',210,168)
    stamp('HORNBY')
  }else if(kind==='equator-0'){
    grad('#1e3d6b','#f2dfb6','#4fa8b8')
    // Equator 0° dashed crimson line
    c.strokeStyle='#d62839';c.lineWidth=4;c.setLineDash([12,8])
    c.beginPath();c.moveTo(12,132);c.lineTo(W-12,132);c.stroke();c.setLineDash([])
    // Southern Cross
    for(const [sx,sy] of [[68,42],[82,66],[52,68],[68,94]])star(sx,sy,4)
    // Compass Rose
    c.strokeStyle='#ffe28a';c.lineWidth=3;c.beginPath();c.arc(232,76,30,0,Math.PI*2);c.stroke()
    c.fillStyle='#ffe28a';c.font='bold 18px serif';c.textAlign='center';c.fillText('N',232,42)
    c.fillStyle='#4a2f24';c.font='bold 22px sans-serif';c.fillText('0° 赤道线 · 北上太平洋',W/2,196)
    stamp('LAT 0°')
  }else if(kind==='boarding-pass'){
    grad('#27214d','#5c3c6b','#3c316e')
    // Crisp Starlight Boarding Pass Card
    c.fillStyle='#fffaf0';c.fillRect(24,42,W-48,156)
    c.fillStyle='#c81f38';c.fillRect(24,42,W-48,38)
    c.fillStyle='#fff';c.font='bold 16px monospace';c.textAlign='left'
    c.fillText('✈ BEIJING EXPRESS · 登机牌',36,66)
    c.fillStyle='#2a1d36';c.font='bold 34px monospace';c.textAlign='center'
    c.fillText('SYD  ✈  PEK',W/2,126)
    c.fillStyle='#b8324c';c.font='bold 16px sans-serif'
    c.fillText('乘客：布布（红丝带贵宾熊）',W/2,162)
    c.fillStyle='#6c5a75';c.font='bold 13px monospace'
    c.fillText('9,000 KM · STARLIGHT FLIGHT',W/2,186)
  }else if(kind==='pek-t3'){
    grad('#142347','#274073')
    // Curved steel terminal arch
    c.strokeStyle='#7ef2ff';c.lineWidth=5;c.beginPath();c.arc(W/2,188,136,Math.PI,0);c.stroke()
    // Glowing Paper Airplane soaring through radar ring!
    c.strokeStyle='#78f0ff';c.lineWidth=4;c.beginPath();c.arc(210,112,34,0,Math.PI*2);c.stroke()
    c.fillStyle='#fff9eb';c.beginPath();c.moveTo(84,132);c.lineTo(176,94);c.lineTo(132,148);c.closePath();c.fill()
    c.fillStyle='#c81f38';c.beginPath();c.moveTo(84,132);c.lineTo(176,94);c.lineTo(116,136);c.closePath();c.fill()
    c.fillStyle='#ffe28a';c.font='bold 20px monospace';c.textAlign='center'
    c.fillText('PEK · 北京国际机场 T3',W/2,216)
    stamp('ARRIVED')
  }else if(kind==='airport-reunion'){
    grad('#242254','#61345c','#3b2a66')
    for(let i=0;i<24;i++)star((i*41)%300,(i*29)%150,2)
    // Four joyful plush silhouettes cheering together!
    const cols=['#2a84e8','#c98c50','#ff9eb8','#80462e']
    cols.forEach((col,i)=>{
      const x=72+i*58,y=142+(i%2)*8
      c.fillStyle=col;c.beginPath();c.arc(x,y,22,0,Math.PI*2);c.fill()
      c.beginPath();c.arc(x-15,y-18,8,0,Math.PI*2);c.fill()
      c.beginPath();c.arc(x+15,y-18,8,0,Math.PI*2);c.fill()
    })
    c.fillStyle='#ff7894';c.font='bold 24px sans-serif';c.textAlign='center'
    c.fillText('♥ 首次 3D 重逢布布 ♥',W/2,72)
    c.fillStyle='#ffe594';c.font='bold 15px sans-serif'
    c.fillText('03:30 AM · 接机小队全员集合！',W/2,214)
  }else if(kind==='snail-express'){
    grad('#243866','#e89e78','#5a4a78')
    // Sparkling creek + Giant Spiral Snail!
    c.fillStyle='#3b9ec4';c.fillRect(0,174,W,66)
    c.fillStyle='#f4d89a';c.beginPath();c.ellipse(162,168,58,18,0,0,Math.PI*2);c.fill()
    c.fillStyle='#c97b42';c.beginPath();c.arc(146,136,36,0,Math.PI*2);c.fill()
    c.strokeStyle='#ffe2a4';c.lineWidth=4;c.beginPath();c.arc(146,136,20,0,Math.PI*1.65);c.stroke()
    // Cute eye stalks
    c.strokeStyle='#f4d89a';c.lineWidth=4
    c.beginPath();c.moveTo(204,158);c.lineTo(216,130);c.moveTo(194,158);c.lineTo(200,130);c.stroke()
    c.fillStyle='#fff9eb';c.font='bold 20px sans-serif';c.textAlign='center'
    c.fillText('🐌 慢吞吞蜗牛快递',W/2,54)
    stamp('04:30 AM')
  }else if(kind==='balcony-rainbow'){
    grad('#394580','#ffcf96','#9a6b94')
    // Dawn Rainbow!
    const rCols=['#ff6b82','#ffb35c','#ffe870','#70e898','#6bd4ff','#b28cff']
    rCols.forEach((col,i)=>{
      c.strokeStyle=col;c.lineWidth=7
      c.beginPath();c.arc(W/2,190,124-i*8,Math.PI,0);c.stroke()
    })
    // Glowing home balcony door & mushrooms
    c.fillStyle='#ffe8a8';c.fillRect(132,126,56,70)
    c.strokeStyle='#5a3d2b';c.lineWidth=5;c.strokeRect(132,126,56,70)
    c.fillStyle='#4a3026';c.fillRect(0,196,W,44)
    c.fillStyle='#fff8e6';c.font='bold 18px sans-serif';c.textAlign='center'
    c.fillText('🌈 05:00 家门推拉门已敞开！',W/2,224)
  }else{
    // 'dawn-clock' (Ch6 West Ceiling Postcard — keeps real Photo #2 unspoiled until 06:00 AM!)
    grad('#271e4d','#6e4268','#3d2a66')
    for(let i=0;i<22;i++)star((i*37)%300,(i*53)%180,2)
    c.fillStyle='#fff9eb';c.beginPath();c.arc(W/2,116,64,0,Math.PI*2);c.fill()
    c.strokeStyle='#ffd46b';c.lineWidth=7;c.stroke()
    c.strokeStyle='#3b2730';c.lineWidth=6;c.beginPath();c.moveTo(W/2,116);c.lineTo(W/2,68);c.stroke()
    c.strokeStyle='#c81f38';c.lineWidth=5;c.beginPath();c.moveTo(W/2,116);c.lineTo(W/2+38,116);c.stroke()
    c.fillStyle='#ffe694';c.font='bold 18px sans-serif';c.textAlign='center'
    c.fillText('🕰️ 05:00 → 06:00 最后一小时',W/2,212)
  }
}

export function makePostcardDataUrl(kind){
  if(postcardUrlCache.has(kind))return postcardUrlCache.get(kind)
  const cv=document.createElement('canvas')
  cv.width=320;cv.height=240
  drawPostcardArt(cv.getContext('2d'),kind)
  const url=cv.toDataURL('image/png')
  postcardUrlCache.set(kind,url)
  return url
}

export function makePostcardTexture(kind){
  if(postcardTexCache.has(kind))return postcardTexCache.get(kind)
  const cv=document.createElement('canvas')
  cv.width=320;cv.height=240
  drawPostcardArt(cv.getContext('2d'),kind)
  const tex=new T.CanvasTexture(cv)
  tex.colorSpace=T.SRGBColorSpace
  postcardTexCache.set(kind,tex)
  return tex
}

// Per-Chapter Spoiler-Free Journal Cards (Real Photo #2 ONLY reveals after 06:00 AM Grand Reunion!)
const CHAPTER_CARDS={
  sydney:[
    {url:bubuSydneyUrl,caption:'♥ 悉尼夜车 · 失落的起点',lock:'藏在悉尼汽车深处的真实回忆'},
    {kind:'sydney-radio',caption:'📡 FM 98.6 · 跨半球电波明信片',lock:'藏在北京客厅书架高处的明信片'}
  ],
  ocean:[
    {kind:'harbour-sail',caption:'⛵ 红丝带号 · 悉尼歌剧院夜航',lock:'藏在悉尼歌剧院帆顶的明信片'},
    {kind:'lighthouse-240',caption:'🗼 霍恩比灯塔 240° · 顺风启航',lock:'藏在北京浴室镜架上的明信片'}
  ],
  book:[
    {kind:'equator-0',caption:'🧭 0° 赤道线 · 告别南十字星',lock:'藏在绘本第 3 页登机岛的邮戳明信片'},
    {kind:'boarding-pass',caption:'✈️ SYD → PEK · 星光登机牌',lock:'藏在 3D 书桌地球仪后的登机明信片'}
  ],
  airport:[
    {kind:'pek-t3',caption:'🛫 北京国际机场 T3 · 纸飞机航线',lock:'藏在玻璃控制室角落的机场明信片'},
    {kind:'airport-reunion',caption:'🎉 03:30 塔顶 · 四熊首次 3D 重逢',lock:'藏在高空行李塔顶背后的重逢明信片'}
  ],
  balcony:[
    {kind:'snail-express',caption:'🐌 慢吞吞蜗牛快递 · 露珠溪',lock:'藏在阳台东南角栏杆旁的明信片'},
    {kind:'balcony-rainbow',caption:'🌈 05:00 清晨 · 阳台彩虹门',lock:'藏在顶层家门花槽里的清晨明信片'}
  ],
  reunion:[
    {url:bubuSydneyUrl,caption:'♥ 起点：悉尼夜车 · 9,000 公里外',lock:'藏在东翼音乐盒高台的起点照片'},
    {url:bubuHomeUrl,finalOnly:true,caption:'♥ 终点：06:00 回到北京的家靠在熊哥哥旁',lock:'完成最终篇章后揭晓珍贵记忆 ♥'}
  ]
}

export function createStoryCore({chapterId,sound,onPauseChange,onLine}){
  // 1. Discovery Banner
  const banner=document.createElement('div')
  banner.className='sc-banner'
  banner.innerHTML='<div class="sc-ico">★</div><div><strong></strong><small></small></div>'
  document.body.append(banner)
  let bannerTimer=null

  function celebrate(title,subtitle='',icon='★'){
    banner.querySelector('.sc-ico').textContent=icon
    banner.querySelector('strong').textContent=title
    banner.querySelector('small').textContent=subtitle
    banner.classList.add('show')
    clearTimeout(bannerTimer)
    bannerTimer=setTimeout(()=>banner.classList.remove('show'),3400)
  }

  // 2. Radio Switch Flash
  const sw=document.createElement('div')
  sw.className='sc-switch'
  sw.innerHTML='<div class="sc-switch-card"><small></small><strong></strong></div>'
  document.body.append(sw)
  let swTimer=null

  function flashSwitch(smallText,strongText){
    sw.querySelector('small').textContent=smallText
    sw.querySelector('strong').textContent=strongText
    sw.classList.add('show')
    clearTimeout(swTimer)
    swTimer=setTimeout(()=>sw.classList.remove('show'),440)
  }

  // 3. Cinematic 1.6s Landmark Reveal Camera Director!
  let reveal=null // {pos, look, elapsed, dur, startPos, startLook}
  const revCam=new T.Vector3()
  const revLook=new T.Vector3()

  function watchReveal(targetPos,targetLook,dur=1.65){
    reveal={
      pos:targetPos.clone(),
      look:targetLook.clone(),
      elapsed:0,
      dur,
      started:false,
      startPos:new T.Vector3(),
      startLook:new T.Vector3()
    }
  }

  function applyRevealCamera(camera,dt){
    if(!reveal)return false
    if(!reveal.started){
      reveal.started=true
      reveal.startPos.copy(camera.position)
      const fwd=new T.Vector3(0,0,-1).applyQuaternion(camera.quaternion)
      reveal.startLook.copy(camera.position).addScaledVector(fwd,8)
      revCam.copy(reveal.startPos)
      revLook.copy(reveal.startLook)
    }
    reveal.elapsed+=dt
    const k=reveal.elapsed/reveal.dur
    if(k>=1){reveal=null;return false}
    // Smooth in -> hold on landmark -> smooth glide back!
    let blend=1
    if(k<.25)blend=T.MathUtils.smoothstep(k,0,.25)
    else if(k>.76)blend=1-T.MathUtils.smoothstep(k,.76,1)
    revCam.lerpVectors(reveal.startPos,reveal.pos,blend)
    revLook.lerpVectors(reveal.startLook,reveal.look,blend)
    camera.position.copy(revCam)
    camera.lookAt(revLook)
    return true
  }

  // 4. Cinematic Dialogue Theatre
  const dlg=document.createElement('div')
  dlg.className='sc-dialogue'
  dlg.hidden=true
  dlg.innerHTML=`
    <div class="sc-avatar"><span class="sc-emoji"></span><span class="sc-badge"></span></div>
    <div class="sc-body">
      <div class="sc-meta"><span class="sc-speaker"></span><span class="sc-place"></span></div>
      <p class="sc-text"></p>
      <div class="sc-next">点击或按空格继续 ▾</div>
    </div>
  `
  document.body.append(dlg)

  let queue=[]
  let activeLine=null
  let revealed=0
  let onComplete=null
  let typeInterval=null

  function isTalking(){return !dlg.hidden}

  function renderLine(line){
    activeLine=line
    const sp=SPEAKERS[line.who]??SPEAKERS.meng
    const av=dlg.querySelector('.sc-avatar')
    av.className='sc-avatar '+sp.cls
    av.querySelector('.sc-emoji').textContent=sp.icon
    av.querySelector('.sc-badge').textContent=sp.badge
    dlg.querySelector('.sc-speaker').textContent=line.name??sp.name
    dlg.querySelector('.sc-place').textContent=line.place??''
    dlg.querySelector('.sc-place').hidden=!line.place
    const textEl=dlg.querySelector('.sc-text')
    textEl.textContent=''
    onLine?.(line)
    revealed=0
    clearInterval(typeInterval)
    typeInterval=setInterval(()=>{
      revealed=Math.min(line.text.length,revealed+2)
      textEl.textContent=line.text.slice(0,revealed)
      if(revealed%6===0)sound?.blip?.(line.who==='bubu'?320:line.who==='meng'?460:390)
      if(revealed>=line.text.length){
        clearInterval(typeInterval)
        typeInterval=null
      }
    },26)
  }

  function advanceDialogue(){
    if(!activeLine)return
    if(revealed<activeLine.text.length){
      clearInterval(typeInterval)
      typeInterval=null
      revealed=activeLine.text.length
      dlg.querySelector('.sc-text').textContent=activeLine.text
      return
    }
    if(queue.length){
      renderLine(queue.shift())
    }else{
      dlg.hidden=true
      activeLine=null
      const cb=onComplete
      onComplete=null
      onPauseChange?.(false)
      cb?.()
    }
  }

  dlg.onclick=advanceDialogue

  function sayDialogue(lines,done){
    if(!lines?.length){done?.();return}
    queue=[...lines]
    onComplete=done??null
    dlg.hidden=false
    onPauseChange?.(true)
    renderLine(queue.shift())
  }

  // 5. 《布布回家手账》 Spoiler-Free Travel Journal + Global Progress + 2-Stage Progressive Hints
  const journal=document.createElement('dialog')
  journal.className='sc-journal'
  document.body.append(journal)
  let detailUnlocked=false

  function closeJournal(){
    if(journal.open)journal.close()
    onPauseChange?.(false)
  }
  journal.addEventListener('cancel',()=>onPauseChange?.(false))

  function openJournal({
    title,
    stageName,
    nudgeHint,
    fullHint,
    buttonsCount,
    buttonsTotal,
    hasSydneyPhoto,
    hasBeijingPhoto,
    sydneyLockText,
    beijingLockText,
    checkpoints=[],
    onReset
  }){
    detailUnlocked=false
    onPauseChange?.(true)
    const profile=readSave()
    const doneSet=new Set(profile.story?.chapters??[])
    const keepsakeSet=new Set(profile.story?.keepsakes??[])
    const totalBtns=Object.values(profile.story?.buttons??{}).reduce((sum,arr)=>sum+(Array.isArray(arr)?arr.length:0),0)
    const specs=CHAPTER_CARDS[chapterId]??CHAPTER_CARDS.sydney

    function renderCard(spec,unlocked,customLock){
      const reallyUnlocked=spec.finalOnly?(profile.story?.bubuHome===true):unlocked
      if(reallyUnlocked){
        const imgSrc=spec.url??makePostcardDataUrl(spec.kind)
        return `<div class="sc-polaroid"><img src="${imgSrc}" alt="${spec.caption}"><span>${spec.caption}</span></div>`
      }
      return `<div class="sc-polaroid"><div class="sc-lock">🔒 ${customLock||spec.lock}</div><span>未发现的旅途明信片</span></div>`
    }

    function draw(){
      const routeHtml=ROUTE_STOPS.map(st=>{
        const isDone=doneSet.has(st.id)
        const isNow=st.id===chapterId
        const isKnown=isDone||isNow||isStoryStarted(st.id)
        return `<div class="sc-stop ${isDone?'done':isNow?'active':isKnown?'':'mystery'}"><i>${isDone?'✓':isKnown?st.icon:'?'}</i><strong>${isKnown?st.label:'？？？'}</strong></div>`
      }).join('')

      const card1=renderCard(specs[0],hasSydneyPhoto,sydneyLockText)
      const card2=renderCard(specs[1],hasBeijingPhoto,beijingLockText)
      const mainKeepsakesCount=ROUTE_STOPS.filter(st=>keepsakeSet.has(st.keepsake)).length
      const keepsakeBadges=ROUTE_STOPS.map(st=>{
        const got=keepsakeSet.has(st.keepsake)
        return `<span class="sc-chip ${got?'got':''}">${got?'✓ '+st.kName:'🔒 未知信物'}</span>`
      }).join('')

      const wardrobeDefs=[
        ['hat','👒 小草帽',6],['shades','🕶️ 飞行墨镜',12],
        ['pack','✈️ 纸飞机背包',20],['crown','👑 归途皇冠',30]
      ]
      const currentProfile=readSave()
      const wornSet=new Set(currentProfile.story?.bubuOutfit??[])
      const outfitHtml=wardrobeDefs.map(([id,label,need])=>{
        const ok=totalBtns>=need
        const on=wornSet.has(id)
        return `<button class="sc-btn ${on?'gold':''}" data-outfit="${id}" ${ok?'':'disabled'} style="opacity:${ok?1:.55}">${ok?(label+(on?' ✓':'')):`🔒 ${need} 纽扣解锁`}</button>`
      }).join('')

      journal.innerHTML=`
        <div class="sc-j-head">
          <h2>📖 布布回家手账 · ${title}</h2>
          <button class="sc-j-close" id="scJClose" aria-label="关闭">×</button>
        </div>
        <div class="sc-route">${routeHtml}</div>
        <div class="sc-global-bar">
          <span>🎒 全 6 章总收集：🎀 <strong>${totalBtns} / 36</strong> 纽扣 · 🏅 <strong>${mainKeepsakesCount} / 6</strong> 归途信物</span>
          <div class="sc-chips">${keepsakeBadges}</div>
        </div>
        <div class="sc-grid">
          <div class="sc-card">
            <h3>当前进度：${stageName}</h3>
            <p>🎀 本章纽扣：<strong>${buttonsCount} / ${buttonsTotal}</strong>　·　📮 本章明信片：<strong>${(hasSydneyPhoto?1:0)+(hasBeijingPhoto?1:0)} / 2</strong></p>
            <div class="sc-hint-box">
              <strong>🔍 观察方向：</strong>${nudgeHint}
              ${detailUnlocked?`<div style="margin-top:8px;padding-top:8px;border-top:1px solid #ffffff22;color:#b8f0ff"><strong>💡 详细解法：</strong>${fullHint}</div>`:''}
            </div>
            <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap">
              ${!detailUnlocked?'<button class="sc-btn" id="scMoreHint">卡住了？看详细解法</button>':''}
            </div>
          </div>
          <div class="sc-card">
            <h3>📮 本章珍藏明信片（不剧透大结局！）</h3>
            <div class="sc-polaroids">${card1}${card2}</div>
          </div>
        </div>
        <div class="sc-card" style="margin-bottom:10px">
          <h3>🎀 布布 3D 换装衣橱（收集红丝带纽扣即时生效）</h3>
          <div style="display:flex;gap:8px;flex-wrap:wrap">${outfitHtml}</div>
        </div>
        <div class="sc-card" style="margin-bottom:10px">
          <h3>🚩 已抵达检查点（防卡死复位）</h3>
          <div style="display:flex;gap:8px;flex-wrap:wrap" id="scCps"></div>
        </div>
        <div class="sc-actions">
          <button class="sc-btn" id="scReset">重玩本章</button>
          <a class="sc-btn" href="./index.html" style="text-decoration:none">回萌萌的家</a>
          <button class="sc-btn gold" id="scResume">继续冒险</button>
        </div>
      `
      journal.querySelector('#scJClose').onclick=closeJournal
      journal.querySelector('#scResume').onclick=closeJournal
      journal.querySelectorAll('[data-outfit]').forEach(btn=>{
        btn.onclick=()=>{
          const id=btn.dataset.outfit
          const nowWorn=new Set(readSave().story?.bubuOutfit??[])
          const next=nowWorn.has(id)?[...nowWorn].filter(x=>x!==id):[...nowWorn,id]
          saveBubuOutfit(next)
          window.dispatchEvent(new CustomEvent('bubu-outfit-change',{detail:next}))
          draw()
        }
      })
      const more=journal.querySelector('#scMoreHint')
      if(more)more.onclick=()=>{detailUnlocked=true;draw()}
      journal.querySelector('#scReset').onclick=()=>{
        if(confirm('确定要清除本章进度重新体验吗？'))onReset?.()
      }
      const cpRow=journal.querySelector('#scCps')
      for(const cp of checkpoints){
        const b=document.createElement('button')
        b.className='sc-btn'
        b.textContent=cp.label
        b.onclick=()=>{closeJournal();cp.go()}
        cpRow.append(b)
      }
    }

    draw()
    if(!journal.open)journal.showModal()
  }

  return {
    celebrate,
    flashSwitch,
    watchReveal,
    applyRevealCamera,
    get isRevealing(){return !!reveal},
    sayDialogue,
    advanceDialogue,
    isTalking,
    openJournal,
    closeJournal,
    get isPaused(){return isTalking()||journal.open},
    photos:{sydney:bubuSydneyUrl,home:bubuHomeUrl}
  }
}

// ===== Q-Key 3D Red-Ribbon Spatial Wayfinder (Zero Clutter, Instant Guidance!) =====
export function createWayfinder(scene){
  const count=22
  const geo=new T.SphereGeometry(.17,8,8)
  const mats=[0xff4b6e,0xffd870,0xff8aa4,0xfff3c4].map(c=>new T.MeshBasicMaterial({color:c,transparent:true,opacity:.92}))
  const wisps=[]
  for(let i=0;i<count;i++){
    const m=new T.Mesh(geo,mats[i%mats.length])
    m.visible=false
    scene.add(m)
    wisps.push(m)
  }
  const beacon=new T.Mesh(
    new T.TorusGeometry(1.1,.12,8,28),
    new T.MeshBasicMaterial({color:0xffd870,transparent:true,opacity:.9})
  )
  beacon.rotation.x=Math.PI/2
  beacon.visible=false
  scene.add(beacon)

  let active=null // {from, to, age, dur}

  function ping(fromPos,targetPos,dur=2.9){
    if(!fromPos||!targetPos)return
    active={from:fromPos.clone().add(new T.Vector3(0,1.2,0)),to:targetPos.clone(),age:0,dur}
    beacon.visible=true
    beacon.position.copy(targetPos)
  }

  function update(dt){
    if(!active)return
    active.age+=dt
    const k=active.age/active.dur
    if(k>=1){
      active=null
      wisps.forEach(w=>w.visible=false)
      beacon.visible=false
      return
    }
    const dist=active.from.distanceTo(active.to)
    const arcH=Math.min(5.5,Math.max(1.8,dist*.24))
    const fade=k>.75?1-(k-.75)/.25:1
    for(let i=0;i<count;i++){
      const phase=((active.age*1.15-i/count)%1+1)%1
      const w=wisps[i]
      w.visible=true
      w.position.lerpVectors(active.from,active.to,phase)
      w.position.y+=Math.sin(phase*Math.PI)*arcH+Math.sin(active.age*7+i)*.14
      const s=(.55+Math.sin(phase*Math.PI)*.75)*fade
      w.scale.setScalar(Math.max(.02,s))
    }
    beacon.rotation.z+=dt*3.5
    beacon.scale.setScalar((1+.22*Math.sin(active.age*7))*fade)
  }

  return {ping,update,get active(){return !!active}}
}

// ===== Nintendo-Style Jump Squash-and-Stretch + Soft Landing Dust Puffs! =====
export function createJumpJuice(scene){
  const dustGeo=new T.SphereGeometry(.2,6,6)
  const dustMat=new T.MeshBasicMaterial({color:0xfff6e5,transparent:true,opacity:.55,depthWrite:false})
  const puffs=[]
  const springs=new WeakMap()

  function puff(pos,n=6){
    for(let i=0;i<n;i++){
      const m=new T.Mesh(dustGeo,dustMat)
      const a=(i/n)*Math.PI*2+Math.random()*.4
      m.position.set(pos.x+Math.cos(a)*.35,pos.y+.12,pos.z+Math.sin(a)*.35)
      scene.add(m)
      puffs.push({m,vx:Math.cos(a)*2.2,vy:.9+Math.random()*.8,vz:Math.sin(a)*2.2,life:.42})
    }
  }

  function trigger(root,sy,pos=null){
    if(root)springs.set(root,{sy,v:0})
    if(pos)puff(pos,sy>1?5:7)
  }

  function step(roots,dt){
    for(const r of roots){
      if(!r)continue
      const sp=springs.get(r)
      if(!sp)continue
      const force=(1-sp.sy)*120
      sp.v=(sp.v+force*dt)*Math.exp(-11*dt)
      sp.sy+=sp.v*dt
      if(Math.abs(1-sp.sy)<.004&&Math.abs(sp.v)<.02){
        r.scale.set(1,1,1);springs.delete(r)
      }else{
        const xz=1/Math.sqrt(Math.max(.5,sp.sy))
        r.scale.set(xz,sp.sy,xz)
      }
    }
    for(let i=puffs.length-1;i>=0;i--){
      const p=puffs[i]
      p.life-=dt
      p.m.position.x+=p.vx*dt;p.m.position.y+=p.vy*dt;p.m.position.z+=p.vz*dt
      p.m.scale.setScalar(Math.max(.01,p.life*2.2))
      if(p.life<=0){scene.remove(p.m);puffs.splice(i,1)}
    }
  }

  return {
    jump(root,pos){trigger(root,1.18,pos)},
    land(root,pos){trigger(root,.82,pos)},
    step
  }
}

// ===== Mysterious Unrevealed Chapter Intro & Dramatic In-Game Title Reveal =====
let activeTitleEl=null
let activeTitleTimer=null

export function showTitleReveal({eyebrow='',title='',subtitle='',theme='warm',duration=3300}){
  if(!title)return
  if(activeTitleEl)activeTitleEl.remove()
  clearTimeout(activeTitleTimer)
  const el=document.createElement('div')
  el.className='sc-title-reveal'+(theme==='nightmare'?' nightmare':'')
  el.innerHTML=`
    <div class="sc-title-reveal-card">
      <small></small>
      <strong></strong>
      <i></i>
      <span></span>
    </div>
  `
  el.querySelector('small').textContent=eyebrow
  el.querySelector('strong').textContent=title
  const subEl=el.querySelector('span')
  subEl.textContent=subtitle
  subEl.hidden=!subtitle
  document.body.append(el)
  activeTitleEl=el
  void el.offsetWidth
  el.classList.add('show')
  activeTitleTimer=setTimeout(()=>{
    el.classList.remove('show')
    setTimeout(()=>{if(activeTitleEl===el){el.remove();activeTitleEl=null}},800)
  },duration)
}

export function setupMysteryIntro({
  chapterId,
  theme='warm',
  realDocTitle='',
  mysteryDocTitle='？？？ · 未知篇章',
  mysterySmall='未知线索',
  mysteryHeading='？？？？',
  mysteryLead='在真正踏入之前，一切仍笼罩在夜色与迷雾之中……',
  mysterySigil='✦',
  mysteryHint='开始游玩后，本章真名将缓缓显现',
  mysteryStartText='',
  mysteryDirectText='',
  revealEyebrow='',
  revealTitle='',
  revealSubtitle='',
  maskLinks=[]
}){
  const intro=document.getElementById('intro')
  const card=intro?.querySelector('.intro-card')
  const startBtn=document.getElementById('start')
  const directBtn=document.getElementById('startDirect')
  const realTitle=realDocTitle||document.title
  const alreadyRevealed=isStoryStarted(chapterId)
  let revealed=alreadyRevealed
  let sigilEl=null,leadEl=null,hintEl=null
  const savedCopy=[]

  // Mask cross-links to other unstarted chapters on the intro screen
  for(const {selector,targetId,mysteryText} of maskLinks){
    const el=document.querySelector(selector)
    if(el&&!isStoryStarted(targetId))el.textContent=mysteryText
  }

  if(alreadyRevealed){
    document.title=realTitle
    card?.querySelectorAll('img[data-real-src]').forEach(img=>{
      if(!img.getAttribute('src'))img.src=img.dataset.realSrc
    })
  }

  if(!alreadyRevealed&&intro&&card){
    document.title=mysteryDocTitle
    intro.classList.add('sc-mystery-intro')
    const smallEl=card.querySelector(':scope > small')
    const h1El=card.querySelector(':scope > h1')
    if(smallEl){smallEl.dataset.real=smallEl.textContent;smallEl.textContent=mysterySmall}
    if(h1El){h1El.dataset.real=h1El.textContent;h1El.textContent=mysteryHeading}

    // Remove/hide cover art images on unstarted Nightmare/Bubu intros so nothing leaks visually
    card.querySelectorAll('.intro-hero img, .intro-photo img').forEach(img=>{
      if(img.getAttribute('src')){
        img.dataset.realSrc=img.getAttribute('src')
        img.removeAttribute('src')
      }
    })

    // Hide spoiler paragraphs/grids inside .intro-copy or directly inside .intro-card until revealed
    const copyBox=card.querySelector('.intro-copy')
    sigilEl=document.createElement('div')
    sigilEl.className='sc-mystery-sigil'+(theme==='nightmare'?' nightmare':'')
    sigilEl.textContent=mysterySigil
    leadEl=document.createElement('p')
    leadEl.className='sc-mystery-lead'
    leadEl.textContent=mysteryLead
    hintEl=document.createElement('div')
    hintEl.className='sc-mystery-hint'
    hintEl.textContent=mysteryHint
    if(copyBox){
      for(const child of [...copyBox.children]){
        child.classList.add('sc-mystery-hide')
        savedCopy.push(child)
      }
      copyBox.prepend(sigilEl,leadEl,hintEl)
    }else{
      const btnsEl=card.querySelector('.intro-btns')
      for(const child of [...card.children]){
        if(child===smallEl||child===h1El||child===btnsEl)continue
        child.classList.add('sc-mystery-hide')
        savedCopy.push(child)
      }
      if(btnsEl)card.insertBefore(sigilEl,btnsEl),card.insertBefore(leadEl,btnsEl),card.insertBefore(hintEl,btnsEl)
      else card.append(sigilEl,leadEl,hintEl)
    }

    if(startBtn&&mysteryStartText){
      startBtn.dataset.real=startBtn.textContent
      startBtn.textContent=mysteryStartText
    }
    if(directBtn&&mysteryDirectText){
      directBtn.dataset.real=directBtn.textContent
      directBtn.textContent=mysteryDirectText
    }
  }

  function reveal(showBanner=true){
    const firstTime=!revealed
    revealed=true
    markStoryStarted(chapterId)
    recordTrip(chapterId.startsWith('nightmare')?'nightmare':'story',realTitle)
    document.title=realTitle
    if(intro&&intro.classList.contains('sc-mystery-intro')){
      intro.classList.remove('sc-mystery-intro')
      const smallEl=card?.querySelector(':scope > small')
      const h1El=card?.querySelector(':scope > h1')
      if(smallEl?.dataset.real)smallEl.textContent=smallEl.dataset.real
      if(h1El?.dataset.real)h1El.textContent=h1El.dataset.real
      card?.querySelectorAll('img[data-real-src]').forEach(img=>{
        img.src=img.dataset.realSrc
      })
      savedCopy.forEach(el=>el.classList.remove('sc-mystery-hide'))
      sigilEl?.remove();leadEl?.remove();hintEl?.remove()
      if(startBtn?.dataset.real)startBtn.textContent=startBtn.dataset.real
      if(directBtn?.dataset.real)directBtn.textContent=directBtn.dataset.real
    }
    if(showBanner){
      showTitleReveal({
        eyebrow:revealEyebrow,
        title:revealTitle||realTitle,
        subtitle:firstTime?(revealSubtitle||'章节真名已揭晓 · 已收录至目录'):revealSubtitle,
        theme,
        duration:firstTime?3600:2600
      })
    }
  }

  return {
    get alreadyRevealed(){return alreadyRevealed},
    reveal
  }
}
