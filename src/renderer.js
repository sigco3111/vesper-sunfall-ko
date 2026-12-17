import * as T from 'three'
import {v,rng,clamp,min,max,PI} from './math.js'
import noiseShader from './noise.glsl'
import cloudShader from './clouds.glsl'
import air from './atmosphere.glsl'
import celestial from './celestial.glsl'
import pbr from './pbr.glsl'
import caster from './caster.glsl'
import irradiance from '../vendor/surfaces/daylight.glsl'
import dataShader from './surface-data.glsl'
import vert from './surface.vert.glsl'
import surf from './material.glsl'
import prism from './prism.glsl'
import water from './water.glsl'
import occlusion from './occlusion.glsl'
import nearfield from './nearfield.glsl'
import post from './post.glsl'
import {Visibility} from './instances.js'
import {staticMesh,staticTexture} from './residency.js'
import {silhouette} from './silhouette.js'
import {vapour} from './mist.js'
import {History} from './history.js'
import temporal from './temporal.glsl'

const quadVertex=`
out vec2 coord;
void main(){
 coord=uv;
 gl_Position=vec4(position.xy,0.,1.);
}`
const skyFragment=`
in vec2 coord;
out vec4 frag;
uniform mat4 uInvProj;
uniform mat4 uWorld;
uniform float uCapture;
void main(){
 vec3 to=(uInvProj*vec4(coord*2.-1.,1.,1.)).xyz;
 vec3 ray=normalize(mat3(uWorld)*to);
 vec3 sky=skyLight(ray,.683);
 if(uNight>.001&&ray.y>0.)sky+=nightDetail(ray)*uNight;
 if(uCapture>.5&&ray.y<0.){
   vec3 reflection=skyLight(ray*vec3(1.,-1.,1.),2.);
   sky=mix(vec3(.023,.142,.157)*(1.-.817*uNight),reflection,.063+.818*pow(1.+ray.y,5.));
 }
 frag=vec4(sky,1.);
}`
const downSample=`
in vec2 coord;
out vec4 frag;
uniform sampler2D uInput;
uniform vec2 uStep;
uniform float uThreshold;
void main(){
 vec2 d=uStep;
 vec3 c=texture(uInput,coord).rgb*4.;
 c+=texture(uInput,coord+d).rgb;
 c+=texture(uInput,coord-d).rgb;
 c+=texture(uInput,coord+vec2(-d.x,d.y)).rgb;
 c+=texture(uInput,coord+vec2(d.x,-d.y)).rgb;
 c*=.125;
 float l=max(c.x,max(c.y,c.z));
 c*=mix(1.,max(0.,l-.88)/max(.001,l),uThreshold);
 frag=vec4(min(c,vec3(9.)),1.);
}`
// The opaque color and depth are kept intact for refraction and ray traversal.
// Copying the resolved depth here also keeps translucent effects out of their own reflections.
const resolveFragment=`
in vec2 coord;
uniform sampler2D uSceneColor;
uniform sampler2D uSceneDepth;
out vec4 frag;
void main(){
  frag=vec4(texture(uSceneColor,coord).rgb,0.);
  gl_FragDepth=texture(uSceneDepth,coord).r;
}`
const displayFragment=`
in vec2 coord;
uniform sampler2D uPrior;
uniform vec2 uPixel;
uniform float uSeed;
uniform float uFade;
uniform vec2 uLens;
out vec4 frag;
void main(){
    vec3 c=textureLod(uPrior,coord,0.).rgb;
    vec3 a=textureLod(uPrior,coord+vec2(uPixel.x,0.),0.).rgb;
    vec3 b=textureLod(uPrior,coord-vec2(uPixel.x,0.),0.).rgb;
    vec3 d=textureLod(uPrior,coord+vec2(0.,uPixel.y),0.).rgb;
    vec3 e=textureLod(uPrior,coord-vec2(0.,uPixel.y),0.).rgb;
    vec3 mn=min(min(a,b),min(d,e)),mx=max(max(a,b),max(d,e));
    vec3 amplitude=max(vec3(.0),min(mn,1.-mx)/max(vec3(.003),mx));
    vec3 amount=sqrt(amplitude)*(.753-.376*step(.0001,uLens.y));
    vec3 sharpen=clamp((c-.25*(a+b+d+e))*amount,-.061,.061);
    float grain=fract(52.982*fract(dot(gl_FragCoord.xy+uSeed,vec2(.06711056,.00583715))))-.5;
    frag=vec4(c+(sharpen+grain*.00821)*uFade,1.);
}`
const shadowFrag=`
#ifdef GLAZING
 in vec2 tex;
#endif
#ifdef FOLIAGE
 in float leafType;
 in vec2 tex;
 uniform highp sampler2DArray uLeaves;
#endif
out vec4 frag;
void main(){
 #ifdef GLAZING
 float keep=1.-smoothstep(.01,.23,min(min(tex.x,tex.y),min(1.-tex.x,1.-tex.y)));
 if(fract(dot(gl_FragCoord.xy,vec2(.25,.5)))>=.211+.457*keep)discard;
 #endif
 #ifdef FOLIAGE
 if(leafType>.02&&leafType<.791&&texture(uLeaves,vec3(tex,floor(leafType*16.-.5)),.17).a<(leafType>.496?.259:.372))discard;
 #endif
 vec3 z=fract(gl_FragCoord.z*vec3(1.,255.,65025.));
 z.xy-=z.yz/255.;
 frag=vec4(z,1.);
}`
function uniforms(dict){return Object.fromEntries(Object.entries(dict).map(([k,value])=>[k,{value}]))}
function fullscreen(fragmentShader,u){
  return new T.ShaderMaterial({vertexShader:quadVertex,fragmentShader,uniforms:u,glslVersion:T.GLSL3,depthTest:false,depthWrite:false})
}
function target(w,h,opts={}){
  return new T.WebGLRenderTarget(w,h,{depthBuffer:false,type:T.HalfFloatType, ...opts})
}
function noiseVolume(){
  const r=rng(71453),data=new Uint8Array(256*256*4)
  for(let i=0;i<data.length;i+=4)data[i]=r()*255
  for(let z=0;z<256;z++)for(let x=0;x<256;x++)data[(z*256+x)*4+1]=data[(((z+17)&255)*256+((x+37)&255))*4]
  const t=new T.DataTexture(data,256,256)
  t.magFilter=t.minFilter=T.LinearFilter
  t.wrapS=t.wrapT=T.RepeatWrapping
  t.needsUpdate=true
  return t
}

