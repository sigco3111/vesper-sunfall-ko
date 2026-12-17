// Actual temporal supersampling. Resolve a physical interval of the moving
// articulated model, camera, cascades, spray and scenery for each movie frame.
// The exposure is accumulated as linear light between two fp16 surfaces.
function expose(){
 const {e,shot,audio}=qa
 if(!e.temporalAA||!e.hdr)throw Error('Requires HDR WebGL render targets')
 for(const name of ['event','update','stepAt','debris'])audio[name]=()=>{}
 const original=e.blit.bind(e),display=e.display
 const acc=[e.back.clone(),e.back.clone()]
 const u={uPlate:{value:null},uFraction:{value:1},uReadout:{value:0}}
 const src=display.fragmentShader
    .replace('out vec4 frag;',`
      uniform sampler2D uPlate;
      uniform float uFraction;
      uniform float uReadout;
      out vec4 frag;`)
    .replace('step(.0001,uLens.y)','smoothstep(.00008,.0026,uLens.y)')
    .replace('frag=vec4(c+(sharpen+grain*.00821)*uFade,1.);',`
      vec3 frame=max(vec3(.0),c+sharpen*uFade);
      vec3 exposure=frame*frame;
      if(uFraction<.99999)
        exposure=mix(texelFetch(uPlate,ivec2(gl_FragCoord.xy),0).rgb,exposure,uFraction);
      if(uReadout>.5)exposure=sqrt(max(exposure,vec3(0.)))+grain*.0051;
      frag=vec4(exposure,1.);`)
 if(!src.includes('texelFetch(uPlate'))throw Error('Display shader changed')
 const material=new display.constructor({
   glslVersion:display.glslVersion,vertexShader:display.vertexShader,fragmentShader:src,
   uniforms:{...e.u,...u},depthWrite:false,depthTest:false
 })
 let pass=0,last=0,weight=0,active=false
 let draws=0
 e.blit=(dest,mat,clear)=>{
    if(!active||mat!==display||dest!==null)return original(dest,mat,clear)
    const t=(pass+.5)/(last+1)
    // Near-box shutter with a gentle shoulder at opening and closing.
    const w=Math.min(1, .542+3.51*Math.min(t,1-t))
    weight+=w
    u.uFraction.value=w/weight
    u.uPlate.value=acc[1-(pass%2)].texture
    u.uReadout.value=pass===last?1:0
    draws++
    return original(pass===last?null:acc[pass%2],material,false)
 }
 // Film only. The fullscreen pass samples the same moving scene as the game.
 // Advance every in-game tick even when slowed down for a close-up.
 shot.expose=(poses,warm=0)=>{
   if(warm>0)shot.draw(poses[0],1,warm)
   active=true
   last=poses.length-1;weight=0
   for(pass=0;pass<=last;pass++)shot.draw(poses[pass])
   active=false
   if(draws!==poses.length)throw Error('Missing exposure')
   draws=0
   return e.r.domElement
 }
}
function build(view,n=0,angle=170){
 const more=(t,a,b)=>t>=a&&t<b
 return frame=>{
  const t=frame/60
  const count=n||(more(t,8,12.8)||more(t,15.6,22.7)||more(t,28.4,41.4)||more(t,42.6,52.6)||more(t,56.3,58.3)||more(t,61.1,65.24)||more(t,68.6,70.83)||more(t,73.21,76.73)?12:8)
  return Array.from({length:count},(_,i)=>view((frame+.5+angle/360*((i+.5)/count-.5))/60))
 }
}
module.exports={expose,build}
