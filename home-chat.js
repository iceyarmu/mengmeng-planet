import {readSave,bondTitle,addBond,addDiaryEntry,addPlushMemory,clearPlushMemories} from './world-save.js'
import {roomOf} from './home-world.js'
import './home-chat.css'

const AI_KEY='mengmeng.ai.v1'
const USAGE_KEY='mengmeng.ai.usage.v1'
const pick=arr=>arr[Math.floor(Math.random()*arr.length)]

const GEMINI_URL='https://generativelanguage.googleapis.com/v1beta/openai/chat/completions'
const OPENAI_URL='https://api.openai.com/v1/chat/completions'

const MODEL_PRESETS=[
  {id:'gemini-2.5-flash-lite',url:GEMINI_URL,provider:'google',label:'Gemini 2.5 Flash-Lite · 推荐免费额度',inRate:.1,outRate:.4},
  {id:'gemini-2.5-flash',url:GEMINI_URL,provider:'google',label:'Gemini 2.5 Flash · 更细腻',inRate:.15,outRate:.6},
  {id:'gpt-4.1-nano',url:OPENAI_URL,provider:'openai',label:'OpenAI gpt-4.1-nano · 超省',inRate:.1,outRate:.4},
  {id:'gpt-4o-mini',url:OPENAI_URL,provider:'openai',label:'OpenAI gpt-4o-mini',inRate:.15,outRate:.6}
]

const PERSONAS=[
  {
    role:'毛绒探险队长，热情温暖、喜欢组织大家一起玩、穿宝蓝色LOVE卫衣',
    openings:['嘿嘿，想跟我聊点什么呀？','快来坐近一点，我正想找你说话呢 ♥'],
    secrets:[
      '偷偷告诉你，我其实会把大家的睡姿记在心里，每次半夜醒来都会数一遍是不是都在。',
      '我的蓝色卫衣帽子里，藏过一颗从游乐场带回来的小星星糖纸呢！'
    ]
  },
  {
    role:'稳重温柔的大哥熊，喜欢照顾宝宝熊和布布、穿红蓝格纹衬衫、爱做蜂蜜松饼',
    openings:['嗯，我在听呢，慢慢说就好。','家里很暖和，有什么心事都可以跟我说。'],
    secrets:[
      '其实每次布布半夜发抖，我都会偷偷把手臂垫在它脑袋旁边，让它睡得更踏实。',
      '摩天轮升到最高处那天，我看着你笑的样子，觉得世界真的好大又好温柔。'
    ]
  },
  {
    role:'活泼好奇的小狗毛绒，穿鹅黄小鸭毛衣、有软软垂耳、最喜欢海湾和彩贝风铃',
    openings:['汪呜！你终于来找我聊天啦，耳朵都竖起来咯！','嘿嘿！要不要听我讲今天的新发现？'],
    secrets:[
      '偷偷说…我其实会偷偷把耳朵贴在窗户上，分辨今天吹进来的风是不是从海湾来的！',
      '有一次我想帮熊哥哥偷尝松饼糖浆，结果把小鸭毛衣沾得黏糊糊的，嘘——别告诉他！'
    ]
  },
  {
    role:'团宠小小熊，戴暖红围巾、爱抱抱、爱小星星夜灯和蜂蜜蛋糕，软萌奶气',
    openings:['嘿嘿，你蹲下来一点嘛，宝宝熊想跟你讲悄悄话~','抱一下再聊好不好呀 ♥'],
    secrets:[
      '其实床边的星星夜灯亮起来时，我会偷偷跟它说晚安，然后祈祷明天大家也一直在一起。',
      '我把最喜欢的小圆球藏在枕头边，谁难过的时候我就借给谁玩！'
    ]
  },
  {
    role:'跨越九千公里从悉尼回到北京家的焦糖卷毛绒小熊，戴深红缎带蝴蝶结和红心耳标，温柔重情',
    openings:['能这样面对面跟你聊天，真像拆开一份暖暖的礼物 ♥','红丝带系好啦，想聊点什么呀？'],
    secrets:[
      '在悉尼那辆漆黑的夜车里，其实只要听见 FM 98.6 里的一点沙沙声，我就知道自己一定能回家。',
      '回到北京的第一个清晨，我靠在熊哥哥旁边，悄悄数了自己现在的距离：零公里 ♥'
    ]
  },
  {
    role:'蓬松可爱的西兰花毛绒玩偶「菜花」，顶着饱满深绿大花球、浅黄绿茎干上有弯眉豆眼和小勾鼻，穿蓝白格子短裙，性格温柔治愈、爱晒太阳、和胡萝卜是最好的蔬菜搭档',
    openings:['嘿嘿，我的大花球晒得暖烘烘的，想聊点什么呀 🥦','坐过来歇一会儿吧，我正和胡萝卜聊今天的阳光呢 ♥'],
    secrets:[
      '偷偷告诉你，我其实每天都会偷偷照镜子整理顶上那一大蓬西兰花卷，生怕睡扁了一边！',
      '每次胡萝卜跑太快差点摔跤，我都会伸出小细手第一时间扶住它，不过它总说自己是故意滑铲的~'
    ]
  },
  {
    role:'元气满满的高挑橘红胡萝卜毛绒玩偶「胡萝卜」，表面有深橘短条纹肌理、圆圆豆豆眼和弯笑嘴，穿绿色竖条纹短裤，性格开朗爱运动、爱和菜花结伴探险',
    openings:['嗨呀！阳光能量 100% 的胡萝卜报到 🥕✨ 今天玩点什么？','看我的绿条纹短裤！随时准备好陪你聊天或者出门探险啦 ♥'],
    secrets:[
      '其实我头顶尖尖最怕挠痒痒了，每次微风吹过都忍不住想笑出来！',
      '每次跟菜花并排合影，我都会悄悄踮一点点脚尖，让自己看起来更高更神气一点，嘘——别拆穿我！'
    ]
  }
]

