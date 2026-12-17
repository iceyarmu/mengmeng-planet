// Keep the album separate from the small, synchronous world profile.
export const photoLimit=128
export const personalLimit=48
const pending=new Map()
function openDatabase(){
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open('mengmeng.album',1)
    request.onupgradeneeded=()=>request.result.createObjectStore('photos',{keyPath:'id'})
    let blocked=false
    request.onblocked=()=>{
      blocked=true
      reject(new Error('相册被其他页面占用'))
    }
    request.onerror=()=>reject(request.error)
    request.onsuccess=()=>{
      if(blocked)request.result.close()
      else resolve(request.result)
    }
  })
}

async function photos(mode,work){
  const db=await openDatabase()
  try{
    return await new Promise((resolve,reject)=>{
      const transaction=db.transaction('photos',mode)
      let result
      transaction.oncomplete=()=>resolve(result)
      transaction.onabort=()=>reject(transaction.error)
      work(transaction.objectStore('photos'),value=>{result=value})
    })
  }finally{db.close()}
}

function scaled(source,size){
  const canvas=document.createElement('canvas')
  const ratio=Math.min(1,size/Math.max(source.width,source.height))
  canvas.width=Math.max(1,Math.round(source.width*ratio))
  canvas.height=Math.max(1,Math.round(source.height*ratio))
  const context=canvas.getContext('2d')
  context.imageSmoothingQuality='high'
  context.drawImage(source,0,0,canvas.width,canvas.height)
  return canvas
}
function jpeg(canvas,quality){
  return new Promise((resolve,reject)=>{
    canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('照片生成失败')),'image/jpeg',quality)
  })
}

async function savePhoto(id,title,source,taken){
  if(typeof source==='string'){
    if(!/^data:image\/(jpeg|png|webp);base64,/.test(source))return 'error'
    const img=new Image()
    img.src=source
    await img.decode()
    source=img
  }
  if(!source?.width||!source.height||!id)return 'error'
  // Copy WebGL before yielding. Its drawing buffer can be cleared before the next frame.
  const snapshot=scaled(source,1440)
  const [image,thumb]=await Promise.all([jpeg(snapshot,.89),jpeg(scaled(snapshot,420),.81)])
  return photos('readwrite',(store,done)=>{
    // Check capacity and insert in one transaction, including writes from other tabs.
    const keys=store.getAllKeys()
    keys.onsuccess=()=>{
      const list=keys.result
      if(list.includes(id))return done('duplicate')
      if(id.startsWith('snap-')){
        if(list.filter(key=>key.startsWith('snap-')).length>=personalLimit)return done('full')
      }else if(list.length>=photoLimit){
        return done('full')
      }
      store.add({id,title,taken,image,thumb,favorite:false})
      done('saved')
    }
  })
}

export async function remember(id,title,source,taken=Date.now()){
  if(pending.has(id))return 'duplicate'
  const task=savePhoto(id,title,source,taken).catch(error=>error?.name==='QuotaExceededError'?'full':'error')
  pending.set(id,task)
  try{return await task}finally{pending.delete(id)}
}

export async function rememberMoment(id,title,source){
  const status=await remember(id,title,source)
  if(status==='duplicate')return status
  const toast=document.createElement('div')
  toast.setAttribute('role','status')
  toast.textContent={
    saved:'照片已收入成长相册',full:'相册空间不足，请在家中整理随手拍',error:'照片保存失败，请检查浏览器存储权限'
  }[status]
  Object.assign(toast.style,{
    position:'fixed',left:'50%',bottom:'22%',transform:'translateX(-50%)',
    color:'#fff6dd',background:'#3c2b26e6',borderRadius:'18px',padding:'8px 16px',
    fontSize:'13px',width:'max-content',maxWidth:'90vw',zIndex:99,pointerEvents:'none'
  })
  document.body.append(toast)
  setTimeout(()=>toast.remove(),2600)
  return status
}

export async function readPhotos(){
  await Promise.allSettled([...pending.values()])
  return photos('readonly',(store,done)=>{
    const all=store.getAll()
    all.onsuccess=()=>done(all.result.sort((a,b)=>b.taken-a.taken))
  })
}
export async function setFavorite(id,favorite){
  return photos('readwrite',(store,done)=>{
    const lookup=store.get(id)
    lookup.onsuccess=()=>{
      if(!lookup.result)return done(false)
      store.put({...lookup.result,favorite})
      done(true)
    }
  })
}
export async function removeSnap(id){
  if(!id.startsWith('snap-'))return false
  return photos('readwrite',(store,done)=>{
    store.delete(id)
    done(true)
  })
}
