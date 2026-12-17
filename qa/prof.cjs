module.exports=async({p,stats,snap,filename})=>{
  const perf=async (quality,detail)=>await p.evaluate(async ([quality,detail])=>{
    const {e}=qa
    const gl=e.r.getContext()
    const timer=gl.getExtension('EXT_disjoint_timer_query_webgl2')
    if(e.quality!==quality)e.setQuality(quality)
    const frame=()=>new Promise(res=>requestAnimationFrame(res))
    const passes=new Map(),untrack=[]
    const originalRender=e.r.render
    const totals=Object.create(null)
    if(detail){
      e.r.render=function(scene,camera){
        const before=[this.info.render.calls,this.info.render.triangles]
        const result=originalRender.call(this,scene,camera)
        const group=camera.layers.mask
        const pass=passes.get(group)||{calls:0,tris:0}
        pass.calls+=this.info.render.calls-before[0];pass.tris+=this.info.render.triangles-before[1]
        passes.set(group,pass)
        return result
      }
      e.scene.traverse(m=>{
        if(!m.geometry)return
        const orig=m.onBeforeRender
        m.onBeforeRender=function(r,scene,camera,geom,material,group){
          orig.call(this,r,scene,camera,geom,material,group)
          const name=(m.name||material.name||'misc').replace(/\d+/g,'#')
          const counts=totals[name]??={n:0,sh:0,main:0}
          const nt=Math.min(geom.index?.count??geom.attributes.position.count,geom.drawRange.count||0)/3*(geom.instanceCount??m.count??1)
          const sh=camera.layers.mask>=2&&camera.layers.mask<=8
          counts.n++;counts[sh?'sh':'main']+=nt
        }
        untrack.push(()=>{m.onBeforeRender=orig})
      })
    }
    await frame();await frame();await frame()
    for(let v of Object.values(totals))v.n=v.sh=v.main=0
    passes.clear()
    e.frame=2023
    await frame()
    if(detail){
      e.r.render=originalRender
      untrack.forEach(u=>u())
    }
    const chosen=Object.entries(totals).sort((a,b)=>b[1].sh+b[1].main-a[1].sh-a[1].main).slice(0,22)
    await frame()
    const times=[],gpu=[]
    const queries=[]
    let t0=performance.now()
    for(let i=0;i<80;i++){
      let q
      if(timer){
        q=gl.createQuery()
        gl.beginQuery(timer.TIME_ELAPSED_EXT,q)
      }
      await frame()
      if(timer){
        gl.endQuery(timer.TIME_ELAPSED_EXT)
        queries.push(q)
        if(queries.length>=5&&gl.getQueryParameter(queries[0],gl.QUERY_RESULT_AVAILABLE)){
          let done=queries.shift()
          if(!gl.getParameter(timer.GPU_DISJOINT_EXT))gpu.push(gl.getQueryParameter(done,gl.QUERY_RESULT)/1e6)
          gl.deleteQuery(done)
        }
      }
      const t1=performance.now()
      times.push(t1-t0)
      t0=t1
    }
    queries.forEach(q=>gl.deleteQuery(q))
    const stats=data=>{
      if(!data.length)return 'N/A'
      const dt=data.sort((a,b)=>a-b)
      return [dt[~~(dt.length*.5)],dt[~~(dt.length*.95)],dt.reduce((a,b)=>a+b,0)/dt.length].map(n=>+n.toFixed(2))
    }
    return {quality,frame:stats(times),gpu:stats(gpu),tris:e.tris,calls:e.calls,pipeline:Object.fromEntries(passes),counts:Object.fromEntries(chosen)}
  },[quality,detail])
  console.log(await perf(2,true))
  console.log(await perf(1,false))
  console.log(await perf(0,true))
  await snap(filename+'-low')
  await p.evaluate(()=>{qa.dispatch('form2');qa.step(3.6,{up:true,drive:1,boost:true})})
  console.log(await perf(2,true))
  await snap(filename+'-sky')
}