function loadAiCfg(){
  try{
    const raw=JSON.parse(localStorage.getItem(AI_KEY))
    if(raw&&typeof raw==='object')return {
      url:String(raw.url||GEMINI_URL),
      key:String(raw.key||''),
      model:String(raw.model||'gemini-2.5-flash-lite')
    }
  }catch{}
  return {url:GEMINI_URL,key:'',model:'gemini-2.5-flash-lite'}
}
function saveAiCfg(cfg){
  try{localStorage.setItem(AI_KEY,JSON.stringify(cfg))}catch{}
}
function todayKey(){
  return new Date().toISOString().slice(0,10)
}
function readUsage(){
  try{
    const u=JSON.parse(localStorage.getItem(USAGE_KEY))
    if(u&&u.day===todayKey())return u
  }catch{}
  return {day:todayKey(),turns:0,promptTokens:0,completionTokens:0}
}
function addUsage(pt=0,ct=0){
  const u=readUsage()
  u.turns++
  u.promptTokens+=pt
  u.completionTokens+=ct
  try{localStorage.setItem(USAGE_KEY,JSON.stringify(u))}catch{}
  return u
}
function estimateCny(u,modelId){
  const p=MODEL_PRESETS.find(m=>m.id===modelId)??MODEL_PRESETS[0]
  const usd=(u.promptTokens/1e6)*p.inRate+(u.completionTokens/1e6)*p.outRate
  return usd*7.2
}

