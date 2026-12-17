import * as T from 'three'
import {v,rng,noise,fbm,sq,exp,floor,mix,smooth,sin,cos,abs,min,max,hypot,clamp,pow,PI} from './math.js'
import {Forge,paint,shade,tint} from './forge.js'

export const MAP=1280, CENTER=-160, EDGE=MAP/2
export const GATE={x:-28,z:-330,y:74,r:65}
export const VENTS=[
  {x:6.4,z:-108,y:37,r:11,name:'The Waystone',koName:'길잡이 돌',area:'PILGRIM’S RISE'},
  {x:-119,z:-192,y:85,r:14,name:'The Cataract',koName:'대폭포',area:'THE FALLING GARDENS'},
  {x:104,z:-314,y:62,r:15,name:'The Observatory',koName:'천문대',area:'CROWN OF THE VALE'}
]
export const FALLS=[
  [-54,-91,12,67],[-66,-90,5.4,68],[-45,-94,3.6,63],
  [107,-152,16,53],[122,-154,6,55],
  [-142,-279,21,95],[62,-413,25,67],[-29,-455,16,73],
]
// b is the square root of the fraction fallen. Integrating a uniform
// rate in b gives y = h - g*t²/2 for every outlet, including spray cuts.
export const DROP_RATES=FALLS.map(([, , ,top])=>Math.sqrt(4.905/(top+3.)))
// Forward mapping from the sheet parameter to the depth of its curved lip.
export function spillDepth(t,warp,sheet=0,width=12){
  const ridge=min(1,width/12)
  return -6+5.818*(1-(1.-min(1.,t/.29))**2)+4.73*t+warp*(.427+t*.94)*ridge+sheet*(t*1.793+.142)
}
export function pathX(z){return 1.56*sin(-z*.072)+.036*(-z)}
export function channel(z){return -19.27-23.031*smooth(189.,245.,-z)}
export function pathDist(x,z){return abs(x-pathX(z)+.53*noise(z*.32,3)+.9*noise(z*.12,4))}
function mesa(x,z,px,pz,rx,rz,w){
  const f=1-sqrtFast(sq((x-px)/rx)+sq((z-pz)/rz))
  return smooth(-w,w,f)
}
const sqrtFast=Math.sqrt
// Terraces are shaped in world units. A single sampled field drives ground, water and feet.
function baseHeight(x,z){
  const radius=sqrtFast(x*x+sq(z-CENTER))
  const d=fbm(x*.019,z*.019,4)
  const m=noise(x*.006+21,z*.006)
  const ripple=fbm(x*.175,z*.175,3)
  const dx=x+d*5+1.1*ripple,dz=z+d*4+ripple*1.3
  const basin=-9+12*m+6*d+1.25*ripple
  let h=basin
  const rim=smooth(186,440,radius+m*32)
  h+=rim*(60+79*m+84*d)
  h+=max(0.,noise(dx*.012,dz*.012+3.5))*(11+33*rim)
  const cliff=mesa(dx,dz,-97,-147,59,53,.175)
  h=max(h, mix(basin,65-5*m+9*d+ripple*2,cliff))
  h=max(h,mix(basin,53+14*d+ripple*1.4,mesa(dx,dz,142,-224,84,70,.14)))
  h=max(h,mix(basin,25+11*d+2*ripple,mesa(dx,dz,72,-88,44,39,.17)))
  h=max(h,mix(basin,70+41*d+5*ripple,mesa(dx,dz,-214,-306,91,68,.19)))
  h=max(h,mix(basin,41+26*d+ripple*3,mesa(dx,dz,87,-346,106,54,.24)))
  h=max(h,mix(basin,73+35*d+ripple*4,mesa(dx,dz,-12,-480,171,65,.23)))
  if(z< -390)h-=smooth(-390,-472,z)*smooth(-670,-580,z)*smooth(178,71,abs(x+34))*31
  h=max(h,mix(basin,29+19*d+ripple*1.6,mesa(dx,dz,-146,-57,79,80,.2)))
  h=max(h,mix(basin,29+18*d+ripple*3,mesa(dx,dz,176,7,99,115,.2)))
  h=max(h,mix(basin,26+14*d+ripple*2,mesa(dx,dz,5,-259,45,51,.27)))
  h=max(h,mix(basin,11+5*d+ripple*2,mesa(dx,dz,-49,-192,27,34,.16)))
  // The southeast landing cuts into the folded ridge. Keep the bank on
  // both sides of the garden and the exposed seam just below its steps.
  if(z>-188&&z<-154&&x>128&&x<180){
    const bed=smooth(25.7,13.9,abs(x-154))*smooth(16.,9.3,abs(z+170.1))
    h=mix(h,min(h,55.014+.537*d+.432*ripple),bed)
  }
  if(z>-124&&z<-90&&x>131&&x<218){
    const canal=smooth(43.,26.,abs(x-174))*smooth(93.,108.,-z)
    h=mix(h,min(h,.77+d*1.33),canal)
  }
  // A long, broken processional way leading out over the reservoir.
  if(z>-180&&z<210&&abs(x)<160){
    const side=abs(dx-pathX(dz))
    let pen=mesa(dx,dz,1,58,77,87,.164)
    let tongue=smooth(18.,7.,side)*smooth(-48,-43,dz)*smooth(25.,1.,z)
    const bank=max(pen,tongue)
    const track=smooth(8,3,abs(x-pathX(z)))
    const proximity=smooth(15.,4.,abs(x)+abs(z))
    const erode=mix(1,.1,track)
    // Roll the paving bed over the brow. A sharp change in grade here
    // would leave a projecting shelf under the first downhill row.
    const brow=min(z+3,0)-sq(max(0,1.958-abs(z+3)))*track/(4.*1.958)
    const ground=44+brow*.32+max(0,z)*.062+max(z-16.,0)*.055+
                 erode*(d*6.4+ripple*1.21+noise(x*.049,z*.078)*2)*(1.-proximity)
    h=max(h,mix(basin,ground,bank))
    const landing=max(mesa(dx,dz,8,-93,26,39,.12),
       smooth(-99.,-63.,z)*smooth(-54.,-58.,dz)*smooth(17.,7.,side))
    h=max(h,mix(basin,26.7+(z+64)*.048+erode*(6*d+ripple),landing))
  }
  for(const node of VENTS){
    const a=abs(x-node.x),b=abs(z-node.z)
    if(a<node.r*2.1&&b<node.r*2.1){
      const f=smooth(node.r*2.,node.r*.53,sqrtFast(a*a+b*b))
      h=max(h,mix(basin,node.y-13+d*2,f))
    }
  }
  if(z< -4) {
    for(let i=0;i<FALLS.length;i++){
      let f=FALLS[i], distX=abs(x-f[0]),distZ=z-f[1]
      if(distX>f[2]+10||distZ>15||distZ< -42)continue
      let mask=smooth(f[2]*.6+7,f[2]*.48,distX)*smooth(-38,-9,distZ)*smooth(14,1,distZ)
      const top=mix(basin-1,f[3]-.6+d*.59,smooth(-1,-4,distZ))
      h=mix(h,top,mask)
    }
  }
  // The ferry passage cuts between the two basalt shelves. A gradual bend
  // leaves room for a rider to bank before the narrowest reach.
  if(x>-59&&x<0&&z< -151&&z> -268){
    const bed=abs(x-channel(z)+.825*ripple)
    const weight=smooth(12.4,5.83,bed)*smooth(151,176,-z)*smooth(268,242,-z)
    h=mix(h,min(h,-5.3+1.33*ripple),weight)
  }
  return h
}
function alpine(x,z,base){
  let r=hypot(x,z-CENTER)
  let t=smooth(302,684,r)
  if(!t)return base
  let a=atan(x,z-CENTER)
  let massif=0.
  for(const [mx,mz,rad,peak] of PEAKS){
    let f=sq((x-mx)/rad)+sq((z-mz)/rad)
    if(f<1.)massif=max(massif,pow(1-sqrtFast(f),1.22)*peak)
  }
  let dx=x+fbm(x*.005,z*.005,4)*75,dz=z+fbm(x*.005+133,z*.005,4)*75
  let crag=1.-abs(fbm(dx*.006,dz*.006,5))
  let ridge=pow(crag,3)*115+fbm(dx*.013,dz*.013,4)*61
  ridge+=smooth(420,700,r)*(1.-abs(fbm(dx*.036,dz*.021,4)))*36
  let m=fbm(dx*.0024,dz*.0024,4)*125
  let value=51+ridge+m+massif
  if(r>432){
    const ribs=fbm(dx*.027+dz*.006,dz*.017,4)
    const scree=fbm(dx*.059,dz*.043,3)
    value+=smooth(432,597,r)*(53*(.329-abs(ribs))+22*scree)
  }
  value+=max(0,r-670)*.084+47*sin(a*2.7+.3)
  return mix(base*(1.-.33*smooth(248.,431.,r)),value*.432,t)
}
const atan=Math.atan2
const PEAKS=[
  [-424,-643,308,283],[305,-640,280,246],[5,-839,368,232],
  [-86,-804,172,408],[-233,-766,203,357],[-6,-728,147,326],
  [-189,-911,246,314],[708,-344,387,385],[-664,28,366,351],
  [-404,414,330,284],[223,573,376,326],[714,286,350,318],
  [506,-983,455,415],[-892,-763,427,499],[52,-1445,682,564],
]

