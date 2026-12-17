// Grow small, overlapping branches in a shallow 3D box. Bake occlusion,
// cutout coverage, pigmentation and a tangent normal field for each spray.
// WebGL can then light thousands of leaves on a single curved branch.
import {writeFileSync} from 'node:fs'
import {deflateSync,crc32} from 'node:zlib'
import {rng,clamp,mix,TAU,PI,smooth} from '../src/math.js'
const {sin,cos,abs,sqrt,floor,ceil,round,exp,pow,min,max,hypot}=Math
const n=768,ss=2,w=n*ss,l=w*w,layers=12
const depth=new Float32Array(l),luma=new Float32Array(l),sx=new Float32Array(l),sy=new Float32Array(l)
const pixel=new Uint8Array(n*n*4*layers)
let r,scale
const scratch=new Float32Array(l)
function put(i,z,b,dx,dy){
  if(z<depth[i])return
  depth[i]=z
  luma[i]=b
  sx[i]=dx;sy[i]=dy
}
// Tapered stems and rachises. The depth buffer resolves foliage on
// opposite sides of a stem while keeping the midrib on the lit face.
function line(x,y,z,u,v,k,rad,t=rad*.61,light=.49){
  x=w*.5+(x-w*.5)*scale;y*=scale
  u=w*.5+(u-w*.5)*scale;v*=scale
  const len=hypot(u-x,v-y)
  if(len<.0001)return
  const dx=(u-x)/len,dy=(v-y)/len,pad=max(rad,t)
  for(let j=max(0,floor(min(y,v)-pad));j<=min(w-1,ceil(max(y,v)+pad));j++){
    for(let i=max(0,floor(min(x,u)-pad));i<=min(w-1,ceil(max(x,u)+pad));i++){
      const d=clamp(((i-x)*dx+(j-y)*dy)/len)
      const h=(i-x)*dy-(j-y)*dx
      const side=h/max(.62,mix(rad,t,d))
      if(abs(side)>1.)continue
      put(j*w+i,mix(z,k,d),light*(.81+.19*(1-side*side)),side*dy*.58,-side*dx*.58)
    }
  }
}
function leaflet(x,y,z,az,len,half,bright,kind=0){
  x=w*.5+(x-w*.5)*scale;y*=scale;len*=scale;half*=scale
  // Upper surface with a folded midrib, a curved tip, a thin serrated
  // margin, and lateral veins whose angle increases near the stem.
  const dx=cos(az),dy=sin(az)
  const turn=r.range(-.209,.209)*len*(kind===4?.17:1),dz=r.range(-.527,.639)*len
  const roll=r.range(-.76,.76),curl=r.range(-.65,.75),fold=r.range(.198,.455)
  const veins=r.range(5.37,8.2),phase=r.range(0,TAU)
  const margin=kind===1?.008:kind===2?.089:.047
  const j0=max(0,ceil(min(y,y+dy*len)-abs(turn)-half-1)),j1=min(w-1,floor(max(y,y+dy*len)+abs(turn)+half+1))
  const i0=max(0,ceil(min(x,x+dx*len)-abs(turn)-half-1)),i1=min(w-1,floor(max(x,x+dx*len)+abs(turn)+half+1))
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
    const a=i-x,b=j-y
    const t=(a*dx+b*dy)/len
    if(t<0||t>1.)continue
    const s=(-a*dy+b*dx-turn*(t-t*t)*3.1)/half
    if(abs(s)>1.15)continue
    const tooth=(veins*2.3*t+.21*abs(s)+phase)%1
    let side=kind===1?max(0.,1.-pow(t,3))*.858:
      pow(4*t*(1.-t),kind===2?.571:.71)*(1.-margin*tooth)
    if(kind===2)side*=.811+.166*sin(1.22+13.58*t)+.133*sin(34.7*t-2.)
    if(abs(s)>side)continue
    const edge=abs(s)/max(.01,side)
    const vein=kind===1?1:abs(((t*veins+31.-abs(s)*.78-.289*edge)%1)-.5)
    const h=1.-smooth(.0,1.11/half,abs(s))
    const pigment=.931+.12*t+.042*sin(27.*s+8.8*t+phase)+.051*edge+.021*(1-2*vein)
    const patina=1.+.198*h+.071*(1-smooth(.0,.075,vein))+.077*s
    const b0=bright*pigment*patina
    const height=z+dz*t-abs(s)*half*fold-s*half*roll+(t-t*t)*curl*len
    const tilt=fold*Math.sign(s)+roll+edge*.116*sin(phase+27.*t)
    const incline=-(dz/len+(1.-2.*t)*curl)+.017*sin(t*39+phase)
    const inv=1./sqrt(1.+tilt*tilt+incline*incline)
    put(j*w+i,height,b0,(dx*incline-dy*tilt)*inv,(dy*incline+dx*tilt)*inv)
  }
}
function leaflets(x,y,z,a,span,size,kind=0){
  const dx=cos(a),dy=sin(a)
  const pairs=kind===1?16:kind===3?14:4
  let h=z,px=x,py=y
  const k=r.range(-.163,.163),lift=r.range(-.47,.51),gain=r.range(.78,1.12)
  for(let i=0;i<=pairs;i++){
    const t=(i+.18)/(pairs+.28)
    const u=x+dx*span*t-dy*k*span*sin(PI*t),v=y+dy*span*t+dx*k*span*sin(PI*t)
    const f=z+lift*span*t
    line(px,py,h,u,v,f,max(1.,size*.069*(1.-t*.77)))
    for(let s of [-1,1]){
      const wa=a+(i===pairs?0:s*r.range(.659,1.43)*(1.-t*.47))+r.range(-.07,.07)+k*PI*cos(t*PI)
      const length=size*r.range(.751,1.249)*(kind===3?.146+.85*(1.-t*t):.981-.16*t)
      const half=length*r.range(.174,.317)*(kind===1?.233:kind===3?.573:1.)
      leaflet(u,v,f,wa,length,half,gain*r.range(.774,1.204),kind)
      if(i===pairs)break
    }
    px=u;py=v;h=f
  }
}