class Cascade {
  constructor(id,diameter,resolution) {
    this.id=id
    this.span=diameter
    const size=diameter*.5
    this.cam=new T.OrthographicCamera(-size,size,size,-size,.1,1320)
    this.cam.layers.set(id+1)
    this.map=target(resolution,resolution,{
      type:T.UnsignedByteType,depthBuffer:true,
      minFilter:T.NearestFilter,magFilter:T.NearestFilter,
      depthTexture:new T.DepthTexture(resolution,resolution,T.UnsignedIntType)
    })
    const tex=this.map.depthTexture
    tex.compareFunction=T.LessEqualCompare
    tex.magFilter=tex.minFilter=T.LinearFilter
    this.matrix=new T.Matrix4()
    this.previous=v(0,-2000,0)
  }
  update(anchor,sun,step) {
    if(this.id>0 && this.previous.distanceToSquared(anchor)<this.span*this.span*.0016 && step%(this.id===1?17:119)!==0)return false
    const cam=this.cam
    this.previous.copy(anchor)
    cam.position.copy(anchor).addScaledVector(sun,650)
    cam.lookAt(anchor)
    const tex=this.span/this.map.width
    for(let i=0;i<2;i++){
      const axis=v().setFromMatrixColumn(cam.matrixWorld,i).normalize()
      const d=cam.position.dot(axis)
      cam.position.addScaledVector(axis,Math.round(d/tex)*tex-d)
    }
    cam.updateMatrixWorld()
    this.matrix.set(.5,0,0,.5, 0,.5,0,.5, 0,0,.5,.5, 0,0,0,1)
      .multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse)
    return true
  }
}

