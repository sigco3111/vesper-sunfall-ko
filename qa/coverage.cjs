const assert=require('node:assert/strict')
// Compare the opaque HDR result before resolves, antialiasing and tone
// mapping. Both passes see the same physical pose, projection and wind.
module.exports=async({p})=>{
  const checks=await p.evaluate(async modes=>{
    const {e}=qa
    qa.hold=true
    e.setQuality(3)
    const {r,screen}=e
    const next=()=>new Promise(requestAnimationFrame)
    await next();await next()
    const {width,height}=screen
    const count=width*height
    const ArrayType=e.hdr?Uint16Array:Uint8Array
    const a=new ArrayType(count*4),b=new ArrayType(a.length)
    const raw=r.render
    let active=false,draws=0,results=[]
    r.render=function(scene,camera){
      const value=raw.call(this,scene,camera)
      if(active&&camera===e.camera&&camera.layers.mask===256)draws++
      if(active&&camera===e.camera&&camera.layers.mask===1){
        active=false
        r.readRenderTargetPixels(screen,0,0,width,height,a)
        e.blit(screen,e.clouds)
        raw.call(r,scene,camera)
        r.readRenderTargetPixels(screen,0,0,width,height,b)
        let different=0,hot=0,object=0,peak=0,lesions=0,lum=0
        const unit=x=>e.hdr?(x&1023|1024)*2**((x>>10)-25):x/255
        for(let i=0;i<a.length;i+=4){
          if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2]||a[i+3]!==b[i+3]){
            different++
            if(a[i+3]!==b[i+3])object++
            let amount=0
            for(let j=i;j<i+3;j++) amount+=Math.abs(unit(a[j])-unit(b[j]))/(.15+unit(b[j]))
            peak=Math.max(amount,peak)
            lum+=amount
            if(amount>.1)hot++
            if(amount>.8)lesions++
          }
        }
        results.push({count,different,object,hot,lesions,peak:+peak.toFixed(3),lum:+lum.toFixed(2)})
      }
      return value
    }
    qa.dispatch('return')
    const set=key=>{
      for(const [mesh,mat] of e.occluders){
        let opts=mat.defines
        const type=opts.RIG?'B':opts.TERRAIN?'T':opts.RUIN?'W':opts.MEADOW?'M':opts.FOLIAGE?'F':opts.BARK?'A':null
        if(key.includes(type))mesh.layers.enable(8)
        else mesh.layers.disable(8)
      }
    }
    for(let [time,key,input] of [[.6],[2.6,'form1',{drive:1}],[1,'form2',{drive:1}],[2.4,'',{drive:1,up:true,boost:true}],[2.1,'form3',{drive:1}]]){
      if(key)qa.dispatch(key)
      qa.step(time,input)
      for(const mode of modes){
        if(mode)set(mode)
        active=true
        await next()
        results[results.length-1].mode=mode
      }
    }
    r.render=raw
    return {draws,results}
  },(process.env.MODES||'').split(' '))
  console.table(checks.results)
  if(process.env.MODES)return
  assert.equal(checks.draws,5)
  assert.equal(checks.results.length,5)
  // Implicit texture derivatives fluctuate at quad edges even between
  // two unoptimized draws. Test significant HDR error and surface IDs.
  for(const {count,hot,object,lesions,lum} of checks.results){
    assert(object<=Math.ceil(count*1e-6))
    assert(hot<count*.000025)
    assert(lesions<count*.000004)
    assert(lum<count*.00002)
  }
}
