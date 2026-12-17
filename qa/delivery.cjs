// The movie writer uses one sample per chunk and no frame reordering. Decode
// every AVC frame and check timing and luminance while making a share copy.
// The original 48 kHz AAC packets are passed through unchanged.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const cuts=require('./sequence.cjs').map(row=>row[1]*40)

async function deliver(){
 const file=process.argv[2]||'Vesper-Cinematic.mp4',out=process.argv[3]||'Vesper-Share.mp4'
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu']})
 try{
   const p=await b.newPage()
   p.on('console',msg=>console.log(msg.text().slice(0,168)))
   await p.goto(pathToFileURL(path.resolve('vendor/THREE-LICENSE.txt')).href)
   await p.setContent('<input type="file">')
   await p.setInputFiles('input',path.resolve(file))
   const dl=p.waitForEvent('download',{timeout:600000}).catch(()=>null)
   const result=await p.evaluate(async({source,cuts,bitrate})=>{
     const base=new Uint8Array(await document.querySelector('input').files[0].arrayBuffer())
     const view=new DataView(base.buffer)
     const pack=(0,eval)('('+source+')')
     const box=(pos,name,n=0)=>{
       const stop=pos<0?base.length:pos+view.getUint32(pos)
       for(let i=pos<0?0:pos+8;i<stop;){
         const size=view.getUint32(i)
         if(size<8||i+size>stop)throw Error('Invalid MP4 box at '+i)
         if(String.fromCharCode(...base.subarray(i+4,i+8))===name&&n--===0)return i
         i+=size
       }
       throw Error('No '+name+' inside '+pos)
     }
     function track(id){
       const trak=box(box(-1,'moov'),'trak',id)
       const table=box(box(box(trak,'mdia'),'minf'),'stbl')
       const sizes=box(table,'stsz'),count=view.getUint32(sizes+16)
       const offsets=box(table,'stco')
       const descBox=box(table,'stsd')
       const descStart=descBox+16+(!id?86:36)
       const config=base.subarray(descStart+(!id?8:34),descStart+(!id?view.getUint32(descStart):36))
       const keys=[]
       if(!id){
         const stss=box(table,'stss')
         for(let i=0;i<view.getUint32(stss+12);i++)keys.push(view.getUint32(stss+16+i*4))
       }
       const frames=Array.from({length:count},(_,i)=>{
         const start=view.getUint32(offsets+16+i*4),len=view.getUint32(sizes+20+i*4)
         if(!len||start+len>base.length)throw Error('Truncated chunk '+i)
         return base.subarray(start,start+len)
       })
       return {frames,keys,desc:config}
     }
     const input=track(0),audio=track(1)
     if(input.desc[0]!==1||audio.desc[0]!==0x11||audio.desc[1]!==0x90)throw Error('Unexpected codec header '+[...input.desc.slice(0,3)]+' / '+[...audio.desc])
     const video={frames:[],keys:[],desc:null}
     const small=document.createElement('canvas'),width=1280,height=720
     small.width=width;small.height=height
     const ctx=small.getContext('2d',{alpha:false})
     ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high'
     const watch=document.createElement('canvas')
     watch.width=64;watch.height=36
     const pixels=watch.getContext('2d',{willReadFrequently:true})
     let issue=null,seen=0,prior=null
     const error=e=>{issue=e.message}
     const encode=new VideoEncoder({error,output:(chunk,meta)=>{
       if(meta.decoderConfig?.description)video.desc=new Uint8Array(meta.decoderConfig.description)
       const bytes=new Uint8Array(chunk.byteLength)
       if(Math.round(chunk.timestamp*60/1e6)!==video.frames.length)issue='Non-sequential output'
       if(chunk.type==='key')video.keys.push(video.frames.length+1)
       chunk.copyTo(bytes);video.frames.push(bytes)
     }})
     encode.configure({codec:'avc1.640020',width,height,framerate:60,bitrate,latencyMode:'quality',
       hardwareAcceleration:'prefer-software',avc:{format:'avc'}})
     const luma=[],deltas=[]
     const decode=new VideoDecoder({error,output:f=>{
       try{
         const i=seen++
         if(f.displayWidth!==1920||f.displayHeight!==1080||Math.round(f.timestamp*60/1e6)!==i)throw Error('Frame timing or size error at '+i)
         ctx.drawImage(f,0,0,width,height)
         const down=new VideoFrame(small,{timestamp:f.timestamp,duration:16667})
         encode.encode(down,{keyFrame:input.keys.includes(i+1)})
         down.close()
         pixels.drawImage(small,0,0,64,36)
         const data=pixels.getImageData(0,0,64,36).data
         let sum=0,diff=0
         for(let j=0;j<data.length;j+=4){
           sum+=(data[j]+2*data[j+1]+data[j+2])/4
           if(prior)diff+=Math.abs(data[j+1]-prior[j+1])
         }
         prior=data
         luma.push(+(sum/2304).toFixed(3))
         deltas.push(+(diff/2304).toFixed(3))
         if(seen%960===0)console.log('Decoded and sampled '+seen+' frames')
       }catch(e){error(e)}finally{f.close()}
     }})
     decode.configure({codec:'avc1.64002a',description:input.desc})
     for(let i=0;i<input.frames.length;i++){
       if(issue)throw Error(issue)
       const item=new EncodedVideoChunk({type:input.keys.includes(i+1)?'key':'delta',
         timestamp:Math.round(i*1e6/60),duration:16667,data:input.frames[i]})
       decode.decode(item)
       // Only flush at IDR boundaries so the next submitted frame is independent.
       if(input.keys.includes(i+2)||i===input.frames.length-1){
         await decode.flush();await encode.flush()
       }
     }
     decode.close();encode.close()
     if(issue)throw Error(issue)
     const blob=pack(video,audio,width,height),link=document.createElement('a')
     link.download='share.mp4';link.href=URL.createObjectURL(blob);link.click()
     const greatest=deltas.map((x,i)=>[x,i]).filter(([x,i])=>!cuts.includes(i)).sort((a,b)=>b[0]-a[0]).slice(0,8)
     const holds=deltas.flatMap((x,i)=>x===0&&i>=36&&i<3798?[i]:[])
     return {frames:video.frames.length,audio:audio.frames.length,size:blob.size,seen,greatest,holds,luma,deltas}
   },{source:require('./mp4.cjs').toString(),cuts,bitrate:+(process.env.RATE||5590000)})
   const {luma,deltas,...stats}=result
   const visible=luma.slice(36,-42)
   console.log({...stats,min:Math.min(...visible),max:Math.max(...visible)})
   fs.mkdirSync('artifacts',{recursive:true})
   fs.writeFileSync('artifacts/film-check.json',JSON.stringify(result))
   const count=process.env.SHORT?160:3840
   assert(result.seen===count&&result.frames===count&&result.audio===count*800/1024)
   const download=await dl
   assert(download)
   await download.saveAs(path.resolve(out))
   assert(Math.min(...visible)>8&&Math.max(...visible)<251)
 }finally{await b.close()}
}
deliver().catch(error=>{console.error(error);process.exitCode=1})