export class Engine {
  constructor(canvas){
    const r=this.r=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance',stencil:false})
    r.autoClear=false
    r.info.autoReset=false
    r.setClearColor(0x6999b3)
    this.scene=new T.Scene()
    this.camera=new T.PerspectiveCamera(57,1,.115,3200)
    this.mirror=new T.PerspectiveCamera(57,1,.14,3200)
    this.mirror.layers.set(5)
    this.frame=0
    this.sky=0
    this.sun=v(-.386,.287,-1).normalize()
    this.fullCam=new T.Camera()
    this.plane=new T.BufferGeometry()
    this.plane.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
    this.plane.setAttribute('uv',new T.Float32BufferAttribute([0,0,2,0,0,2],2))
    this.quad=new T.Mesh(this.plane,fullscreen('void main(){}',{}))
    this.quad.frustumCulled=false
    this.hdr=r.extensions.has('EXT_color_buffer_float')
    this.type=this.hdr?T.HalfFloatType:T.UnsignedByteType
    this.probe=new T.WebGLCubeRenderTarget(128,{type:this.type,minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true})
    this.survey=new T.CubeCamera(.267,1312,this.probe)
    this.survey.layers.set(7)
    this.survey.coordinateSystem=r.coordinateSystem
    this.survey.updateCoordinateSystem()
    this.captured=v(0,-1e6,0)
    this.face=0
    const gl=r.getContext(),dbg=gl.getExtension('WEBGL_debug_renderer_info')
    this.adapter=dbg?gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL):''
    const low=/swiftshader|software|llvmpipe|basic render/i.test(this.adapter)
    this.software=low
    this.shadows=[new Cascade(0,33,1024),new Cascade(1,166,1024),new Cascade(2,720,1536)]
    this.clips=[]
    this.selections=[]
    this.visibility=new Visibility()
    const [a,b,c]=this.shadows
    this.u=uniforms({
      uPlayer:v(),uFocus:v(),uMeadowRadius:25,uPasture:84,uSpeed:v(),uSun:this.sun,uSunlight:v(3.977,3.316,2.068),uTime:0,uDawn:0,uNight:0,
      uSun0:a.matrix,uSun1:b.matrix,uSun2:c.matrix,uShadow0:a.map.depthTexture,uShadow1:b.map.depthTexture,uShadow2:c.map.depthTexture,
      uCaster0:a.map.texture,uCaster1:b.map.texture,uCaster2:c.map.texture,
      uTexel:v(1/a.map.width,1/b.map.width,1/c.map.width),
      uBias:v(.000008,.000046,.00018),
      uTracks:Array.from({length:8},()=>new T.Vector4(0,-10,0,0)),
      uPaws:Array.from({length:4},()=>new T.Vector4(0,-10,0,0)),
      uFalls:Array.from({length:8},()=>new T.Vector4(0,-10,0,0)),
      uSlipMap:null,uSlipActive:0,
      uCanopyCount:0,uCanopyHit:Array.from({length:6},()=>v()),uCanopyPush:Array.from({length:6},()=>v()),
      uLights:Array.from({length:8},()=>new T.Vector4(0,0,0,0)),uLightColor:Array.from({length:8},()=>v()),
      uLampGrid:null,uLampBase:v(),uLampCells:v(),
      uPulse:new T.Vector4(),uBlast:new T.Vector4(),uFlash:0,uDamage:0,uMode:new T.Vector4(1,0,0,0),uTuned:v(),
      uNoise:null,uCloud:null,uRock:null,uLeaves:null,uHeight:null,uGrout:null,
      uBaseMaps:null,uReliefMaps:null,uDaylight:null,uVapour:vapour(),uAlps:null,uErosion:0,
      uInvProj:this.camera.projectionMatrixInverse,uWorld:this.camera.matrixWorld,
      uFrame:null,uDepth:null,uSceneColor:null,uSceneDepth:null,uAmbient:null,uBounce:null,uRush:0,uFade:1,uSeed:0,
      uMirrorPV:new T.Matrix4(),uMirrored:0,uMirrorStrength:0,uMirrorMap:null,
      uCapture:0,uProbe:this.probe.texture,uLocalReflection:0,
      uPixel:new T.Vector2(),uExposure:.84,uQuality:1,uAspect:1,uFloat:this.hdr?1:0,
      uLens:new T.Vector2(),uTAA:0,uDiscAngle:0,
      uFormer:new T.Matrix4(),uPreviousPose:null,uJitter:new T.Vector2(),
      uWeight:0,uPresented:null,uPrior:null,
      uBloom0:null,uBloom1:null,uBloom2:null,uBloom3:null,
    })
    this.maps()
    this.screen=target(8,8,{depthBuffer:true,depthTexture:new T.DepthTexture(8,8),samples:0,type:this.type})
    this.composite=target(8,8,{depthBuffer:true,depthTexture:new T.DepthTexture(8,8),type:this.type})
    this.lake=target(8,8,{depthBuffer:true,type:this.type})
    this.u.uMirrorMap.value=this.lake.texture
    this.ao=target(8,8,{type:this.type,count:2})
    this.ao.textures[1].type=T.UnsignedByteType
    this.cooked=target(8,8,{type:T.UnsignedByteType})
    this.back=target(8,8,{type:this.type})
    this.front=target(8,8,{type:this.type})
    this.history=new History(this.u)
    this.u.uPresented.value=this.cooked.texture
    this.temporal=fullscreen(temporal,this.u)
    this.display=fullscreen(displayFragment,this.u)
    this.blooms=Array.from({length:4},()=>target(8,8,{type:this.type}))
    this.u.uSceneColor.value=this.screen.texture
    this.u.uSceneDepth.value=this.screen.depthTexture
    this.u.uFrame.value=this.composite.texture
    this.u.uDepth.value=this.composite.depthTexture
    this.u.uAmbient.value=this.ao.texture
    this.u.uBounce.value=this.ao.textures[1]
    this.blooms.forEach((b,i)=>this.u['uBloom'+i].value=b.texture)
    this.clouds=fullscreen(air+celestial+skyFragment,this.u)
    this.resolve=fullscreen(resolveFragment,this.u)
    this.resolve.depthWrite=true
    this.resolve.depthTest=true
    this.resolve.depthFunc=T.AlwaysDepth
    this.contact=fullscreen(caster+occlusion.replace('// NEAR FIELD',nearfield),this.u)
    this.finish=fullscreen(post,this.u)
    this.portrait=fullscreen('#define PHOTO\n'+post,this.u)
    this.down=fullscreen(downSample,uniforms({uStep:new T.Vector2(),uInput:null,uThreshold:1}))
    this.materials={}
    this.shaders=new Map()
    this.occluders=[]
    this.masks=new Map()
    this.dynamicScale=1
    this.mobile=matchMedia('(pointer:coarse)').matches
    const integrated=/Intel|Adreno|Mali|Apple A|Radeon.*Graphics|Iris|UHD/i.test(this.adapter)
    this.setQuality(low?0:this.mobile||integrated?1:2)
  }
  // Link the expensive programs while the CPU constructs the basin and
  // decodes material data. Compile each variant without uploading or
  // drawing any of the meshes that will eventually use it.
  prepare(){
    const r=this.r
    if(!r.extensions.has('KHR_parallel_shader_compile'))return
    const batch=new T.Scene(),g=this.quad.geometry
    const stage=(material,instance=0)=>{
      const m=instance?new T.InstancedMesh(g,material,1):new T.Mesh(g,material)
      if(instance===2)m.setColorAt(0,new T.Color())
      batch.add(m)
    }
    for(const type of ['RUIN TWOSIDE','TERRAIN','DISTANT ALPINE','CRAG TWOSIDE','WATER','GLAZING TWOSIDE',
        'STREAM','FOLIAGE TWOSIDE','FOLIAGE MEADOW TWOSIDE','BARK TWOSIDE',
        'RIG HARD MOUNT TWOSIDE','RIG HARD TWOSIDE WARDEN','RIG HARD TWOSIDE PRISM','FLOCK TWOSIDE']){
      const mat=(type==='STREAM'||type==='GLAZING TWOSIDE')?this.material(type,null,{transparent:true,depthWrite:false}):this.material(type)
      const depth=this.shaders.get(mat)
      const mask=this.masks.get(mat)
      if(!mat.defines.FLOCK&&!mat.defines.MEADOW){
        stage(mat)
        if(mask)stage(mask)
        if(type!=='WATER'&&type!=='STREAM'&&type!=='DISTANT ALPINE')stage(depth)
      }
      if(mat.defines.FOLIAGE||mat.defines.CRAG||mat.defines.BARK||mat.defines.RUIN){
        stage(mat,2)
        if(mask)stage(mask,2)
        stage(depth,1)
      }
      if(mat.defines.MEADOW||mat.defines.RUIN||mat.defines.FLOCK){
        if(mat.defines.MEADOW||mat.defines.RUIN)stage(depth,2)
        stage(mat,1)
        if(mask)stage(mask,1)
      }
    }
    for(const m of [this.clouds,this.resolve,this.contact,this.down,this.temporal,this.finish,this.portrait])stage(m)
    r.setRenderTarget(this.screen)
    r.compile(batch,this.camera)
    r.setRenderTarget(null)
    r.compile(new T.Mesh(g,this.temporalAA?this.display:this.finish),this.fullCam,this.scene)
    r.getContext().flush()
  }
  blit(dest,material,clear=true) {
    this.quad.material=material
    this.r.setRenderTarget(dest)
    if(clear)this.r.clear()
    this.r.render(this.quad,this.fullCam)
  }
  maps(){
    const repeatOpts={wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping,type:T.UnsignedByteType,
      minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true,anisotropy:this.software?1:4}
    const size=this.software?512:1536
    this.noise=target(size,size,repeatOpts)
    this.stone=target(size,size,repeatOpts)
    const noise=fullscreen(noiseShader,uniforms({uLayer:0,uBase:null}))
    this.blit(this.noise,noise)
    noise.uniforms.uBase.value=this.noise.texture
    noise.uniforms.uLayer.value=1
    this.blit(this.stone,noise)
    this.u.uNoise.value=this.noise.texture
    this.u.uRock.value=this.stone.texture
    noise.dispose()
    const cloudSize=this.software?448:2048
    this.cloud=target(cloudSize,cloudSize,{type:this.type,minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true})
    const volume=noiseVolume()
    const cloud=fullscreen(cloudShader,uniforms({uSun:this.sun,uSeed:8.41,uVolume:volume}))
    this.blit(this.cloud,cloud)
    this.u.uCloud.value=this.cloud.texture
    volume.dispose();cloud.dispose()
    this.r.setRenderTarget(null)
  }
  // Every variant shares one lighting model and animated vertex path with the shadow pass.
  material(type='RUIN',joints=null,extra={}){
    if(this.materials[type]&&!joints)return this.materials[type]
    const defines=Object.fromEntries(type.split(' ').map(s=>[s,1]))
    const options={
      defines,uniforms:joints?{...this.u,uJoints:{value:joints},uPartBase:{value:this.history.register(joints)}}:this.u,vertexShader:vert,
      side:defines.FOLIAGE||defines.STREAM||defines.TWOSIDE?T.DoubleSide:T.FrontSide,
      glslVersion:T.GLSL3,
    }
    const fragmentShader=air+irradiance+caster+pbr+(defines.WATER||defines.STREAM?water:dataShader+(defines.PRISM?prism:'')+surf)
    const mat=new T.ShaderMaterial({...options,fragmentShader,...extra})
    mat.name=type
    if(!mat.transparent&&(defines.RIG||defines.TERRAIN||defines.RUIN||defines.BARK||defines.FOLIAGE)){
      const mask=new T.ShaderMaterial({...options,fragmentShader:'#define DEPTH_ONLY\n'+surf,colorWrite:false})
      this.masks.set(mat,mask)
    }
    const depth=new T.ShaderMaterial({...options,fragmentShader:shadowFrag,colorWrite:true,
      side:defines.FOLIAGE||defines.GLAZING?T.DoubleSide:T.FrontSide})
    this.shaders.set(mat,depth)
    if(!joints)this.materials[type]=mat
    return mat
  }
  cast(mesh,cascades=3){
    const depth=this.shaders.get(mesh.material)
    if(!depth)return mesh
    if(mesh.material.defines.MOUNT){
      silhouette(mesh,depth,2,.0093)
      silhouette(mesh,depth,4,.036)
      return mesh
    }
    if(cascades===3&&mesh.material.defines.RUIN&&mesh.geometry.index?.count>580000){
      silhouette(mesh,depth,4,.071)
      silhouette(mesh,depth,8,.211)
      cascades=1
    }
    for(let i=1;i<=cascades;i++)mesh.layers.enable(i)
    this.clips.push([mesh,mesh.material,depth])
    return mesh
  }
  setQuality(index){
    this.quality=index
    this.frames=[]
    this.settle=45
    this.dynamicScale=1
    this.u.uQuality.value=[.27,.7,1,1.15][index]
    const sizes=(this.software&&index===0)?[512,512,768]:[
      [1024,768,1024],[1536,1280,2048],[2048,2048,3072],[3072,2560,3584]
    ][index]
    this.shadows.forEach((c,i)=>{
      const size=min(this.r.capabilities.maxTextureSize,sizes[i])
      if(size!==c.map.width)c.map.setSize(size,size)
      c.previous.set(0,-10000,0)
      this.u.uTexel.value.setComponent(i,1/size)
      this.u.uBias.value.setComponent(i,[.000008,.000046,.00018][i]*[2048,2048,3072][i]/size)
    })
    this.resize()
  }
  light(night){
    const u=this.u
    if(night===u.uNight.value)return
    if(Math.abs(night-u.uNight.value)>.18)this.captured.y=-1e6
    u.uNight.value=night
    u.uSunlight.value.set(3.977-3.768*night,3.316-2.941*night,2.068-1.372*night)
    this.needsDraw=true
  }
  // Never adapt during a pause, a background tab, or a photo. Ignore one-off
  // shader compilation stalls and react only to sustained frame pressure.
  pace(dt){
    if(this.settle>0){this.settle--;return}
    if(this.quality===3||dt<=0)return
    this.frames.push(dt)
    if(this.frames.length<68)return
    this.frames.sort((a,b)=>a-b)
    const typical=this.frames[34]
    this.frames.length=0
    const prev=this.dynamicScale
    if(typical>.0235)this.dynamicScale=max(.643,prev*(typical>.037?.82:.908))
    else if(typical<.0184&&prev<1.)this.dynamicScale=min(1,prev+.068)
    if(Math.abs(this.dynamicScale-prev)>.01){
      this.resize()
      this.settle=91
    }
  }
  resize(){
    this.needsDraw=true
    const w=window.innerWidth,h=window.innerHeight
    const k=this.quality
    const limit=this.software&&k===0?460:([720,960,1440,2160][k])
    // Fill a little more than the display at the upper two settings. Keep
    // the extra coverage for devices that can sustain it at the current size.
    let scale=min(devicePixelRatio*(k===3?1.42:k===2?1.137:1),limit/h,limit*2/w)*this.dynamicScale
    let width=max(32,Math.round(w*scale)),height=max(32,Math.round(h*scale))
    this.r.setSize(width,height,false)
    this.camera.aspect=w/h
    this.camera.updateProjectionMatrix()
    this.u.uPixel.value.set(1/width,1/height)
    this.u.uAspect.value=w/h
    this.temporalAA=this.hdr&&k>=1&&!this.forceMSAA
    this.history.reset()
    this.u.uTAA.value=this.temporalAA?1:0
    this.u.uJitter.value.set(0,0)
    const samples=!this.temporalAA&&k>1&&this.dynamicScale>.789?min(this.r.capabilities.maxSamples,4):0
    if(samples!==this.screen.samples){this.screen.dispose();this.screen.samples=samples}
    this.screen.setSize(width,height)
    this.composite.setSize(width,height)
    for(const rt of [this.cooked,this.back,this.front]){
      rt.setSize(this.temporalAA?width:8,this.temporalAA?height:8)
    }
    const scaleMirror=k===3?.826:k===2?.656:.482
    this.lake.setSize(Math.ceil(width*scaleMirror),Math.ceil(height*scaleMirror))
    const f=k===3?.75:k===0?.36:.5
    this.ao.setSize(Math.ceil(f*width),Math.ceil(f*height))
    for(const [i,b] of this.blooms.entries())b.setSize(max(1,width>>(i+1)),max(1,height>>(i+1)))
  }
  // A radiance probe at saddle height sees the valley in every direction.
  // Phase individual face updates across frames during travel. High roughness
  // samples a wider footprint. A hard camera cut invalidates the whole cube.
  reflectArmor(){
    const {r,u,camera,probe,survey}=this
    const enabled=this.quality>=2&&this.dynamicScale>.788
    u.uLocalReflection.value=enabled?1:0
    if(!enabled)return
    const p=u.uPlayer.value
    const dist=this.captured.distanceToSquared(p)
    const cut=dist>35*35
    if(!cut){
      const rate=dist>1.15?(this.quality===3||dist>8?1:2):dist>.09?5:19
      if(this.frame%rate)return
    }
    survey.position.copy(p)
    survey.position.y+=1.94
    survey.updateMatrixWorld()
    u.uCapture.value=u.uMirrored.value=1
    // Glass on the capture layers uses the distant sky during its own
    // pass. Unbind the destination as well as disabling the sample.
    u.uProbe.value=null
    u.uLocalReflection.value=0
    this.quad.material=this.clouds
    const n=cut?6:1
    for(let i=0;i<n;i++){
      const view=survey.children[this.face]
      u.uWorld.value=view.matrixWorld
      u.uInvProj.value=view.projectionMatrixInverse
      this.visibility.sort(this,view,0,probe.width)
      r.setRenderTarget(probe,this.face)
      r.clear()
      probe.texture.generateMipmaps=false
      r.render(this.quad,this.fullCam)
      probe.texture.generateMipmaps=i===n-1
      r.render(this.scene,view)
      this.face=(this.face+1)%6
      if(!this.face)this.captured.copy(p)
    }
    u.uCapture.value=u.uMirrored.value=0
    u.uProbe.value=probe.texture
    u.uLocalReflection.value=1
    u.uWorld.value=camera.matrixWorld
    u.uInvProj.value=camera.projectionMatrixInverse
  }
  reflectLake(){
    const u=this.u,r=this.r,eye=this.camera,mirror=this.mirror
    const strength=this.quality>=2?clamp((36.-eye.position.y)/14.):0
    u.uMirrorStrength.value=strength
    if(!strength)return
    // Reflect the *camera basis*, including roll. Projective coordinates in
    // the water shader keep the reflected prow and paws pinned to the plane.
    const direction=eye.getWorldDirection(v())
    direction.y*=-1
    mirror.position.copy(eye.position);mirror.position.y*=-1
    mirror.up.set(0,1,0).applyQuaternion(eye.quaternion);mirror.up.y*=-1
    mirror.lookAt(direction.add(mirror.position))
    mirror.fov=eye.fov+4.51
    mirror.aspect=eye.aspect
    mirror.updateProjectionMatrix()
    mirror.updateMatrixWorld()
    u.uMirrorPV.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
    u.uWorld.value=mirror.matrixWorld
    u.uInvProj.value=mirror.projectionMatrixInverse
    u.uMirrored.value=1
    this.visibility.sort(this,mirror,0)
    this.blit(this.lake,this.clouds)
    r.render(this.scene,mirror)
    u.uMirrored.value=0
    u.uWorld.value=eye.matrixWorld
    u.uInvProj.value=eye.projectionMatrixInverse
  }
  // High coverage from many layers of metal, walls, and folded leaves.
  // Reject hidden samples before running the surface, lighting and fog
  // calculations. Keep the same vertex and coverage paths in both passes.
  fillDepth(){
    if(this.quality<2||this.screen.width*this.screen.height<1390000)return
    const {occluders,camera}=this
    camera.layers.set(8)
    for(let i=0;i<occluders.length;i++){
      const m=occluders[i]
      m[0].material=m[2]
    }
    this.r.render(this.scene,camera)
    for(let i=0;i<occluders.length;i++){
      const m=occluders[i]
      m[0].material=m[1]
    }
    camera.layers.set(0)
  }
  render(){
    this.needsDraw=false
    const r=this.r,u=this.u,cam=this.camera
    this.refineTerrain?.()
    if(!this.frame){
      for(const texture of [u.uLeaves,u.uBaseMaps,u.uReliefMaps,u.uHeight,u.uAlps]){
        if(texture.value)staticTexture(texture.value)
      }
      this.scene.traverse(m=>{
        const flags=m.material?.defines
        if(m.isMesh&&m.layers.isEnabled(0))staticMesh(m)
        if(m.isMesh&&m.layers.isEnabled(0)&&this.masks.has(m.material)){
          m.layers.enable(8)
          this.occluders.push([m,m.material,this.masks.get(m.material)])
        }
        if(m.isMesh&&m.layers.isEnabled(0)&&!flags?.MEADOW&&!flags?.WATER&&(!m.material.transparent||flags?.STREAM)){
          m.layers.enable(5)
          if(!flags?.RIG)m.layers.enable(7)
        }
        if(m.material?.transparent||m.material?.defines?.WATER){
          m.layers.disable(0)
          m.layers.enable(6)
        }
      })
    }
    r.info.reset()
    cam.updateMatrixWorld()
    this.scene.updateMatrixWorld()
    this.scene.matrixWorldAutoUpdate=false
    const anchor=u.uPlayer.value
    for(let i=0;i<this.clips.length;i++){
      const m=this.clips[i]
      m[0].material=m[2]
    }
    r.setClearColor(0xffffff)
    for(const c of this.shadows){
      if(c.update(anchor,this.sun,this.frame)){
        this.visibility.sort(this,c.cam,c.id+1)
        r.setRenderTarget(c.map);r.clear()
        r.render(this.scene,c.cam)
      }
    }
    for(let i=0;i<this.clips.length;i++){
      const m=this.clips[i]
      m[0].material=m[1]
    }
    r.setClearColor(0x6999b3)
    this.reflectArmor()
    this.reflectLake()
    if(this.temporalAA)this.history.begin(this)
    u.uDiscAngle.value=this.temporalAA?this.frame*2.399963%6.283185:0
    this.visibility.sort(this,cam,0)
    this.blit(this.screen,this.clouds)
    this.fillDepth()
    r.render(this.scene,cam)
    this.blit(this.composite,this.resolve)
    cam.layers.set(6)
    r.render(this.scene,cam)
    cam.layers.set(0)
    this.blit(this.ao,this.contact)
    let prev=this.composite
    for(const bloom of this.blooms){
      const params=this.down.uniforms
      params.uInput.value=prev.texture
      params.uThreshold.value=prev===this.composite?1:0
      params.uStep.value.set(1.23/prev.width,1.23/prev.height)
      this.blit(bloom,this.down)
      prev=bloom
    }
    u.uSeed.value=(this.frame*37)%512
    const finish=u.uLens.value.y>0?this.portrait:this.finish
    if(this.temporalAA){
      this.blit(this.cooked,finish)
      u.uPrior.value=this.back.texture
      this.blit(this.front,this.temporal)
      u.uPrior.value=this.front.texture
      this.blit(null,this.display)
      const swap=this.front;this.front=this.back;this.back=swap
      this.history.end(cam)
    }else this.blit(null,finish)
    this.frame++
    this.tris=r.info.render.triangles
    this.calls=r.info.render.calls
  }
}
