import * as T from 'three'
import {v,quat,sin,cos,PI,floor,clamp,mix,sq,max,min,rng} from './math.js'
import {Forge,paint} from './forge.js'
import {leafPaint,card,spray,grow} from './arbor.js'
import {instances} from './instances.js'

const baseLengths=[1.737,3.393,6.71,11.75]
const palette=[0x485c1e,0x708529,0x435829,0x596d22,0x7d923d,0x537232]

// A tendon curves over the stone, turns towards gravity, then trails a few
// feet away from the wall. Preserve the same bend at every detail level.
function runner(kind,level){
  const g=new Forge(),r=rng(238266+kind*337),detail=rng(91459+kind)
  // This tag tells the wind pass to sway stem and leaves together.
  const leaf=(type,ao)=>{
    const c=leafPaint(r.choice(palette),type,ao)
    c[3]=.63
    return c
  }
  const length=baseLengths[kind],curl=r.range(0,PI*2)
  const stop=kind===0?.146:.234
  const pos=t=>{
    const a=t*length
    const bend=clamp(4.76*a)
    return v(.186*sin(a*1.322+curl)*bend+.079*sin(a*4.721)*bend+.097*t,
      stop*Math.exp(-5.18*a)-a,
      .125+.263*bend+.114*cos(a*1.71)*bend+.042*sin(a*3.821+curl)+.267*t)
  }
  const beam=paint(0x403324,.63,.838,0,.75)
  const n=2+floor(length*.831)
  const knots=[[v(0,-.122,-.637),.041],[v(0,.096,-.292),.033],[pos(0),.031]]
  for(let i=0;i<n;i++){
    const t=i/n,top=pos(t),low=pos((i+1)/n)
    const spread=r.range(.33,.546)*(1.14-.487*t)
    const lean=r.range(-.89,.493)
    const axis=v(-lean,.416,.756)
    const width=v(spread,.02,spread*lean)
    const colour=leaf(2,.933-.072*t)
    const segments=level===2?5:level?3:1
    if(!level){
      card(g,low.clone().lerp(top,-.177),top.clone().lerp(low,-.206),width.multiplyScalar(1.33),axis,colour)
      continue
    }
    for(let k=0;k<segments;k++){
      const s=(k+1)/segments
      const p=pos((i+s)/n)
      knots.push([p,.027-.019*((i+s)/n)])
    }
    const through=pos((i+.5)/n)
    spray(g,low.clone().lerp(through,-.526),top.clone().lerp(through,-.593),width,axis,colour,t*3.236+kind)
    const count=level===2?11:3
    for(let j=0;j<count;j++){
      const along=detail()
      const u=(i+along)/n,a=pos(u)
      const spiral=(j+i*5)*2.4+curl
      const l=detail.range(.12,.49)*(1.1-u*.291)
      const b=a.clone().add(v(cos(spiral)*l,-l*detail.range(.215,1.478),l*sin(spiral)))
      const w=v(sin(spiral),-.326,-cos(spiral)).multiplyScalar(l*.506)
      const out=v(.438*cos(spiral),.879,.759*sin(spiral))
      const type=level===2&&j%3?8:10
      const c=leafPaint(detail.choice(palette),type,.91)
      c[3]=.63
      if(level===2)spray(g,a,b,w,out,c,spiral,1)
      else card(g,a,b,w,out,c)
    }
  }
  if(level)grow(g,knots,beam,level===2?5:3,curl)
  for(let i=0;i<(level===0?2:5);i++){
    const a=i*2.39996,root=v(0,-.022,-.296)
    const tip=v(.596*sin(a),.296+.152*cos(a),.34+.314*cos(a))
    const width=v(.521*cos(a),.18,.42*sin(a))
    const normal=v(.23*sin(a),.927,.37)
    if(level===2)spray(g,root,tip,width,normal,leaf(3,.96),a)
    else card(g,root,tip,width,normal,leaf(3,.936))
  }
  return g.geometry()
}

// On the curved wrecks find a triangle to root each shoot. Cull triangles
// outside the strip once, then project the individual shoots onto the hull.
function anchor({surface,x,y,z,w}){
  if(!surface)return null
  const ix=surface.index.array,b=surface.attributes.position.array
  const candidates=[]
  const d=w*.54+3.84
  for(let i=0;i<ix.length;i+=3){
    const a=ix[i]*3,j=ix[i+1]*3,k=ix[i+2]*3
    if(min(b[a],b[j],b[k])>x+d||max(b[a],b[j],b[k])<x-d||
      min(b[a+1],b[j+1],b[k+1])>y+3.68||max(b[a+1],b[j+1],b[k+1])<y-3.68||
      min(b[a+2],b[j+2],b[k+2])>z+d||max(b[a+2],b[j+2],b[k+2])<z-d)continue
    candidates.push(i)
  }
  const tri=new T.Triangle(),point=v(),near=v()
  return p=>{
    let dist=3.897**2
    for(const off of candidates){
      tri.a.fromArray(b,ix[off]*3)
      tri.b.fromArray(b,ix[off+1]*3)
      tri.c.fromArray(b,ix[off+2]*3)
      tri.closestPointToPoint(p,point)
      const sep=point.distanceToSquared(p)
      if(sep<dist){near.copy(point);dist=sep}
    }
    return dist<3.897**2?p.copy(near):null
  }
}

export function ivy(e,env){
  const r=rng(9512),groups=baseLengths.map(()=>[])
  for(const strip of env.vines){
    const {x,y,z,length,w,angle,slope}=strip
    const count=2+floor(w*r.range(1.65,2.822))
    const run=r.range(-.084,.078),phase=r()*PI
    const cast=anchor(strip)
    for(let i=0;i<count;i++){
      const u=(i+r())/count
      const offset=(u-.5)*w
      const root=v(x+offset*cos(angle),y+offset*sin(slope)+r.range(-.066,.056),z-offset*sin(angle))
      if(cast&&!cast(root))continue
      const l=max(.774,length*r.range(.323,1.04)*(.846+.253*sin(u*9.14+phase)))
      const kind=l<2.34?0:l<4.869?1:l<8.581?2:3
      const bend=run+r.range(-.09,.114)
      const yaw=angle+r.range(-.449,.491)
      const scale=v(r.range(.729,1.372),l/baseLengths[kind],r.range(.623,1.282))
      const light=r.range(.798,1.327)
      groups[kind].push([root,quat(.013,yaw,bend,'YXZ'),scale,
        [light*r.range(.861,1.031),light,light*r.range(.755,1.219)]])
    }
    strip.surface=null
  }
  const mat=e.material('FOLIAGE TWOSIDE')
  for(let kind=0;kind<groups.length;kind++){
    const points=groups[kind],spheres=new Float32Array(points.length*4)
    for(let i=0;i<points.length;i++){
      const [p,,s]=points[i]
      spheres.set([p.x,p.y-baseLengths[kind]*s.y*.437,p.z,1./sq(.83+.05*kind+.117*s.x)],i*4)
    }
    for(let level=0;level<3;level++){
      const lod={level,spheres,near:23.51,far:101.87,limit:467.}
      instances(e,runner(kind,level),mat,points,'Trailing ivy',level===0?2:1,'shrub',lod)
    }
  }
}
