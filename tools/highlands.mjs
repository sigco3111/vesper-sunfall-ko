// Offline deterministic terrain model. All units in metres. The compact
// result is included with the game, so the browser only needs to decode it.
import {writeFileSync} from 'node:fs'
import {deflateSync} from 'node:zlib'
import {rng,noise,fbm,smooth,sq,clamp,mix} from '../src/math.js'
const {max,min,abs,pow,floor,sqrt,round,hypot}=Math
const n=1537,d=2560/(n-1),len=n*n
const r=rng(77593)
const height=new Float32Array(len),runoff=new Float32Array(len)
const timer=performance.now()
function report(text){
  console.log(((performance.now()-timer)*.001).toFixed(2)+'s '+text)
}
// Crests are defined as linked high points, with independently varying
// widths. The northern saddle frames the morning light through the vault.
const arcs=[
  [[-1290,-497,356,397],[-921,-571,311,231],[-776,-748,378,421],[-589,-818,365,223],[-429,-649,213,149],[-325,-791,276,78]],
  [[-671,-1147,419,366],[-496,-980,358,219],[-269,-1101,279,156],[-98,-1278,362,291]],
  [[-209,-741,133,164],[-128,-807,227,233],[-41,-909,306,127],[101,-916,357,213],[185,-792,217,143]],
  [[-86,-667,138,131],[-9,-745,176,219],[153,-895,216,115],[213,-1059,334,273],[342,-1252,361,354]],
  [[135,-655,218,127],[297,-739,227,197],[435,-681,271,102],[616,-849,269,273],[731,-787,218,314],[1067,-1001,456,426]],
  [[591,-511,219,147],[706,-387,283,287],[621,-216,224,169],[748,-142,334,111],[896,173,385,303]],
  [[1284,-645,327,378],[1017,-522,332,289],[888,-381,327,173],[969,-116,484,349],[1153,133,333,389]],
  [[580,57,237,72],[672,229,248,247],[734,341,275,194],[957,473,299,304],[1102,891,462,457]],
  [[621,534,211,189],[367,692,292,226],[135,508,249,137],[-17,673,289,244],[-111,757,211,183],[-376,524,261,145]],
  [[448,823,411,246],[226,964,429,347],[172,916,214,197],[-217,1013,336,328],[-608,918,271,272]],
  [[-118,464,237,92],[-346,367,226,196],[-454,404,246,132],[-721,495,292,322],[-791,384,337,241]],
  [[-590,356,367,163],[-813,210,298,109],[-667,55,237,207],[-764,-153,339,163],[-682,-213,229,236],[-734,-372,244,118]],
  [[-1033,438,465,419],[-956,278,289,216],[-1109,3,429,317],[-941,-196,232,211],[-1046,-418,416,365]],
]
const lines=[]
for(const chain of arcs)for(let i=1;i<chain.length;i++){
  const [x,z,w,h]=chain[i-1],[x1,z1,w1,h1]=chain[i]
  const dx=x1-x,dz=z1-z,pad=max(w,w1)
  lines.push({x,z,w,h,dx,dz,dw:w1-w,dh:h1-h,r2:1/(dx*dx+dz*dz),
    minX:min(x,x1)-pad,maxX:max(x,x1)+pad,minZ:min(z,z1)-pad,maxZ:max(z,z1)+pad})
}
function rise(x,z){
  const a=x+77*fbm(x*.00347,z*.00291,4, .51)+7.68*fbm(x*.017,z*.022,3)
  const b=z+67*fbm(x*.00327-24,z*.0032+71,4,.49)+8.13*fbm(x*.018+23,z*.021,3)
  let peak=0
  for(const l of lines){
    if(a<l.minX||a>l.maxX||b<l.minZ||b>l.maxZ)continue
    const u=a-l.x,v=b-l.z
    const f=clamp((u*l.dx+v*l.dz)*l.r2)
    const q=max(0,1.-sqrt(sq(u-f*l.dx)+sq(v-f*l.dz))/(l.w+f*l.dw))
    const h=(l.h+f*l.dh)*q*(.65+.35*q)
    peak=max(peak,h)
  }
  // Tectonic folds and cross-cutting fault planes at successive scales.
  const dome=fbm(a*.00281+78,b*.00313,4)
  let fissure=0,x0=a*.00728,z0=b*.00571,weight=1
  for(let i=0;i<7;i++){
    const ridge=1-abs(noise(x0,z0))
    const q=ridge*ridge
    fissure+=(q-.486)*weight
    weight*=.496*(.896+.254*q)
    const c=x0*1.806+z0*1.16+11
    z0=z0*1.919-x0*.772+79
    x0=c
  }
  const spine=(38.2+.147*peak)*fissure
  const gap=abs(fbm(x*.00893+7,z*.00948-31,4))
  const saddle=smooth(-512,-780,b)*smooth(249,31,abs(a-b*.157))
  // Deep cross valleys interrupt the long ridges and expose individual
  // pinnacles. Tilt each fault separately from the footprint of the range.
  const fault=fbm(.00473*a-.00341*b+156,.0039*b+.00264*a+22,5)
  const cut=1.-smooth(.019,.354,abs(fault+.12))
  const spur=smooth(.019,.449,abs(fault))
  const massif=peak*(.97-.21*cut+.138*spur)+dome*67+spine+25*(.315-gap)-26.*cut
  return max(2.,45+massif*(1.-.546*saddle))
}
for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const x=i*d-1280,z=j*d-1280-160
  const band=max(abs(x),abs(z+160))
  let h=0
  if(band>391)h=rise(x,z)*smooth(391,509,band)
  height[j*n+i]=h
}
report('Built crests')
function erode(trips){
  for(let i=0;i<trips;i++){
    let x=r.range(4,n-5),y=r.range(4,n-5)
    if(max(abs(x-n*.5),abs(y-n*.5))<248)continue
    let vx=0,vy=0,volume=1,speed=.49,silt=0
    for(let m=0;m<54;m++){
      const a=floor(x),b=floor(y)
      const id=b*n+a,fx=x-a,fy=y-b
      const h0=height[id],h1=height[id+1],h2=height[id+n],h3=height[id+n+1]
      const h=mix(mix(h0,h1,fx),mix(h2,h3,fx),fy)
      const inertia=.28
      vx=vx*inertia-(1-inertia)*mix(h1-h0,h3-h2,fy)
      vy=vy*inertia-(1-inertia)*mix(h2-h0,h3-h1,fx)
      const length=sqrt(vx*vx+vy*vy)
      if(length<.0004)break
      vx/=length;vy/=length
      x+=vx;y+=vy
      if(x<2||y<2||x>=n-3||y>=n-3)break
      const c=floor(x),g=floor(y),next=g*n+c,dx=x-c,dy=y-g
      const drop=h-mix(mix(height[next],height[next+1],dx),mix(height[next+n],height[next+n+1],dx),dy)
      const load=max(.022,drop)*speed*volume*2.61
      runoff[id]+=volume
      if(silt>load||drop<0){
        const dep=drop<0?min(silt,-drop):(silt-load)*.28
        silt-=dep
        height[id]+=dep*(1-fx)*(1-fy)
        height[id+1]+=dep*fx*(1-fy)
        height[id+n]+=dep*(1-fx)*fy
        height[id+n+1]+=dep*fx*fy
      }else{
        // A short cone distributes erosion into the two banks of a rill.
        const carry=min(drop*.784,(load-silt)*.146,.745)
        silt+=carry
        const at=(b+round(fy))*n+a+round(fx),w=.127*carry,v=.051*carry
        height[at]-=.288*carry
        height[at-1]-=w;height[at+1]-=w;height[at+n]-=w;height[at-n]-=w
        height[at-n-1]-=v;height[at-n+1]-=v;height[at+n-1]-=v;height[at+n+1]-=v
      }
      speed=sqrt(max(0.,speed*speed+drop*3.62))
      volume*=.938
    }
  }
}
erode(647000)
report('Weathered slopes')