// Lateral branches alternate along the parent. Slightly different angles
// and vigor on each side give the outer twigs a wind-swept silhouette.
function broadleaf(subtle,maple){
  function branch(x,y,z,a,len,pass,rad){
    const pairs=pass===2?6:pass===1?4:3
    const start=r.range(.139,.292),curve=r.range(-.236,.262),bend=r.range(-.263,.281)
    let px=x,py=y,pz=z
    for(let i=0;i<=pairs;i++){
      const t=mix(start,1,i/pairs)
      const b=a+bend*t
      const hx=x+cos(b)*len*t,hy=y+sin(b)*len*t,hz=z+curve*len*t
      line(px,py,pz,hx,hy,hz,mix(rad,rad*.235,t),mix(rad,rad*.176,t))
      const forward=i===pairs
      const sign=forward?0:i%2===0?-1:1
      const direction=b+sign*r.range(.588,1.232)+r.range(-.154,.183)
      const scale=r.range(.712,1.223)*(1.057-.353*t)
      if(pass>0)branch(hx,hy,hz,direction,len*(pass===2?.42:.439)*scale,pass-1,rad*.627)
      else leaflets(hx,hy,hz,direction,w*r.range(.061,.118),w*r.range(.041,.067)*(subtle?1.46:1.),maple?2:0)
      px=hx;py=hy;pz=hz
    }
  }
  if(!subtle)branch(w*.521,-.01*w,0,PI*.49,w*(maple?.684:.701),2,w*.0065)
  else for(let i=0;i<3;i++)branch(w*.49,0,i*12,PI*(.373+.117*i),w*[.569,.676,.437][i],1,w*.0058)
}
function hemlock(){
  function branch(x,y,z,a,span,rad,pass){
    let dx=cos(a),dy=sin(a),k=r.range(-.096,.075)
    const count=pass===2?26:7
    let px=x,py=y,pz=z
    const lift=r.range(-.214,.282)
    for(let i=1;i<=count;i++){
      const t=i/count
      const u=x+dx*span*t-dy*k*span*sin(PI*t),v=y+dy*span*t+dx*k*span*sin(PI*t)
      const f=z+lift*span*t
      line(px,py,pz,u,v,f,max(1.,rad*(1.-t*.81)))
      const turn=a+k*PI*cos(PI*t)+(i===count?0:(i%2?-1:1)*r.range(.725,1.319)*(.997-.29*t))
      if(pass===2){
        const l=span*r.range(.29,.491)*(1.-t*.668)
        branch(u,v,f,turn,l,rad*.421,1)
      }else leaflets(u,v,f,turn,w*r.range(.059,.131),w*r.range(.028,.062),1)
      px=u;py=v;pz=f
    }
  }
  branch(w*.5,-.002*w,0,1.536,.839*w,w*.0071,2)
}
function drape(){
  for(let j=0;j<15;j++){
    let x0=w*r.range(.136,.796),px=x0,py=w*1.007,pz=w*r.range(-.21,.281)
    const lean=r.range(-.114,.127),size=r.range(.051,.104)*w
    const len=w*r.range(.231,.841),steps=ceil(len/(w*.029)),a=r()*TAU,tone=r.range(.73,.973)
    for(let i=0;i<steps;i++){
      const t=(i+1)/steps
      const x=x0+lean*len*t+size*.424*sin(a+6.*t)
      const y=w-len*t,z=pz+r.range(-.036,.039)*w
      line(px,py,pz,x,y,z,2.97-t*1.749)
      for(let s of [-1,1]){
        const ang=-1.522+r.range(.644,1.943)*s
        const rad=size*(1.18-.514*t)*r.range(.713,1.45)
        leaflet(x,y,z,ang,rad,rad*r.range(.36,.579),tone*r.range(.632,1.315),2)
      }
      px=x;py=y;pz=z
    }
  }
}
function bracken(){
  for(let i=0;i<6;i++){
    const a=(i-2.5)*.218+r.range(-.047,.049)
    const len=w*(1.-.583*abs(a))*r.range(.763,.878)
    leaflets(w*.5,-.024*w,r.range(-61,84),PI*.5+a,len,w*r.range(.138,.253),3)
  }
}
function grasses(){
  for(let i=0;i<217;i++){
    const x=r.range(.192,.808)*w,az=r.range(1.261,1.924)
    const size=w*r.range(.23,.867)
    let px=x,py=-.012*w,pz=r.range(-.145,.186)*w
    const b=1.83+(i%7)*1.821
    const tilt=r.range(-.71,.71)
    const t=r.range(.61,1.214)
    for(let k=0;k<8;k++){
      const angle=az+(7-k)*.019+tilt*k*.186
      const xx=px+cos(angle)*size/8,yy=py+sin(angle)*size/8
      const z=pz+r.range(-7,8)
      line(px,py,pz,xx,yy,z,b*(1-k/8),b*(1-(k+1)/8),t*(.747+.041*k))
      px=xx;py=yy;pz=z
    }
    if(i%4===0)leaflets(px,py,pz,az+tilt*1.14,65,32,1)
  }
}
function twig(maple){
  let px=.5*w,py=-.01*w,pz=0
  const pairs=maple?7:6,turn=r.range(-.067,.068)
  for(let i=0;i<pairs;i++){
    const t=(i+.691)/pairs
    const a=i===pairs-1?0:(i%2?1:-1)*r.range(.91,1.162)*(1.-.171*t)
    const x=(.5+turn*sin(4*t))*w,y=t*.561*w,z=r.range(-67,51)
    line(px,py,pz,x,y,z,w*(.00689-.00436*t),w*(.00642-.00483*t))
    const size=.123*w*r.range(.956,1.11)
    leaflets(x,y,z,PI*.5+a,w*(.306-.057*t),size,maple?2:0)
    px=x;py=y;pz=z
  }
}
function reed(){
  for(let i=0;i<5;i++){
    let px=w*(.42+.037*i),py=-w*.013
    const tilt=(i-2)*.088+r.range(-.047,.045)
    const height=r.range(.57,.925)
    for(let j=0;j<40;j++){
      let t=(j+1)/40
      const x=w*(.42+.037*i+tilt*t*t),y=height*t*w,z=i*80
      line(px,py,z,x,y,z,3,3,.613+t*.51)
      if(t>.587)for(let k=0;k<12;k++){
        const a=1.571-tilt*t*2+r.range(-.827,.856)
        const span=r.range(11,118)*(1.-(t-.6)*1.311)
        line(x,y,z,x+span*cos(a),y+span*sin(a),z+13,r.range(1.74,4.64),.47,r.range(.852,1.297))
      }
      px=x;py=y
    }
  }
}
function blade(){
  leaflet(.5*w,.04*w,0,PI*.5,w*.91,w*.296,1.04,4)
}

