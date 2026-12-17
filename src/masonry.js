import {paint,metal,glow,shade,Forge} from './forge.js'
import {v,TAU,PI,HALF,clamp,abs,max,min,sin,cos,mix,noise,sq} from './math.js'
export const limestone=paint(0xb6ae93), chalk=paint(0xe0d4b6,.04,.71), white=paint(0xf1e7cb,.05,.56)
export const stone=paint(0x8d8976), grit=paint(0x66665b), basalt=paint(0x404847), night=paint(0x273234),dark=paint(0x162426)
export const jade=metal(0x53756b,.486,.61), zinc=metal(0x677779,.423,.66),brass=metal(0xc59754,.411,.69), rust=metal(0x805136,.589,.527),bronze=metal(0xa47746,.388,.72)
export const gold=metal(0xdeb56f,.29,.71),iron=metal(0x414e50,.399,.72)
export const lumen=glow(0xffb531,2.8), light=glow(0x6af6fe,2.4),sun=glow(0xffdb69,6.7)
export const moss=paint(0x535e2d)
// Reserve the high radiance range on ruin meshes for photosensitive inlay.
// The value above 12 is its output under moonlight, in linear space.
export const trace=(base,power)=>[...base.slice(0,5),12+power,base[6]]
export const goldTrace=trace(brass,2.462),coolTrace=trace(jade,1.924)
// A whole pane has its own 0..1 coordinates for the room behind the glass.
export const glaze=(base,awake=false)=>[...base.slice(0,5),awake?10:9,base[6]]

export function batch(e,g,name,shadows=3,mat='RUIN TWOSIDE'){
  const m=g.mesh(e.scene,e.material(mat),name)
  return shadows?e.cast(m,shadows):m
}

// These wrecks sit in the stone batch but their skins are baked enamel
// and cast steel. Keep the separate interpolated chart on wound cable.
export function wreck(e,land,env,g,name,first,firstVine){
  for(let i=0;i<g.count*2;i+=2){
    if(g.uv[i]===185||g.uv[i]>=186.99&&g.uv[i]<=189.01)continue
    g.uv[i]=182
  }
  const mesh=batch(e,g,name)
  env.support(firstVine,mesh)
  land.cladding(first,mesh)
}

export function stained(e,panes,name){
  if(!panes.count)return
  const mat=e.material('GLAZING TWOSIDE',null,{transparent:true,depthWrite:false})
  const glass=panes.mesh(e.scene,mat,name)
  glass.renderOrder=2
  e.cast(glass,2)
}

export function stripeRing(g,x,y,z,outer,inner,d,p,n,arc=null){
  g.at([x,y,z],[HALF,0,0],()=>g.ring(0,0,0,outer,inner,d,p,n,arc))
}