export function raiseRows(begin=0,end=MAP+1,step=1){
  const out=new Float32Array(Math.ceil((end-begin)/step)*(MAP+1))
  let k=0
  for(let i=begin;i<end;i+=step){
    for(let j=0;j<=MAP;j++){
      const x=j-EDGE,z=i-EDGE+CENTER
      out[k++]=alpine(x,z,baseHeight(x,z))
    }
  }
  return out
}

export class Land {
  constructor(field=raiseRows()) {
    this.field=field
    this.soil=this.field
    this.solids=[]
    this.grid=new Map()
    this.courts=new Map()
  }
  ground(x,z){
    let u=x+EDGE,t=z+EDGE-CENTER
    if(u<0||u>=MAP||t<0||t>=MAP)return alpine(x,z,baseHeight(x,z))
    const a=floor(u),b=floor(t),ix=b*(MAP+1)+a,iz=ix+MAP+1,h=this.field
    u-=a;t-=b
    return mix(mix(h[ix],h[ix+1],u),mix(h[iz],h[iz+1],u),t)
  }
  normal(x,z,s=.73){
    const l=this.ground(x-s,z),r=this.ground(x+s,z)
    return v(l-r,s*2,this.ground(x,z-s)-this.ground(x,z+s)).normalize()
  }
  // Sample the actual diagonal beneath a plant. This field stays fixed
  // when the more forgiving contact envelope is added for the mount.
  planting(x,z,n){
    const step=max(abs(x),abs(z-CENTER))<256?1:2
    const a=floor(x/step),b=floor((z-CENTER)/step)
    const u=x/step-a,t=(z-CENTER)/step-b
    const stride=(MAP+1)*step,k=(b*step+EDGE)*(MAP+1)+(a*step+EDGE)
    const field=this.soil
    const p=field[k],q=field[k+step],r=field[k+stride],s=field[k+stride+step]
    let dx,dz,h
    if((a+b)&1){
      dx=u>t?q-p:s-r
      dz=u>t?s-q:r-p
      h=p+u*dx+t*dz
    }else{
      const left=u+t<1.
      dx=left?q-p:s-r;dz=left?r-p:s-q
      h=left?p+u*dx+t*dz:s-(1.-u)*dx-(1.-t)*dz
    }
    n.set(-dx,step,-dz).normalize()
    return h
  }
  index(solid){
    const {x,z,hx,hz}=solid
    solid.id=this.solids.push(solid)-1
    for(let i=floor((x-hx-4)/32);i<=floor((x+hx+4)/32);i++){
      for(let j=floor((z-hz-4)/32);j<=floor((z+hz+4)/32);j++){
        const id=1024*i+j
        if(!this.grid.has(id))this.grid.set(id,[])
        this.grid.get(id).push(solid)
      }
    }
    return solid
  }
  nearby(x,z,r){
    const out=[],seen=new Set()
    for(let i=floor((x-r)/32);i<=floor((x+r)/32);i++){
      for(let j=floor((z-r)/32);j<=floor((z+r)/32);j++){
        const group=this.grid.get(1024*i+j)
        if(!group)continue
        for(const s of group){
          if(seen.has(s)||abs(s.x-x)>s.hx+r||abs(s.z-z)>s.hz+r)continue
          seen.add(s)
          out.push(s)
        }
      }
    }
    return out.sort((a,b)=>a.id-b.id)
  }
  addCylinder(x,z,r,y,base=-32,name=''){
    return this.index({x,z,rx:r,rz:r,hx:r,hz:r,circle:true,y,base,name,c:1,s:0,yaw:0})
  }
  // The hull carries momentum over tiny gaps, while the toes need the exact
  // masonry. Bin static triangles into horizontal slices on the first climb.
  cladding(first,mesh){
    mesh.geometry.userData.contact=true
    const geometry=mesh.geometry,vertices=geometry.attributes.position
    const indices=geometry.index.array,ray=new T.Ray()
    const a=v(),b=v(),c=v(),hit=v()
    let levels
    const sample=(p,n)=>{
      if(!levels){
        levels=new Map()
        for(let i=0;i<indices.length;i+=3){
          const x=vertices.getY(indices[i]),y=vertices.getY(indices[i+1]),z=vertices.getY(indices[i+2])
          const end=floor((max(x,y,z)+.66)/2)
          for(let k=floor((min(x,y,z)-.66)/2);k<=end;k++){
            if(!levels.has(k))levels.set(k,[])
            levels.get(k).push(i)
          }
        }
      }
      const list=levels.get(floor(p.y/2))
      if(!list)return null
      ray.origin.copy(p).addScaledVector(n,.818)
      ray.direction.copy(n).negate()
      let best=2.58
      for(const i of list){
        a.fromBufferAttribute(vertices,indices[i])
        b.fromBufferAttribute(vertices,indices[i+1])
        c.fromBufferAttribute(vertices,indices[i+2])
        if(p.x<min(a.x,b.x,c.x)-1.83||p.x>max(a.x,b.x,c.x)+1.83||
          p.z<min(a.z,b.z,c.z)-1.83||p.z>max(a.z,b.z,c.z)+1.83)continue
        if(ray.intersectTriangle(a,b,c,false,hit))best=min(best,hit.distanceTo(ray.origin))
      }
      return best<2.58?.818-best:null
    }
    for(let i=first;i<this.solids.length;i++)this.solids[i].cladding=sample
  }
  // A finite capsule follows a raked rail more closely than a stack of cylinders.
  addRail(a,b,r){
    const d=b.clone().sub(a)
    const rail={a,d,inv:1/max(.001,d.lengthSq())}
    return this.index({x:(a.x+b.x)*.5,z:(a.z+b.z)*.5,rx:r,rz:r,
      hx:abs(d.x)*.5+r,hz:abs(d.z)*.5+r,y:max(a.y,b.y)+r,base:min(a.y,b.y)-r,
      circle:true,natural:true,rail})
  }
  // A radial section swept across the whole width of an arch. A broken
  // span registers only the two surviving angular intervals.
  addArch(x,y,z,radius,thick,width,a=0,b=PI){
    const outer=radius+thick
    const rail={arc:true,a,b,cy:y,radius,thick,width}
    return this.index({x,z,rx:outer,rz:width,hx:outer,hz:width,y:y+outer,base:y-.031,
      circle:false,natural:true,rail,name:'Arch'})
  }
  archGap(s,x,y,z,normal){
    const {a,b,cy,radius,thick,width}=s.rail
    const dx=x-s.x,dy=y-cy,dz=z-s.z
    const angle=Math.atan2(max(.0,dy),dx)
    const distance=hypot(dx,dy)
    let nx=dx/max(.0001,distance),ny=dy/max(.0001,distance)
    let gap=abs(distance-radius)-thick
    if(angle<a||angle>b||dy<0){
      const c=clamp(angle,a,b)
      const u=cos(c),v=sin(c)
      const nearest=clamp(dx*u+dy*v,radius-thick,radius+thick)
      nx=dx-u*nearest;ny=dy-v*nearest
      gap=hypot(nx,ny)
      if(gap>0){nx/=gap;ny/=gap}
    }else if(distance<radius){nx=-nx;ny=-ny}
    const end=abs(dz)-width
    if(normal){
      const sign=dz<0?-1:1
      if(gap>0&&end>0)normal.set(nx*gap,ny*gap,end*sign).normalize()
      else if(end>gap)normal.set(0,0,sign)
      else normal.set(nx,ny,0)
    }
    return gap>0&&end>0?hypot(gap,end):max(gap,end)
  }
  railGap(s,x,y,z,normal=null){
    if(s.rail.arc)return this.archGap(s,x,y,z,normal)
    const {a,d,inv}=s.rail
    let u=x-a.x,h=y-a.y,w=z-a.z
    const k=clamp((u*d.x+h*d.y+w*d.z)*inv)
    u-=d.x*k;h-=d.y*k;w-=d.z*k
    if(normal)normal.set(u,h,w).normalize()
    return Math.sqrt(u*u+h*h+w*w)-s.rx
  }
  addTree(x,base,z,r,height,axis,kind){
    return this.index({x,z,rx:r,rz:r,hx:r+abs(axis.x),hz:r+abs(axis.z),y:base+axis.y,
      dx:axis.x/axis.y,dz:axis.z/axis.y,circle:true,tree:true,natural:true,base,
      crown:base+height,kind,leafTime:-1,name:'Trunk'})
  }
  addBox(x,z,rx,rz,y,base=-32,name='',yaw=0,tilt=0,pivot=base){
    const c=cos(yaw),s=sin(yaw),slope=-Math.tan(tilt)
    const reach=rx+abs(slope)*max(abs(y-pivot),abs(base-pivot))
    const hx=abs(c)*reach+abs(s)*rz,hz=abs(s)*reach+abs(c)*rz
    return this.index({x,z,rx,rz,hx,hz,yaw,c,s,slope,pivot,circle:false,y,base,name})
  }
  footprint(s,x,z,pad=0,height=s.y){
    if(s.profile)return s.profile(x,z).d<=pad
    if(s.rail)return this.railGap(s,x,height,z)<pad
    let dx=x-s.x,dz=z-s.z
    if(s.tree){
      const t=clamp(height-s.base,0,s.y-s.base)
      dx-=s.dx*t;dz-=s.dz*t
    }
    if(s.circle)return dx*dx+dz*dz<=sq(s.rx+pad)
    return abs(dx*s.c-dz*s.s-s.slope*(height-s.pivot))<=s.rx+pad&&abs(dz*s.c+dx*s.s)<=s.rz+pad
  }
  terrace(s,sample){
    s.slab=sample
    for(let i=floor((s.x-s.hx)/32);i<=floor((s.x+s.hx)/32);i++){
      for(let j=floor((s.z-s.hz)/32);j<=floor((s.z+s.hz)/32);j++){
        const id=1024*i+j
        if(!this.courts.has(id))this.courts.set(id,[])
        this.courts.get(id).push(s)
      }
    }
  }
  deck(s,x,z){
    return s.y+s.slab((x-s.x)*s.c-(z-s.z)*s.s,(z-s.z)*s.c+(x-s.x)*s.s)
  }
  terraceAt(x,z,h){
    const near=this.courts.get(1024*floor(x/32)+floor(z/32))
    if(!near)return h
    for(const s of near){
      if(s.y<h-.146||!this.footprint(s,x,z,0))continue
      h=max(h,this.deck(s,x,z))
    }
    return h
  }
  roof(s,x,z,tread=false){
    if(s.contour)return s.contour(s,x,z,tread)
    if(s.flight){
      const along=(x-s.x)*s.s+(z-s.z)*s.c
      return s.y-s.flight.drop*clamp(.5+.5*along/s.rz)
    }
    if(!s.slope)return s.y
    const delta=(x-s.x)*s.c-(z-s.z)*s.s-s.slope*(s.y-s.pivot)
    return s.y-s.slope*clamp(delta,-s.rx,s.rx)
  }
  surface(x,z,ceiling=Infinity,pad=0,tread=false){
    let h=this.ground(x,z)
    const bucket=pad>2.8?this.solids:this.grid.get(1024*floor(x/32)+floor(z/32))
    if(!bucket)return h
    for(const s of bucket){
      if(s.tree||s.rail)continue
      let y=this.roof(s,x,z,tread)
      if(s.step&&!tread){
        // The suspension rises gradually over ankle-height obstructions.
        // Only the body samples this envelope. A pressure pad still rests
        // on the actual square edge of the box.
        const dx=x-s.x,dz=z-s.z
        const edge=max(abs(dx*s.c-dz*s.s)-s.rx,abs(dz*s.c+dx*s.s)-s.rz)
        if(edge>=.748)continue
        y=mix(s.base,s.y,smooth(.748,-.539,edge))
        if(y<=ceiling)h=max(h,y)
        continue
      }
      if(tread&&s.slab&&this.footprint(s,x,z,0))y=this.deck(s,x,z)
        if(tread&&s.tread)y+=s.tread(x-s.x,z-s.z)
      if(tread&&s.flight){
        const rise=s.flight.drop/s.flight.steps
        y=s.y-(floor((s.y-y)/rise)+.5)*rise
      }
      if(y>h&&y<=ceiling&&this.footprint(s,x,z,pad,y))h=y
    }
    return h
  }
  floor(x,z,ceiling=Infinity,pad=0,tread=false){
    return max(-.24,this.surface(x,z,ceiling,pad,tread))
  }
}