// Horizon samples darken the pockets between layers. Premultiplication
// preserves the colors and slope near antialiased cutout edges in mips.
const compass=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]]
function bake(id){
  let sum=0
  const quantize=x=>min(255,max(0,round(x/8)*8))
  for(let y=0;y<w;y++)for(let x=0;x<w;x++){
    const i=x+y*w,z=depth[i]
    if(z< -1e4)continue
    let obscured=0
    for(const [dx,dy] of compass){
      let shadow=0
      for(let dist=4;dist<=42;dist*=3){
        const u=x+dist*dx,v=y+dist*dy
        if(u<0||u>=w||v<0||v>=w)continue
        const dz=depth[u+w*v]-z
        if(dz>2)shadow=max(shadow,dz/(dist+dz+4.))
      }
      obscured+=shadow
    }
    scratch[i]=luma[i]*(1.-obscured*.066)
  }
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    let count=0,b=0,x=0,y=0
    for(let k=0;k<ss;k++)for(let l=0;l<ss;l++){
      const index=(j*ss+k)*w+i*ss+l
      if(depth[index]< -1e4)continue
      count++
      b+=scratch[index]
      x+=sx[index]
      y+=sy[index]
    }
    if(!count)continue
    const m=((id*n+j)*n+i)*4,f=1/(ss*ss)
    const fade=smooth(0,12,min(j,n-j,i,n-i))
    const alpha=count*f*fade
    const scale=fade*f
    sum+=alpha
    pixel[m]=quantize(196*b*scale)
    pixel[m+1]=quantize(128*alpha+127*x*scale)
    pixel[m+2]=quantize(128*alpha+127*y*scale)
    pixel[m+3]=round(alpha*255)
  }
  console.log('Swatch',id,(100*sum/(n*n)).toFixed(1)+'%')
}
const plant=[()=>broadleaf(false,false),hemlock,drape,bracken,()=>broadleaf(true,false),()=>broadleaf(false,true),grasses,blade,
  ()=>twig(false),()=>twig(true),()=>leaflets(.5*w,0,0,PI*.5,w*.71,w*.296),reed]