// Weathered facing stones. Clip a rough octagon along a fault and chamfer
// each resulting edge separately, leaving a narrow open joint in the bedding.
function clip(face,nx,ny,d){
  const out=[]
  for(let i=0;i<face.length;i++){
    const a=face[i],b=face[(i+1)%face.length]
    const fa=a[0]*nx+a[1]*ny-d,fb=b[0]*nx+b[1]*ny-d
    if(fa>=0)out.push(a)
    if((fa<0)!==(fb<0))out.push([mix(a[0],b[0],fa/(fa-fb)),mix(a[1],b[1],fa/(fa-fb))])
  }
  return out
}
function splitStone(g,r,loop,depth,tone,wear,detail){
  const n=loop.length
  if(n<3)return
  const center=v(0,0,.5*depth)
  for(const [x,y] of loop){center.x+=x/n;center.y+=y/n}
  const rows=[[],[],[]],rim=[],sides=[]
  const length=max(.02,depth)
  for(let i=0;i<n;i++){
    const a=loop[i],b=loop[(i+1)%n]
    const x=b[0]-a[0],y=b[1]-a[1]
    const d=Math.hypot(x,y)
    if(d<1e-5)continue
    const side=v(y,-x,0).normalize()
    const pieces=1+(detail?Math.floor(d/(.17+.11*r())):0)
    for(let j=0;j<pieces;j++){
      const u=j?(j+r.range(-.338,.338))/pieces:0
      const p=v(a[0]+x*u,a[1]+y*u,depth*.5)
      const inset=(j?r()**3*.718-.06:0.)*wear
      p.addScaledVector(side,-inset)
      const dist=p.distanceTo(center)
      const fragment=r()**4
      const bevel=wear*(.168+fragment*1.18+r.range(.12,.547))
      const recess=min(.477*length,bevel*(.417+.811*r()))
      const root=p.clone().addScaledVector(side,-.11*wear)
      root.z=-length*.5
      const middle=p.clone()
      middle.z-=recess
      rows[0].push(root);rows[1].push(middle)
      rows[2].push(p.lerp(center,min(.198,bevel/max(.01,dist))))
      sides.push(side)
      const edge=shade(tone,r.range(.817,1.16)-.267*fragment)
      rim.push(edge)
    }
  }
  const count=rows[0].length
  if(count<3)return
  const shadow=shade(tone,.611)
  shadow[6]=tone[6]*.713
  const backNormal=v(0,0,-1)
  const Z=v(0,0,1)
  const hub=g.vertex(center,Z,tone,0,1)
  const origin=g.vertex(v(center.x,center.y,-depth*.5),backNormal,shadow)
  for(let i=0;i<count;i++){
    const j=(i+1)%count
    const [base,middle,top]=rows
    const up=v().subVectors(middle[j],middle[i])
    const lift=v().subVectors(top[i],middle[i])
    const face=up.cross(lift).normalize()
    const edge=face.lerp(Z,.211).normalize()
    const side=sides[i],blend=side.clone().lerp(edge,.387).normalize()
    // Side faces, cut facet and a single top face share an outer bevel
    // normal. The top itself remains flat under the bronze inlay.
    const k=g.vertex(base[i],side,shadow)
    g.vertex(base[j],side,shadow)
    g.vertex(middle[j],blend,rim[j])
    g.vertex(middle[i],blend,rim[i])
    g.vertex(top[j],edge,rim[j])
    g.vertex(top[i],edge,rim[i])
    g.vertex(top[j],Z,tone)
    g.vertex(top[i],Z,tone)
    g.vertex(base[i],backNormal,shadow)
    g.vertex(base[j],backNormal,shadow)
    g.index.push(k,k+1,k+2,k,k+2,k+3,k+3,k+2,k+4,k+3,k+4,k+5,
      hub,k+7,k+6,origin,k+9,k+8)
  }
  g.parts++
}

export function ashlar(g,r,width,height,depth,p,wear=.036,fracture=false,detail=false){
  const x=width*.5,y=height*.5
  const limit=min(x,y,wear*4.93)
  const chip=()=>min(limit,wear*(.84+r()**2*5.167))
  const loop=[
    [-x+chip(),-y],[x-chip(),-y],[x,-y+chip()],[x,y-chip()],
    [x-chip(),y],[-x+chip(),y],[-x,y-chip()],[-x,-y+chip()]
  ]
  if(fracture){
    const angle=r()*PI,a=cos(angle),b=sin(angle)
    const displace=r.range(-.586,.59)*min(x,y)
    const gap=wear*r.range(.15,.693)
    splitStone(g,r,clip(loop,a,b,displace+gap),depth,p,wear,detail)
    const tone=shade(p,r.range(.816,1.08))
    const shift=r.range(-.69,.52)*wear
    g.at([0,0,shift],[r.range(-.023,.021),r.range(-.021,.013),0],()=>
      splitStone(g,r,clip(loop,-a,-b,-displace),depth,tone,wear,detail))
  }else splitStone(g,r,loop,depth,p,wear,detail)
}