const grass=paint(0x888d3c),lush=paint(0x53652b),dry=paint(0xaea058),dirt=paint(0xb49971),grit=paint(0x82755e)
const cliff=paint(0x77756b),granite=paint(0x434b50),foothill=paint(0x454e34),snow=paint(0xe7eced)
// Canopy density also drives the dark humus beneath the trees. It is
// independent of building placement, level of detail and random seeds.
export function groveHabitat(x,z){
  return .553*noise(x*.0137+54.6,z*.0179)+.323*noise(x*.0456,z*.0478+12.4)+.152*noise(x*.099,z*.128)
}
export function groundColor(x,z,h,N,detail) {
  if(h>108||abs(z-CENTER)>496||abs(x)>496) {
    let f=noise(x*.035,z*.035)
    let k=smooth(100,147,h+f*21+(N.y-.72)*84+noise(x*.09,z*.09)*25)
    let rock=tint(granite,cliff,clamp(f*.51+N.y*.87))
    return tint(tint(foothill,rock,smooth(80,153,h)),snow,k)
  }
  let damp=noise(x*.079,z*.079),tex=noise(x*.34,z*.34)
  let green=tint(lush,grass,smooth(-.64,.64,damp+tex*.3))
  let c=tint(green,dry,smooth(.02,.78,noise(x*.027,z*.034)+.24*tex))
  const canopy=smooth(-.124,.476,groveHabitat(x,z))*smooth(23,71,abs(x)+abs(z))
  if(canopy>0.)c=tint(c,shade(lush,.691+damp*.216),canopy*.874)
  if(abs(x)<38&&z>-118&&z<82) {
    const dist=pathDist(x,z)
    c=tint(c,tint(grit,dirt,clamp(.6+tex*.64)),smooth(4.5,1.86,dist+tex*.57))
  }
  if(h<4.)c=tint(c,grit,smooth(4,.7,h))
  return shade(c,1.+((detail?noise(x*1.15,z*1.15):.0)*.084+tex*.066))
}

