const assert=require('node:assert/strict')
// Deterministic presentation clock. Compare a moving frame to the same pose
// re-rendered after a full cycle of the temporal sequence.
module.exports=async({p,snap,filename})=>{
  const stats=await p.evaluate(async quality=>{
    const {e,controls,dispatch,hud}=qa
    e.setQuality(quality)
    dispatch('return');hud.visibility(true)
    let render
    await new Promise(done=>{
      window.requestAnimationFrame=cb=>{render=cb;done()}
    })
    let time=performance.now()
    const gl=e.r.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
    const buffers=[new Uint8Array(w*h*4),new Uint8Array(w*h*4)]
    const read=i=>gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,buffers[i])
    function error(){
      let y=0,hot=0,n=0
      for(let i=0;i<buffers[0].length;i+=4){
        let k=0
        for(let j=0;j<3;j++)k+=Math.abs(buffers[0][i+j]-buffers[1][i+j])
        k/=3
        y+=k
        if(k>32)hot++
        n++
      }
      return [+(y/n).toFixed(2),+(100*hot/n).toFixed(3)]
    }
    const old=controls.read.bind(controls)
    const input={drive:0,boost:false,up:false}
    controls.read=()=>Object.assign(old(),input)
    const advance=(frames,ticks=1)=>{
      for(let i=0;i<frames;i++)render(time+=1000*ticks/60)
    }
    advance(21)
    advance(18,0);read(0);advance(1,0);read(1)
    const stationary=error()
    qa.advance=([frames,keys,action])=>{
      Object.assign(input,keys)
      if(action)dispatch(action)
      advance(frames)
      read(0)
      return [qa.time,qa.state.p.z,qa.state.fly,qa.state.speed].map(x=>+x.toFixed(3))
    }
    qa.rerender=()=>{advance(19,0);read(1);return error()}
    return {stationary,partCount:e.history.count,samples:e.history.samples,w,h}
  },+(process.env.QUALITY||2))
  console.log(stats)
  assert(stats.samples>=12)
  assert(stats.stationary[0]<3)
  for(const [name,t,keys,action] of [
    ['turn',21,{drive:1}],['walk',74,{}],['run',121,{boost:true}],['leap',18,{},'jump'],
    ['wings',69,{up:true},'form2'],['fly',108,{}],['roll',18,{},'rightRoll'],
    ['bank',98,{steer:1,up:false}],['fall',71,{},'form3']
  ]){
    const state=await p.evaluate(x=>qa.advance(x),[t,keys,action])
    await snap(filename+'-'+name)
    const error=await p.evaluate(()=>qa.rerender())
    console.log(name,...state,'delta',...error)
    await snap(filename+'-'+name+'-rest')
    assert(error[0]<21)
  }
}
