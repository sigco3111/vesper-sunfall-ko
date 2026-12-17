import {MAP} from './land.js'

// Start building the basin while the graphics context and shaders are
// coming online. Alternate the more expensive mountainous rows
// against flat water. A restricted tab can still build locally in Land().
export async function raiseTerrain(){
  if(typeof Worker==='undefined'||typeof __VESPER_TERRAIN__==='undefined')return
  const n=Math.min(6,Math.max(1,(navigator.hardwareConcurrency||4)-2))
  const width=MAP+1
  const height=new Float32Array(width*width)
  let url
  const jobs=[]
  try{
    url=URL.createObjectURL(new Blob([__VESPER_TERRAIN__],{type:'text/javascript'}))
    const work=(_,start)=>new Promise((resolve,reject)=>{
      const worker=new Worker(url,{name:'Vesper terrain'})
      jobs.push(worker)
      worker.onmessage=({data})=>{
        for(let i=start,k=0;i<width;i+=n,k+=width){
          height.set(data.subarray(k,k+width),i*width)
        }
        resolve()
      }
      worker.onerror=event=>{
        event.preventDefault()
        reject(event)
      }
      worker.onmessageerror=reject
      worker.postMessage([start,width,n])
    })
    await Promise.all(Array.from({length:n},work))
    performance.mark('Vesper TERRAIN')
    return height
  }catch{
    return undefined
  }finally{
    for(const worker of jobs)worker.terminate()
    if(url)URL.revokeObjectURL(url)
  }
}