// A second, shorter scale of deformation breaks the rills into shelves
// where they meet the grain of the rock. Sample both the height and its
// accumulated drainage through the same field.
function fold(){
  const source=height.slice(),drain=runoff.slice()
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const id=j*n+i,h=source[id]
    if(!h)continue
    const x=i*d-1280,z=j*d-1440
    const u=.638*x+.771*z,v=.638*z-.771*x
    const a=fbm(.0111*u,.0131*v,4,.419)
    const b=fbm(.0139*v+131,.00823*u+47,4,.439)
    const steer=smooth(.1,73.,h)
    const stretch=fbm(.00717*x+.00611*z,.00638*x-.00517*z,4,.489)
    const xx=clamp(i+(26.377*a+3.917*b-12.853*stretch)*steer/d,0,n-1.001)
    const zz=clamp(j+(24.136*b-6.377*a+18.21*stretch)*steer/d,0,n-1.001)
    const ix=floor(xx),iz=floor(zz),k=iz*n+ix
    const sample=field=>mix(mix(field[k],field[k+1],xx-ix),
      mix(field[k+n],field[k+n+1],xx-ix),zz-iz)
    const q=sample(source)
    const grain=fbm(u*.059,v*.071,4)
    const seam=(q+.312*x-.213*z+.837*grain+26.7*b)
    const joint=1.-smooth(0.,4.016,abs(seam-18.36*floor(seam/18.36)-9.18))
    const kink=fbm(.0251*u-.013*v,.04669*v+12,4)
    const chasm=1.-smooth(.014,.24,abs(kink*.6+stretch))
    const folded=6.116*grain+2.156*(.326-joint)+10.91*kink-5.836*chasm
    height[id]=max(0.,q+steer*folded)
    runoff[id]=sample(drain)
  }
}
fold()
report('Cut the ledges')

