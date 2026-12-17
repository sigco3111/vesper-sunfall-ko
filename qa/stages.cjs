module.exports=async({p})=>{
  const c=async(n,place)=>{
    const info=await p.evaluate(async([n,place])=>{
      const {e}=qa,r=e.r,gl=r.getContext()
      const ext=gl.getExtension('EXT_disjoint_timer_query_webgl2')
      if(!ext)throw Error('Timer queries unavailable')
      const target=ext.TIME_ELAPSED_EXT
      qa.hold=true
      e.setQuality(n)
      qa.dispatch('return')
      qa.step(.5)
      if(place==='air'){
        qa.dispatch('form2')
        qa.step(3.6,{drive:1,up:true,boost:true})
      }
      if(place==='lake'){
        const s=qa.state
        qa.dispatch('return')
        s.p.set(-84.51,-.24,-227.51)
        s.yaw=.2832;s.intro=0
        qa.chase.reset(s)
        qa.step(1.)
      }
      const wait=()=>new Promise(res=>requestAnimationFrame(res))
      for(let i=0;i<17;i++)await wait()
      const render=r.render,results={},frames=[],queries=[]
      const names=new Map(Object.entries(e).filter(([k,v])=>v?.isMaterial).map(([k,v])=>[v,k]))
      r.render=function(scene,camera){
        const q=gl.createQuery()
        let k=names.get(scene.material)||camera.layers.mask
        if(k==='down')k+='-'+this.getRenderTarget().width
        gl.beginQuery(target,q)
        const value=render.call(this,scene,camera)
        gl.endQuery(target)
        queries.push([k,q])
        return value
      }
      let t=performance.now()
      for(let count=0;count<95;count++){
        await wait()
        while(queries.length&&gl.getQueryParameter(queries[0][1],gl.QUERY_RESULT_AVAILABLE)){
          const [key,q]=queries.shift()
          const a=results[key]??=[]
          if(!gl.getParameter(ext.GPU_DISJOINT_EXT))a.push(gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6)
          gl.deleteQuery(q)
        }
        const end=performance.now()
        frames.push(end-t)
        t=end
      }
      r.render=render
      for(let [,q] of queries)gl.deleteQuery(q)
      results.total=frames
      return Object.fromEntries(Object.entries(results).map(([key,data])=>{
        data.sort((a,b)=>a-b)
        const median=data[Math.floor(data.length*.5)],p95=data[Math.floor(data.length*.95)]
        const avg=data.reduce((a,b)=>a+b,0)/frames.length
        return [key,{samples:data.length,median:median?.toFixed(3),p95:p95?.toFixed(3),meanPerFrame:avg.toFixed(3)}]
      }))
    },[n,place])
    console.log(place,n);console.table(info)
  }
  for(let name of (process.env.FRAMES||'start air lake').split(' '))await c(+(process.env.QUALITY||2),name)
}
