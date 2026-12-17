// Check how much of the mount is in frame and whether a prop has crossed
// between it and the moving camera. Sample the engine's geometry/depth pass.
const fs=require('node:fs')
const {guide,scene}=require('./scene.cjs')
module.exports=async({p,filename})=>{
 await scene(p,{q:1})
 const make=guide(),step=+(process.env.INTERVAL||.1)
 const from=+(process.env.FROM||0),end=+(process.env.TO||80)
 const list=Array.from({length:Math.floor((end-from)/step)+1},(_,k)=>[from+step*k,make(from+step*k)])
 const report=await p.evaluate(list=>{
    const {e,shot,beast}=qa
    const begin=beast.rig.mesh.material.uniforms.uPartBase.value
    const pass=new e.display.constructor({vertexShader:e.display.vertexShader,glslVersion:e.display.glslVersion,depthTest:false,depthWrite:false})
    pass.uniforms=e.u
    pass.fragmentShader=`
     in vec2 coord;
     uniform sampler2D uSceneColor;
     uniform sampler2D uSceneDepth;
     uniform mat4 uInvProj;
     uniform vec2 uLens;
     out vec4 frag;
     void main(){
       vec4 clip=uInvProj*vec4(coord*2.-1.,texture(uSceneDepth,coord).r*2.-1.,1.);
       float depth=length(clip.xyz/clip.w);
       float k=texture(uSceneColor,coord).a;
       bool rider=k>=`+begin+`.&&k<`+(begin+beast.rig.bones.length)+`.;
       frag=vec4(rider?1.:0.,!rider&&depth<max(.15,uLens.x-2.113)?1.:0.,!rider&&depth<1.?1.:0.,1.);
     }`
    const rt=e.cooked.clone(),w=160,h=90
    rt.setSize(w,h)
    const data=new Uint8Array(w*h*4)
    const out=[]
    // Only the first opaque draw is needed to measure visibility.
    const render=e.render.bind(e)
    const draw=e.r.render.bind(e.r),stop={}
    let early=false
    e.r.render=(s,c)=>{
      draw(s,c)
      if(early&&s===e.scene&&c===e.camera&&e.r.getRenderTarget()===e.screen)throw stop
    }
    e.render=()=>{
      early=true
      try{render()}catch(err){if(err!==stop)throw err;e.camera.updateProjectionMatrix()}finally{early=false}
    }
    for(const [t,pose] of list){
      shot.draw(pose)
      e.blit(rt,pass)
      e.r.readRenderTargetPixels(rt,0,0,w,h,data)
      let n=0,fg=0,near=0,ax=w,bx=0,ay=h,by=0,center=0
      for(let j=0;j<data.length;j+=4){
        const x=j/4%w,y=Math.floor(j/(4*w))
        if(data[j]>127){
          n++
          ax=Math.min(ax,x);ay=Math.min(ay,y)
          bx=Math.max(bx,x);by=Math.max(by,y)
        }
        if(data[j+1]>127){
          fg++
          if(Math.abs(x-w*.5)<.183*w&&Math.abs(y-h*.5)<.264*h)center++
        }
        if(data[j+2]>127)near++
      }
      out.push([+t.toFixed(4),n,center,fg,near,ax,w-1-bx,ay,h-1-by])
    }
    return out
 },list)
 fs.writeFileSync('artifacts/'+filename+'.json',JSON.stringify(report))
 console.log('Measured',report.length,'frames')
 for(let i=0;i<report.length;i+=Math.round(2/step)){
    const samples=report.slice(i,i+Math.round(2/step))
    const near=samples.reduce((a,b)=>a[2]+a[4]>b[2]+b[4]?a:b)
    const cut=samples.filter(([t,n,c,f,m,...edges])=>edges.includes(0))
    if(near[2]||near[4]||cut.length)console.log('t',samples[0][0],'clipped',cut.length,'at',cut[Math.floor(cut.length/2)]?.[0]??'-','foreground',near.slice(0,5).join('/'))
 }
}
