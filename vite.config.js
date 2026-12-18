import {copyFileSync,existsSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {defineConfig,loadEnv} from 'vite'

function localOpenAiProxy(){
  function readConfig(){
    const fresh=loadEnv('development',process.cwd(),'')
    const env={...process.env,...fresh}
    const geminiKey=(env.GEMINI_API_KEY||env.GOOGLE_API_KEY||'').trim()
    const openaiKey=(env.OPENAI_API_KEY||'').trim()
    if(geminiKey){
      return {
        provider:'google',
        key:geminiKey,
        base:'https://generativelanguage.googleapis.com/v1beta/openai',
        model:(env.GEMINI_MODEL||'gemini-2.5-flash-lite').trim()
      }
    }
    if(openaiKey){
      return {
        provider:'openai',
        key:openaiKey,
        base:(env.OPENAI_BASE_URL||'https://api.openai.com/v1').trim().replace(/\/+$/,''),
        model:(env.OPENAI_MODEL||'gpt-4.1-nano').trim()
      }
    }
    return {provider:null,key:'',base:'',model:'gemini-2.5-flash-lite'}
  }
  return {
    name:'mengmeng-local-ai-proxy',
    configureServer(server){
      server.middlewares.use('/api/plush-chat/status',(req,res)=>{
        const {provider,key,model}=readConfig()
        res.setHeader('Content-Type','application/json; charset=utf-8')
        res.end(JSON.stringify({configured:Boolean(key),provider,model}))
      })
      server.middlewares.use('/api/plush-chat',async (req,res,next)=>{
        if(req.method!=='POST')return next()
        const {key,base,model:defaultModel}=readConfig()
        res.setHeader('Content-Type','application/json; charset=utf-8')
        if(!key){
          res.statusCode=503
          res.end(JSON.stringify({error:'未检测到 GEMINI_API_KEY 或 OPENAI_API_KEY，请在 .env.local 或聊天窗口 ⚙️ AI 中填入 Key'}))
          return
        }
        try{
          let raw=''
          for await(const chunk of req)raw+=chunk
          const body=JSON.parse(raw||'{}')
          const upstream=await fetch(`${base}/chat/completions`,{
            method:'POST',
            headers:{
              'Content-Type':'application/json',
              'Authorization':`Bearer ${key}`
            },
            body:JSON.stringify({
              model:body.model||defaultModel,
              messages:Array.isArray(body.messages)?body.messages.slice(-10):[],
              temperature:typeof body.temperature==='number'?body.temperature:.85,
              max_tokens:Math.min(180,Number(body.max_tokens)||130)
            })
          })
          const text=await upstream.text()
          res.statusCode=upstream.status
          res.end(text)
        }catch(err){
          res.statusCode=502
          res.end(JSON.stringify({error:String(err?.message||err)}))
        }
      })
    }
  }
}

function copyChangelog(){
  let outDir='dist'
  return {
    name:'copy-changelog',
    configResolved(config){
      outDir=config.build.outDir||'dist'
    },
    closeBundle(){
      const src=resolve(process.cwd(),'CHANGELOG.md')
      if(!existsSync(src))return
      const destDir=resolve(process.cwd(),outDir)
      mkdirSync(destDir,{recursive:true})
      copyFileSync(src,resolve(destDir,'CHANGELOG.md'))
    }
  }
}

export default defineConfig({
  plugins:[localOpenAiProxy(),copyChangelog()],
  build:{
    rollupOptions:{
      input:[
        'index.html','challenge.html','room.html','park.html','aquarium.html','bay.html','home.html',
        'nightmare1.html','nightmare2.html','nightmare3.html',
        'sydney.html','harbour.html','storybook.html','airport.html','garden.html','reunion.html',
        'adventure.html','blanket.html','fridge.html','bath.html','desk.html','toybox.html','balcony.html','dawn.html'
      ],
      output:{
        manualChunks:{
          three:['three']
        }
      }
    }
  }
})