// Distant tiles share coarser index buffers. Fans along their four outside
// edges retain *all* full-detail neighbours so the silhouette stays watertight.
function tileIndices(n,d,skirt){
  const a=[],row=n+1
  for(let i=0;i<n;i+=d)for(let j=0;j<n;j+=d){
    const k=i*row+j,s=d*row
    if(i&&j&&i+d<n&&j+d<n){
      if(((i+j)/d)%2)a.push(k,k+s,k+s+d,k,k+s+d,k+d)
      else a.push(k,k+s,k+d,k+d,k+s,k+s+d)
      continue
    }
    const center=k+(s+d)/2
    const fan=(p,inc,full)=>{
      if(full)for(let r=0;r<d;r++)a.push(center,p+inc*r,p+inc*(r+1))
      else a.push(center,p,p+inc*d)
    }
    fan(k,row,j===0)
    fan(k+s,1,i+d===n)
    fan(k+s+d,-row,j+d===n)
    fan(k+d,-1,i===0)
  }
  for(const ix of skirt)a.push(ix)
  return new T.Uint16BufferAttribute(a,1)
}

export function makeLand(e,land,range) {
  const stride=MAP+1
  const data=new Float32Array(stride*stride)
  for(let i=0;i<data.length;i++)data[i]=(land.field[i]+112)/512
  const map=new T.DataTexture(data,stride,stride,T.RedFormat,T.FloatType)
  if(e.r.extensions.has('OES_texture_float_linear'))map.magFilter=map.minFilter=T.LinearFilter
  map.needsUpdate=true
  e.u.uHeight.value=map
  const terrain=e.material('TERRAIN'),far=e.material('DISTANT ALPINE')
  const layouts=new Map(),tiles=[]
  e.refineTerrain=()=>{
    const at=e.u.uPlayer.value
    const k=e.quality
    const limit=e.software&&k===0?38:[79,143,226,432][k]
    for(const q of tiles){
      const dx=max(abs(at.x-q.x)-q.r,0),dz=max(abs(at.z-q.z)-q.r,0)
      const range=Math.sqrt(dx*dx+dz*dz)/q.stride
      const old=q.level
      const modifier=old===0?1.043:.953
      const half=range<limit*(old===2?2.18:2.38)||k===3||q.stride>=4&&k>=1
      const level=range<limit*modifier?0:half?1:2
      if(old!==level){
        q.level=level
        q.mesh.geometry.setIndex(q.layout[level])
      }
    }
  }
  function mountain(x,z){
    const radius=max(abs(x),abs(z-CENTER))
    const mask=smooth(512.,631.,radius)*smooth(1280.,1190.,radius)
    if(!range||mask<=0)return land.ground(x,z)
    const summit=range.sample(x,z)
    return mask===1?summit:mix(land.ground(x,z),summit,mask)
  }
  land.skyline=mountain
  function tile(x0,z0,sz,step,distant){
    const n=sz/step
    const g=new Forge(false,(n+1)*(n+1)+16*n,2*n*n+8*n)
    for(let i=0;i<=n;i++)for(let j=0;j<=n;j++){
      let x=x0+j*step,z=z0+i*step
      if(distant&&range){
        const h=mountain(x,z),r=step*.921
        const N=v(mountain(x-r,z)-mountain(x+r,z),2*r,mountain(x,z-r)-mountain(x,z+r)).normalize()
        g.vertex(v(x,h,z),N,cliff,range.sample(x,z,1))
      }else{
        const h=land.ground(x,z),N=land.normal(x,z,step*.87)
        const c=groundColor(x,z,h,N,step<2)
        g.vertex(v(x,h,z),N,c)
      }
      if(i&&j){
        let k=i*(n+1)+j
        if((i+j)%2)g.index.push(k-n-2,k-1,k,k-n-2,k,k-n-1)
        else g.index.push(k-n-2,k-1,k-n-1,k-n-1,k-1,k)
      }
    }
    // Overlapping skirts seal different resolution rings at the tile borders.
    for(let j=0;j<n;j++){
      for(let [a,b] of [[j,j+1],[(n+1)*n+j+1,(n+1)*n+j],[(j+1)*(n+1),j*(n+1)],[j*(n+1)+n,(j+1)*(n+1)+n]]){
        let p=v().fromArray(g.pos,3*a),q=v().fromArray(g.pos,3*b)
        g.quad(p,q,q.clone().add(v(0,-step*6,0)),p.clone().add(v(0,-step*6,0)),cliff)
      }
    }
    const m=g.mesh(e.scene,distant?far:terrain,'Watershed')
    if(n>=32){
      if(!layouts.has(n)){
        const skirt=g.index.data.subarray(6*n*n)
        layouts.set(n,[m.geometry.index,tileIndices(n,2,skirt),tileIndices(n,4,skirt)])
      }
      tiles.push({mesh:m,layout:layouts.get(n),level:-1,x:x0+sz*.5,z:z0+sz*.5,r:sz*.5,stride:step})
    }
    if(!distant)e.cast(m,3)
  }
  for(let j=-5;j<5;j++)for(let i=-5;i<5;i++){
    const a=max(abs(j+.5),abs(i+.5))
    tile(128*i,128*j+CENTER,128,a<2?1:a<4||range?2:4,a>=4)
  }
  // Far mountain apron beyond the simulation area
  for(let j=-7;j<7;j++)for(let i=-7;i<7;i++){
    if(max(abs(j+.5),abs(i+.5))<2)continue
    const q=320
    const band=max(abs(j+.5),abs(i+.5))
    tile(q*i,q*j+CENTER,q,band>4?20:range?2.5:band>3?10:5,true)
  }
  // Bias the pool tessellation toward the observer. The fine central grid
  // resolves a crest at the paws. The outer bands cover the entire basin.
  const n=e.software?114:304,row=n+1
  const points=new Float32Array(3*row*row),triangles=new Uint32Array(n*n*6)
  let tri=0
  const warp=q=>q*(20.+24.*q*q+94.*q**8+1038.*q**22)
  for(let i=0;i<=n;i++)for(let j=0;j<=n;j++){
    const k=i*row+j
    points[k*3]=warp(2*j/n-1)
    points[k*3+2]=warp(2*i/n-1)
    if(i&&j){
      triangles[tri++]=k-row-1;triangles[tri++]=k-1;triangles[tri++]=k
      triangles[tri++]=k-row-1;triangles[tri++]=k;triangles[tri++]=k-row
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(points,3))
  geo.setIndex(new T.BufferAttribute(triangles,1))
  const pool=new T.Mesh(geo,e.material('WATER'))
  pool.name='The flooded caldera'
  pool.frustumCulled=false
  e.scene.add(pool)
  let g=new Forge()
  FALLS.forEach(([x,z,width,top],idx)=>{
    e.u.uFalls.value[idx].set(x,top+3,z+4.55,width*.729+1.69)
    const m=83,n=24+Math.ceil(width*3.17)
    for(let sheet=0;sheet<2;sheet++){
      const start=g.count
      const ink=paint(sheet?0x183442:0x337fa1,(idx+.5)/FALLS.length)
      const upstream=sheet===0?16:0
      for(let j=-upstream;j<=m;j++)for(let i=0;i<=n;i++){
        const u=i/n,t=max(0,j/m)
        const spread=1+t*(.193+sheet*.556)
        const warp=noise(u*8.84,idx+.35*sheet)
        const eddy=noise(u*6.84+idx*8.3,t*5.17-idx)
        const px=x+(u-.5)*width*spread+t*(warp*.473+eddy*(.17+sheet*.76))
        const py=top+.241+noise(px*.5,18)*.162-(top+3)*t*t+sheet*.171
        const pz=z+min(0,j)*1.071+spillDepth(t,warp,sheet,width)+eddy*t*(.267+sheet*.58)
        g.vertex(v(px,py,pz),v(0,1.-t,smooth(0,.32,t)).normalize(),ink,u,j<0?j/39:t)
        const k=start+(j+upstream)*(n+1)+i
        if(i&&j+upstream)g.index.push(k-n-2,k-1,k,k-n-2,k,k-n-1)
      }
    }
  })
  const stream=e.material('STREAM',null,{transparent:true,depthWrite:false})
  stream.forceSinglePass=true
  g.mesh(e.scene,stream,'Spillways').renderOrder=1
}