// Offline light personal-fact extraction so plushies remember you even without API key!
function extractOfflineMemory(text){
  const patterns=[
    /(?:我叫|叫我|我的名字是)([\u4e00-\u9fa5A-Za-z0-9]{1,10})/,
    /(?:我最喜欢吃|我喜欢吃|我爱吃)([\u4e00-\u9fa5A-Za-z0-9]{2,12})/,
    /(?:我最喜欢|我喜欢)([\u4e00-\u9fa5A-Za-z0-9]{2,12})/,
    /(?:我养了一只|我家有只|我养了)([\u4e00-\u9fa5A-Za-z0-9]{2,12})/
  ]
  for(const re of patterns){
    const m=text.match(re)
    if(m)return m[0].replace(/^我/,'主人')
  }
  return null
}

export function createChat({actors,living,life,getPlayer,getSave,refresh}){
  const panel=document.createElement('section')
  panel.className='mm-chat-panel'
  panel.hidden=true
  panel.setAttribute('aria-label','和毛绒伙伴聊天')
  panel.innerHTML=`
    <div class="mm-chat-top">
      <img alt="">
      <div class="mm-chat-meta"><strong></strong><small></small></div>
      <div class="mm-chat-tools">
        <button type="button" data-act="snack" title="喂一份小零食">🍪 喂食</button>
        <button type="button" data-act="ball" title="在地毯上抛球玩">⚽ 抛球</button>
        <button type="button" data-act="ai" title="查看毛绒记住的关于你的小事">🧠 记忆</button>
        <button type="button" class="mm-chat-close" data-act="close" aria-label="关闭聊天">×</button>
      </div>
    </div>
    <div class="mm-chat-ai-cfg" hidden>
      <div style="font-weight:800;color:#6c3b1e">🧠 毛绒记忆小本本（聊过的小事它们都会悄悄记住）</div>
      <div class="mm-ai-mem" data-ai="mem"></div>
      <div class="mm-chat-ai-row">
        <small>试试告诉它「我叫… / 我最喜欢吃…」</small>
        <button type="button" data-act="memClear">清空记忆</button>
      </div>
      <details style="margin-top:2px;font-size:11.5px;color:#8c5d3a">
        <summary style="cursor:pointer;font-weight:700">高级：以后接入外部大模型（可选）</summary>
        <div style="display:grid;gap:6px;margin-top:6px">
          <div class="mm-ai-status" data-ai="status"></div>
          <div class="mm-ai-presets"></div>
          <input data-ai="url" placeholder="API 地址">
          <input data-ai="model" placeholder="模型名">
          <input data-ai="key" type="password" placeholder="API Key（可选）">
          <div class="mm-chat-ai-row">
            <small data-ai="usage"></small>
            <button type="button" data-act="aiClear">清 Key</button>
            <button type="button" data-act="aiSave" style="background:#147c78;color:#fff">保存</button>
          </div>
        </div>
      </details>
    </div>
    <div class="mm-chat-log"></div>
    <div class="mm-chat-chips"></div>
    <form class="mm-chat-form">
      <input type="text" maxlength="100" placeholder="打字跟它聊聊，或点上面的话题…">
      <button type="submit">发送</button>
    </form>
  `
  document.body.append(panel)

  const avatarEl=panel.querySelector('.mm-chat-top img')
  const nameEl=panel.querySelector('.mm-chat-meta strong')
  const bondEl=panel.querySelector('.mm-chat-meta small')
  const logEl=panel.querySelector('.mm-chat-log')
  const chipsEl=panel.querySelector('.mm-chat-chips')
  const formEl=panel.querySelector('.mm-chat-form')
  const inputEl=formEl.querySelector('input')
  const aiBox=panel.querySelector('.mm-chat-ai-cfg')
  const aiStatus=aiBox.querySelector('[data-ai="status"]')
  const aiPresets=aiBox.querySelector('.mm-ai-presets')
  const aiUrl=aiBox.querySelector('[data-ai="url"]')
  const aiModel=aiBox.querySelector('[data-ai="model"]')
  const aiKey=aiBox.querySelector('[data-ai="key"]')
  const aiMem=aiBox.querySelector('[data-ai="mem"]')
  const aiUsage=aiBox.querySelector('[data-ai="usage"]')
  const ballBtn=panel.querySelector('[data-act="ball"]')

  let target=null
  let history=[]
  let busy=false
  let lastSendAt=0
  let localProxy={configured:false,provider:null,model:'gemini-2.5-flash-lite'}

  async function probeProxy(){
    try{
      const r=await fetch('/api/plush-chat/status')
      if(r.ok){
        const j=await r.json()
        if(typeof j.configured==='boolean')localProxy=j
      }
    }catch{
      localProxy={configured:false,provider:null,model:'gemini-2.5-flash-lite'}
    }
    updateHeader()
    if(!aiBox.hidden)renderAiPanel()
  }
  if(import.meta.env.DEV)probeProxy()

  function aiMode(){
    const cfg=loadAiCfg()
    if(cfg.key)return {enabled:true,via:'browser',model:cfg.model||'gemini-2.5-flash-lite'}
    if(localProxy.configured){
      const preset=MODEL_PRESETS.find(m=>m.id===cfg.model)
      const model=preset&&preset.provider===localProxy.provider?cfg.model:(localProxy.model||'gemini-2.5-flash-lite')
      return {enabled:true,via:'proxy',provider:localProxy.provider,model}
    }
    return {enabled:false,via:'offline',model:cfg.model||'gemini-2.5-flash-lite'}
  }

  function updateHeader(){
    if(!target)return
    const save=readSave()
    const score=save.social?.bonds?.[target.id]??12
    const mode=aiMode()
    nameEl.textContent=target.name+(mode.enabled?` · ✨${mode.model}`:'')
    bondEl.textContent=`♥ 亲密度 ${score} · ${bondTitle(score)}`
    ballBtn.hidden=target===getPlayer()
  }

  function renderAiPanel(){
    const cfg=loadAiCfg()
    const mode=aiMode()
    const u=readUsage()
    const cny=estimateCny(u,mode.model)
    aiUrl.value=cfg.url
    aiModel.value=cfg.model||localProxy.model||'gemini-2.5-flash-lite'
    aiKey.value=cfg.key
    const provLabel=mode.provider==='google'?'Google Gemini':'OpenAI'
    aiStatus.textContent=mode.via==='proxy'
      ? `✅ 已通过本地 .env.local 代理连通 ${provLabel}（当前模型：${mode.model}，Key 不暴露在前端）`
      : mode.via==='browser'
      ? `✅ 已使用浏览器本地 Key 连通（当前模型：${mode.model}，仅保存在本机浏览器）`
      : '💡 当前为离线温暖对话模式。可在 Google AI Studio 免费申请 Gemini Key，填入 .env.local（GEMINI_API_KEY）或直接贴在下方保存即可开启！'
    aiPresets.replaceChildren()
    for(const p of MODEL_PRESETS){
      const b=document.createElement('button')
      b.type='button'
      b.textContent=p.label
      if(aiModel.value===p.id)b.className='active'
      b.onclick=()=>{
        aiUrl.value=p.url
        aiModel.value=p.id
        saveAiCfg({...loadAiCfg(),url:p.url,model:p.id})
        renderAiPanel()
        updateHeader()
      }
      aiPresets.append(b)
    }
    const mems=readSave().social?.memories??[]
    aiMem.replaceChildren()
    const label=document.createElement('strong')
    label.style.cssText='font-size:11px;color:#7a4b2a'
    label.textContent=`🧠 长期记忆(${mems.length}/12)：`
    aiMem.append(label)
    if(!mems.length){
      const s=document.createElement('span')
      s.textContent='聊聊你的名字、喜好或小事，它们会悄悄记住~'
      aiMem.append(s)
    }else{
      for(const m of mems.slice(0,6)){
        const s=document.createElement('span')
        s.textContent=m
        aiMem.append(s)
      }
    }
    aiUsage.textContent=`今日AI ${u.turns} 句 · 约 ¥${cny.toFixed(3)}`
  }

  function appendMsg(role,text){
    const div=document.createElement('div')
    div.className='mm-chat-msg '+role
    div.textContent=text
    logEl.append(div)
    logEl.scrollTop=logEl.scrollHeight
  }

  function setChips(items){
    chipsEl.replaceChildren()
    for(const [label,run] of items){
      const btn=document.createElement('button')
      btn.type='button'
      btn.textContent=label
      btn.onclick=run
      chipsEl.append(btn)
    }
  }

  function defaultChips(){
    return [
      ['💭 今天心情怎么样？',()=>sendTopic('今天心情怎么样？','mood')],
      ['🤫 讲个小秘密',()=>sendTopic('悄悄讲一个小秘密吧！','secret')],
      ['🌟 聊聊最近的回忆',()=>sendTopic('还记得我们一起去过的地方吗？','memory')],
      ['🤗 想要一个抱抱',()=>sendTopic('好想抱抱你呀！','hug')]
    ]
  }

  function localReply(actor,userText,topic=''){
    const id=actor.id
    const save=getSave()
    const st=life.stats(id)
    const mems=save.social?.memories??[]
    const t=userText.toLowerCase()

    if(topic==='secret'||/秘密|悄悄/.test(t)){
      return {emotion:'shy',text:pick(PERSONAS[id].secrets),follow:[
        ['♥ 我会帮你保密的！',()=>sendTopic('放心，我一定帮你保密 ♥','love')],
        ['🍪 奖励你一块饼干！',()=>{living.feedSnack(actor,'cookie');updateHeader()}]
      ]}
    }
    if(topic==='mood'||/心情|怎么样|开心吗/.test(t)){
      if(st.food<40)return {emotion:'curious',text:'其实小肚子有点咕噜噜啦，要是有蜂蜜小饼干就满分开心咯 🍪',follow:[
        ['🍪 马上喂你吃！',()=>{living.feedSnack(actor,'cookie');updateHeader();appendMsg('plush','哇谢谢投喂！现在开心到冒泡泡啦 ♥')}],
        ['💭 下次一起做松饼',()=>sendTopic('一会儿大家一起吃松饼吧！','food')]
      ]}
      if(st.energy<40)return {emotion:'sleepy',text:'有点点犯困啦，脑袋软乎乎的…不过有你在旁边陪着，还是很开心 💤',follow:[
        ['🌙 乖乖去睡一觉吧',()=>sendTopic('困了就去床上盖被子歇会儿吧','sleep')],
        ['🤗 靠在我身边眯会儿',()=>sendTopic('靠在我身边歇会儿吧','hug')]
      ]}
      const skyLine=st.sky==='rain'?'听着窗外的雨声，待在暖暖的屋里心情超级好 🌧️'
        :st.sky==='snow'?'窗外在飘雪呢！心里像揣了小暖炉一样开心 ❄️'
        :'今天阳光暖烘烘的，能跟你聊聊天就是最棒的时刻啦 ☀️'
      return {emotion:'happy',text:skyLine,follow:[
        ['🎶 来听首歌摇摆一下',()=>sendTopic('一起听歌跳舞吧！','music')],
        ['🤫 讲个小秘密',()=>sendTopic('讲一个小秘密吧！','secret')]
      ]}
    }
    if(topic==='memory'||/回忆|冒险|海湾|游乐场|悉尼|布布|记住/.test(t)){
      if(/记住|记得我/.test(t)&&mems.length){
        return {emotion:'happy',text:`当然记得呀！我小本本上还写着「${mems[0]}」呢 ♥`}
      }
      if(id===4||/悉尼|9000|电波/.test(t)){
        return {emotion:'cozy',text:'从悉尼夜车听到 FM 98.6 那一刻起，走了九千公里，终于能安安静静靠在大家身边啦 ♥'}
      }
      if(save.wishes?.chime==='done'&&id===2){
        return {emotion:'happy',text:'最难忘在海湾一起找三枚彩贝啦！现在风一吹，客厅里真的有浪花在唱歌 🐚'}
      }
      if(save.wishes?.wheel==='done'&&id===1){
        return {emotion:'cozy',text:'游乐场摩天轮最高处的那片玫瑰色晚霞，我一直都记得，合照就摆在门边呢。'}
      }
      if(save.wishes?.lamp==='done'&&id===3){
        return {emotion:'happy',text:'你送我的星星夜灯现在每晚都陪着我，我再也不怕黑啦 ✨'}
      }
      if(id===5||/菜花|西兰花/.test(t)){
        return {emotion:'cozy',text:'顶着蓬松深绿大花球、穿着蓝白格子裙，和胡萝卜还有大家住在一起，每天都像阳光蔬菜园一样暖 🥦♥'}
      }
      if(id===6||/胡萝卜|萝卜/.test(t)){
        return {emotion:'cheer',text:'穿着绿条纹短裤和菜花并肩探险最开心啦！不管是海湾还是游乐场，橘红小太阳随时出发 🥕✨'}
      }
      if(save.shells?.length>0||save.park?.length>0){
        return {emotion:'cheer',text:`我们已经在海湾捡了 ${save.shells.length} 枚金贝壳，游乐场拿到 ${save.park.length} 枚印章啦！下次还一起去探险吧 ✨`}
      }
      return {emotion:'curious',text:'我们还可以去游乐场坐摩天轮、去海湾听浪花，或者翻开冒险故事书！每次有你一起都很期待 ✨'}
    }
    if(topic==='hug'||/抱抱|贴贴|蹭/.test(t)){
      return {emotion:'hug',text:pick([
        '张开双臂——软绵绵的毛绒大抱抱送给你 ♥ 充电 100%！',
        '蹭蹭你~无论什么时候，只要你需要抱抱我都在这里 ♥'
      ])}
    }
    if(/累|难过|烦|压力|哭|不开心|辛苦/.test(t)){
      return {emotion:'cozy',text:pick([
        '辛苦啦，快把脑袋靠过来歇一会儿吧。什么都不用想，今天只需要软乎乎地待着 ♥',
        '摸摸你的手心~哪怕外面有乌云，我们这个温暖的小客厅永远亮着灯等你。'
      ])}
    }
    if(/喜欢|爱|可爱|棒|夸/.test(t)){
      return {emotion:'shy',text:pick([
        '呜哇…突然这么直球夸我，脸蛋都要热起来啦！我也超级超级喜欢你 ♥',
        '嘿嘿，耳朵尖都变粉了啦~那我们拉钩，一直做最好的毛绒伙伴！'
      ])}
    }
    if(topic==='food'||/饿|吃|饼干|松饼|蛋糕|零食/.test(t)){
      return {emotion:'happy',text:'一说到蜂蜜松饼和酥脆小饼干，耳朵就自动竖起来啦！点上面的「🍪 喂食」就能直接喂我哦~'}
    }
    if(topic==='music'||/歌|音乐|钢琴|跳舞|唱/.test(t)){
      return {emotion:'dance',text:'叮咚叮咚~只要客厅响起彩虹钢琴或留声机，我就忍不住跟着节拍晃脑袋 🎶'}
    }
    if(topic==='sleep'||/晚安|睡|困/.test(t)){
      return {emotion:'sleepy',text:'晚安呀~祝你今晚也梦见软绵绵的月亮和小星星 🌙💤'}
    }
    if(/你好|嗨|早安|晚上好|在吗/.test(t)){
      return {emotion:'happy',text:pick(['嗨呀！我一直都在客厅等你呢 ♥','在的在的！只要你喊我，我马上转头看你 ✨'])}
    }
    return {
      emotion:pick(['happy','curious','cozy']),
      text:pick([
        `嗯嗯，听你这么说好有意思呀！${actor.name}正竖起耳朵认真听着呢 ✨`,
        '嘿嘿，跟你待在客厅里随便聊点什么都觉得好治愈 ♥',
        '原来如此~那等会儿要不要一起去沙发坐会儿，或者玩会儿抛球？'
      ])
    }
  }

  async function callAi(actor,userText){
    const mode=aiMode()
    if(!mode.enabled)return null
    const cfg=loadAiCfg()
    const save=readSave()
    const st=life.stats(actor.id)
    const room=roomOf(actor.pos).name
    const bond=save.social?.bonds?.[actor.id]??12
    const mems=(save.social?.memories??[]).slice(0,6)
    const memBlock=mems.length?`\n你记住的关于主人的长期记忆：${mems.join('；')}。`:''
    const sys=`你是毛绒玩具「${actor.name}」，${PERSONAS[actor.id].role}。
当前状态：在${room}，游戏时间 ${Math.floor(st.hour)}点，窗外天气${st.sky==='rain'?'下雨':st.sky==='snow'?'飘雪':'晴朗'}，饱食度${Math.round(st.food)}，精力${Math.round(st.energy)}，和用户亲密度${bond}/100（${bondTitle(bond)}）。${memBlock}
规则：用极其温柔可爱、简短自然的口语回复（1~2句，不超过52字），有真实毛绒伙伴的“活人感”。
1. 请在回复最开头加一个情感标签：[happy] [shy] [sleepy] [curious] [cheer] [hug] [cozy] [dance] 之一。
2. 如果用户刚才提到了值得记住的个人信息（如名字、爱好、宠物、心愿、近况），可在末尾附一个 [mem:简短记忆12字内]，否则不加。`
    const messages=[
      {role:'system',content:sys},
      ...history.slice(-6),
      {role:'user',content:userText}
    ]
    const ctrl=new AbortController()
    const timer=setTimeout(()=>ctrl.abort(),12000)
    try{
      const endpoint=mode.via==='proxy'?'/api/plush-chat':cfg.url
      const headers={'Content-Type':'application/json'}
      if(mode.via==='browser')headers.Authorization='Bearer '+cfg.key
      const res=await fetch(endpoint,{
        method:'POST',
        headers,
        body:JSON.stringify({model:mode.model,messages,temperature:.85,max_tokens:130}),
        signal:ctrl.signal
      })
      clearTimeout(timer)
      if(!res.ok)return null
      const data=await res.json()
      const usage=data?.usage
      addUsage(usage?.prompt_tokens||420,usage?.completion_tokens||60)
      const raw=data?.choices?.[0]?.message?.content?.trim()
      if(!raw)return null
      let body=raw
      let memory=null
      const memMatch=body.match(/\[mem:([^\]]+)\]\s*$/i)
      if(memMatch){
        memory=memMatch[1].trim()
        body=body.slice(0,memMatch.index).trim()
      }
      const m=body.match(/^\[(happy|shy|sleepy|curious|surprised|cheer|hug|cozy|dance)\]\s*/i)
      const emotion=m?m[1].toLowerCase():'happy'
      const text=m?body.slice(m[0].length).trim():body
      return {emotion,text,memory}
    }catch{
      clearTimeout(timer)
      return null
    }
  }

  async function sendTopic(userText,topic=''){
    if(!target||busy||!userText.trim())return
    const now=performance.now()
    if(now-lastSendAt<1200)return
    lastSendAt=now
    const clean=userText.trim()
    busy=true
    appendMsg('user',clean)
    history.push({role:'user',content:clean})
    living.noteUserActivity()

    let savedMem=null
    const offlineFact=extractOfflineMemory(clean)
    if(offlineFact&&addPlushMemory(offlineFact))savedMem=offlineFact

    const activeTarget=target
    let reply=null
    if(!topic&&aiMode().enabled){
      const typing=document.createElement('div')
      typing.className='mm-chat-msg plush'
      typing.textContent=activeTarget.name+'歪着头想了想…'
      logEl.append(typing)
      logEl.scrollTop=logEl.scrollHeight
      reply=await callAi(activeTarget,clean)
      typing.remove()
    }
    busy=false
    if(!target||target!==activeTarget)return
    if(!reply)reply=localReply(activeTarget,clean,topic)

    if(reply.memory&&addPlushMemory(reply.memory))savedMem=reply.memory
    appendMsg('plush',reply.text)
    if(savedMem)appendMsg('note',`✨ ${target.name}悄悄记住了：${savedMem}`)
    history.push({role:'assistant',content:reply.text})
    living.applyEmotion(target,reply.emotion,reply.text)
    addBond(target.id,2)
    if(history.length===2){
      addDiaryEntry({icon:'💬',actorId:target.id,text:`和${target.name}聊了会儿天，它说：「${reply.text.slice(0,32)}」`})
    }
    updateHeader()
    if(!aiBox.hidden)renderAiPanel()
    refresh?.()
    setChips(reply.follow??defaultChips())
  }

  function open(actor){
    if(!actor||actor.locked)return
    target=actor
    history=[]
    aiBox.hidden=true
    const img=actor.button?.querySelector('img')
    if(img)avatarEl.src=img.src
    avatarEl.alt=actor.name
    if(import.meta.env.DEV)probeProxy()
    updateHeader()
    logEl.replaceChildren()
    const greet=pick(PERSONAS[actor.id].openings)
    appendMsg('plush',greet)
    setChips(defaultChips())
    panel.hidden=false
    document.body.classList.add('chatting')
    living.applyEmotion(actor,'happy',greet)
  }

  function close(){
    if(!target)return
    target=null
    panel.hidden=true
    document.body.classList.remove('chatting')
  }

  panel.addEventListener('click',e=>{
    const act=e.target.closest('button')?.dataset?.act
    if(!act)return
    if(act==='close')return close()
    if(act==='snack'&&target){
      living.feedSnack(target)
      appendMsg('plush','咔哧咔哧~谢谢投喂，太好吃啦 ♥')
      updateHeader()
      return
    }
    if(act==='ball'&&target){
      const friend=target
      close()
      living.startBallToss(friend)
      return
    }
    if(act==='ai'){
      aiBox.hidden=!aiBox.hidden
      if(!aiBox.hidden){probeProxy();renderAiPanel()}
      return
    }
    if(act==='aiSave'){
      saveAiCfg({
        url:aiUrl.value.trim()||GEMINI_URL,
        model:aiModel.value.trim()||'gemini-2.5-flash-lite',
        key:aiKey.value.trim()
      })
      aiBox.hidden=true
      updateHeader()
      const mode=aiMode()
      appendMsg('plush',mode.enabled?`✨ 已切换到 ${mode.model} 自由聊模式！想跟我说什么呀~`:'已保存设置，当前使用温暖离线聊天模式 ♥')
      return
    }
    if(act==='aiClear'){
      aiKey.value=''
      saveAiCfg({url:GEMINI_URL,model:'gemini-2.5-flash-lite',key:''})
      renderAiPanel()
      updateHeader()
      appendMsg('plush','已清空浏览器里的 API Key ♥')
      return
    }
    if(act==='memClear'){
      clearPlushMemories()
      renderAiPanel()
      appendMsg('note','已清空长期记忆小本本')
    }
  })

  formEl.onsubmit=e=>{
    e.preventDefault()
    const val=inputEl.value.trim()
    if(!val)return
    inputEl.value=''
    sendTopic(val)
  }

  addEventListener('keydown',e=>{
    if(e.code==='Escape'&&!panel.hidden)close()
  })

  return {open,close,get active(){return !panel.hidden}}
}