const sun=new Uint8Array(len),ao=new Uint8Array(len),wet=new Uint8Array(len)
const horizon=new Float32Array(len)
let high=0
// Trace the dominant solar ray up the lattice. The penumbra softens as
// the blocker separates from a receiver, particularly in the valleys.
for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const id=j*n+i,h=height[id]
  if(h<=0)continue
  const other=id-n
  const upper=i&&j?mix(horizon[other],horizon[other-1],.386)-.287*d:h
  horizon[id]=max(h,upper)
  sun[id]=round(255*smooth(-4.273,.286,h-upper))
  high=max(high,h)
  let occlusion=0
  for(let k=0;k<8;k++){
    const u=[1,1,0,-1,-1,-1,0,1][k],v=[0,1,1,1,0,-1,-1,-1][k]
    let edge=0
    for(let dist=2;dist<=128;dist*=2){
      const x=i+dist*u,z=j+dist*v
      if(x<0||z<0||x>=n||z>=n)break
      const other=height[z*n+x]
      edge=max(edge,(other-h)/dist)
    }
    const slope=edge/((k%2?1.414:1.)*d)
    occlusion+=slope*slope/(1+slope*slope)
  }
  ao[id]=round(255*clamp(1-occlusion*.198,.163,1))
  wet[id]=round(255*clamp(Math.log1p(runoff[id])*.218))
}
report('Calculated exposure to sky and direct sunlight, summit '+high.toFixed(2)+' m')
const output=Buffer.alloc(len*5)
const words=new Uint16Array(len)
for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const k=j*n+i
  const h=words[k]=round(clamp(height[k],0,1023.98)*64)
  const predictor=i&&j?words[k-n]+words[k-1]-words[k-n-1]:0
  const diff=(h-predictor)<<16>>16
  const code=diff<0?-diff*2-1:diff*2
  output[k]=code
  output[k+len]=code>>>8
}
output.set(sun,len*2)
output.set(ao,len*3)
output.set(wet,len*4)
const packed=deflateSync(output,{level:8})
writeFileSync(new URL('../vendor/highlands.deflate',import.meta.url),packed)
report('Wrote '+packed.length+' bytes')
