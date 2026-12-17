const bench=require('./stages.cjs')
module.exports=async ctx=>{
  const {p}=ctx
  await p.evaluate(()=>{
    qa.hold=true
    const {e}=qa
    const bins=e.occluders.map(obj=>{
      const [mesh,mat]=obj,opts=mat.defines
      const key=opts.RIG?'B':opts.TERRAIN?'T':opts.RUIN?'W':opts.MEADOW?'M':opts.FOLIAGE?'F':opts.BARK?'A':opts.CRAG?'R':null
      return {obj,mesh,key}
    })
    const pass=e.fillDepth,raw=e.r.render
    qa.filter=mode=>{
      e.occluders=[]
      for(let {mesh,obj,key} of bins){
        if(mode.includes(key)){
          mesh.layers.enable(8)
          e.occluders.push(obj)
        }else mesh.layers.disable(8)
      }
    }
    e.fillDepth=()=>{}
    e.r.render=function(scene,c){
      if(e.occluders.length&&scene===e.scene&&c===e.camera&&c.layers.mask===1){
        const measured=this.render
        this.render=raw
        pass.call(e)
        this.render=measured
      }
      return raw.call(this,scene,c)
    }
  })
  for(const mode of (process.env.MODES||'base B WTB WBTAMF base').split(' ')){
    await p.evaluate(mode=>qa.filter(mode),mode)
    console.log('Mode',mode)
    await bench(ctx)
  }
}