for(let id=0;id<layers;id++){
  depth.fill(-1e5)
  r=rng(491+id*852)
  scale=[.979,.893,1.,1.,.949,.91,1.,1.,.934,.926,.953,.937][id]
  plant[id]()
  bake(id)
}
const data=deflateSync(pixel,{level:8})
console.log('Packed',data.length)
writeFileSync(new URL('../vendor/foliage.deflate',import.meta.url),data)
if(process.argv.includes('--preview')){
  const channel=(id,body)=>{
    const a=Buffer.alloc(12+body.length)
    a.writeUInt32BE(body.length,0)
    a.write(id,4,'ascii')
    a.set(body,8)
    a.writeUInt32BE(crc32(a.subarray(4,a.length-4)),a.length-4)
    return a
  }
  const size=n/3,width=size*4,height=size*3
  const scan=Buffer.alloc((1+width*3)*height)
  for(let j=0;j<height;j++)for(let i=0;i<width;i++){
    const id=4*floor(j/size)+floor(i/size)
    const d=j*(width*3+1)+1+i*3
    for(let a=0;a<3;a++)for(let b=0;b<3;b++){
      const k=((id*n+n-1-3*(j%size)-a)*n+(i%size)*3+b)*4
      const lum=pixel[k]*(.92+.0016*(pixel[k+1]+pixel[k+2]-pixel[k+3]))/9.
      scan[d]=min(255,scan[d]+lum*.757);scan[d+1]=min(255,scan[d+1]+lum);scan[d+2]=min(255,scan[d+2]+lum*.377)
    }
  }
  const dims=Buffer.alloc(13)
  dims.writeUInt32BE(width,0);dims.writeUInt32BE(height,4);dims[8]=8;dims[9]=2
  const out=Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),channel('IHDR',dims),channel('IDAT',deflateSync(scan)),channel('IEND',Buffer.alloc(0))])
  writeFileSync(new URL('../artifacts/swatches.png',import.meta.url),out)
}
