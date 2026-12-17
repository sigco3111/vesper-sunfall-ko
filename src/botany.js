import {v,rng,sin,cos,PI,TAU,mix,smooth,clamp,max,abs} from './math.js'
import {Forge,paint,shade,tint} from './forge.js'
import {leafPaint,card,spray,grow} from './arbor.js'

const Y=v(0,1,0)
const radial=(a,d,h=0)=>v(cos(a)*d,h,sin(a)*d)
const blade=(hex,ao=1)=>paint(hex,0,.83,13,ao)
const straw=blade(0xe3c47b)
const sap=blade(0x344625,.573)
const meadow=[0x699140,0x7d8d3b,0x709242,0x566f2e,0x839746,0x567339,0x526d2d,0x728737].map(c=>blade(c))
const frond=[0x668735,0x457025,0x5f802d,0x81a438,0x547a28].map(c=>blade(c))
const midrib=paint(0x55672b,0,.89,15)
const bud=paint(0x4a5a20,0,.846,15)
const silk=paint(0xf5bd48,0,.851,15)

// A leaf is a tapered elliptical cross section swept along a curved axis.
// The tangents and the fold of each half determine its highlight. Roots
// start slightly below the planting surface, even on tilted patches.
function grass(g,start,a,h,w,lean,twist,base,tip,steps,herb=false){
  const dir=radial(a,1)
  const side=radial(a+PI*.5,1)
  const n=radial(a,.76,.471)
  const mid=side.clone()
  const k=g.count
  for(let j=0;j<=steps;j++){
    const t=j/steps
    const bend=t*(.197+.803*t)
    const droop=herb?lean*.619:max(lean-h*.327,0)*.417
    const p=start.clone().addScaledVector(dir,bend*lean).addScaledVector(side,twist*h*.143*sin(t*2.42)*t)
    p.y+=h*t-droop*t*t*t
    const curl=twist*t*1.314
    mid.copy(side).multiplyScalar(cos(curl)).addScaledVector(dir,sin(curl))
    mid.y=-.294*sin(curl)
    const normal=n.clone().addScaledVector(side,-.551*sin(curl))
    normal.y+=t*.961+t*t*droop*.598
    const color=tint(base,tip,smooth(-.04,.951,t))
    const width=w*(herb?sin(PI*(.036+.958*t))**.854:1.-t*t*.811)
    if(j===steps){
      g.vertex(p,normal,tip,.5,1.)
      g.index.push(k+j*2-2,k+j*2-1,k+j*2)
      break
    }
    g.vertex(p.clone().addScaledVector(mid,-width),normal.clone().addScaledVector(mid,-.411),color,0,t)
    g.vertex(p.clone().addScaledVector(mid,width),normal.clone().addScaledVector(mid,.411),color,1,t)
    if(j){
      const m=k+2*j
      g.index.push(m-2,m-1,m+1,m-2,m+1,m)
    }
  }
}

export function tussock(level){
  const g=new Forge(),r=rng(38574)
  const count=[5,11,18][level],steps=[2,3,5][level]
  // A fine second crop between the taller blades, continuous across LOD.
  for(let i=0;i<3;i++){
    const a=i*PI/3-.222
    const p=radial(a,.023,-.049)
    card(g,p,p.clone().add(radial(a+PI*.5,.104,r.range(.365,.517))),
      radial(a,.339),radial(a,.231,1),leafPaint([0x8c9d49,0x9ba34e,0x778536][i],6),.372)
  }
  for(let i=0;i<count;i++){
    const a=r()*TAU
    const radius=.213*r(),w=r.range(.0047,.0134),h=r.range(.189,.609)
    const start=radial(a,radius,-.041)
    const d=a+r.range(-1.15,1.15)
    const lean=r.range(.038,.271)
    const green=r.choice(meadow)
    const yellow=r()**2
    const tip=tint(green,straw,yellow*.687)
    grass(g,start,d,h,w,lean,r.range(-.946,.847),sap,tip,steps)
  }
  return g.geometry()
}
export function seedheads(level){
  const g=new Forge(),r=rng(8478)
  for(let i=0;i<4;i++){
    const a=2.4*i
    const p=radial(a,.069,-.051)
    const strength=r.range(.635,1.082)
    card(g,p,p.clone().add(radial(a,.136,strength)),radial(a+PI*.5,.323),
      radial(a,.576,.783),leafPaint(r.choice([0xe7cb83,0xb7ac6d,0xd1b770]),11),.412)
  }
  if(level)for(let j=0;j<(level===2?7:3);j++){
    const angle=r()*TAU,radius=.171*r(),h=r.range(.443,.82)
    const p=radial(angle,radius,-.043)
    const knee=p.clone().add(radial(angle,.046,h*.514))
    const tip=knee.clone().add(radial(angle,.11,h*.476))
    const end=tip.clone().add(radial(angle,.079,h*.148))
    grow(g,[[p,.0034],[knee,.003],[tip,.0019],[end,.001]],midrib,3,angle)
    for(let m=0;m<8;m++){
      const t=m/8
      const q=tip.clone().lerp(end,t)
      grass(g,q,angle+2.399*m,.028,.0041,.017-.011*t,-.17,blade(0x8c7a42),blade(0xe1c377),2)
    }
  }
  return g.geometry()
}

// Fern rosettes. The pinnae get smaller and turn toward the rachis as
// they approach the tip. Each pair emerges from the same point on it.
export function fern(level){
  const g=new Forge(),r=rng(75821)
  for(let i=0;i<9;i++){
    const a=2.399963*i
    const h=r.range(.477,.91),d=r.range(.377,.773)
    const base=v(0,-.066,0)
    const tip=radial(a,d,h*.437)
    const color=r.choice(frond)
    if(!level||i>=(level===2?5:2)){
      const p=color.slice()
      p[5]=4
      const n=radial(a,.32,1)
      spray(g,base,tip,radial(a+PI*.5,.37),n,p,a)
      continue
    }
    const count=level===2?12:8,nodes=[]
    for(let j=0;j<=count;j++){
      const t=j/count
      const at=radial(a,d*t*(.58+.42*t),h*(1.961*t-1.494*t*t)-.051)
      nodes.push([at,.0057-.0047*t])
      if(!j)continue
      const size=(.072+.135*sin(PI*t))*(1.-.48*t)
      for(const side of [-1,1]){
        const angle=a+side*(1.173-.545*t)
        const hue=shade(color,1.+.157*sin(i*3+t*PI))
        grass(g,at,angle,size*(.623-.372*t),size*.105,size,.068,sap,hue,level===2?3:2,true)
      }
    }
    grow(g,nodes,midrib,3,a)
  }
  for(let i=0;i<6;i++){
    const a=i*2.4
    const p=leafPaint(i%2===0?0x78a43e:0x5f832f,10)
    spray(g,v(0,-.06,0),radial(a,.218,.492),radial(a+PI*.5,.14),radial(a,.592,1),p,a)
  }
  return g.geometry()
}

const palettes=[
  [0xea442b,0xed2617,0xf94816,0xca260d,0xdd2515],
  [0xfff8df,0xf3f4e7,0xeef1ec,0xfff6e6,0xfff7f5],
  [0xf7ae23,0xffca2a,0xfabe19,0xee9c0d,0xffbd32],
]
const sockets=[0x351b23,0xd8a533,0xb7710b]
function petal(g,center,x,z,axis,kind,span,lift,phase,pigment,level){
  const count=[1,2,5][level],slices=[1,2,4][level]
  const pale=kind===1,poppy=!kind
  const root=paint(sockets[kind],0,.837,14,.682)
  const index=g.count
  for(let i=0;i<=count;i++){
    const t=i/count
    for(let j=0;j<=slices;j++){
      const u=j/slices,q=u*2-1
      const belly=sin((.04+.735*t)*PI)
      const w=span*(poppy?.68:pale?.163:.493)*(.133+.902*belly)
      const furrow=sin(q*8.754+phase)
      const h=lift*t*(1.419-.462*t)
        +span*(.207*q*q+.07*furrow)*t+(pale?-.366*span*t*t:.0)
      const around=w*q+span*.11*t*sin(phase)*t
      const reach=span*((poppy?.087:.187)+t*(.867-.136*q*q*t*t)+.036*t*furrow)
      const pos=center.clone().addScaledVector(x,reach).addScaledVector(z,around).addScaledVector(axis,h)
      const n=axis.clone().addScaledVector(x,-lift/span*(1.221-.627*t)).addScaledVector(z,-q*.381-.17*furrow)
      const light=.941+.161*t+.043*furrow
      const color=tint(root,shade(pigment,light),smooth(.018,poppy?.34:.544,t))
      g.vertex(pos,n,color,u,t)
      if(i&&j){
        const k=index+i*(slices+1)+j,l=k-slices-1
        g.index.push(l-1,l,k,l-1,k,k-1)
      }
    }
  }
}

function seedDisc(g,center,x,z,n,span,shade0,shade1,level){
  const ring=[5,7,13][level]
  const rows=level===2?3:1
  const first=g.count
  for(let i=0;i<=rows;i++){
    const t=i/rows*PI*.49
    for(let j=0;j<=ring;j++){
      const a=j/ring*TAU
      const normal=n.clone().multiplyScalar(sin(t)).addScaledVector(x,cos(t)*cos(a)).addScaledVector(z,cos(t)*sin(a))
      const p=center.clone().addScaledVector(normal,span)
      g.vertex(p,normal,tint(shade0,shade1,sin(t)),j/ring,i/rows)
      if(i&&j){
        const k=first+(ring+1)*i+j
        g.index.push(k-ring-2,k-ring-1,k,k-ring-2,k,k-1)
      }
    }
  }
}
export function blooms(kind,level){
  const r=rng(22280+kind),g=new Forge()
  const pale=kind===1,poppy=!kind
  for(let i=0;i<(pale?4:3);i++){
    const a=r()*TAU
    const root=radial(a,r.range(.106,.248),-.048)
    const h=r.range(.481,.88)*(pale?.891:1.)
    const bend=r.range(.108,.212),kink=r.range(-.173,.227)
    const stem=t=>root.clone().add(radial(a+kink*4.*sin(PI*t),bend*t,h*t))
    const sepals=stem(.94)
    const center=stem(1)
    const span=r.range(.047,.079)*(pale?.768:poppy?1.192:.831)
    const n=radial(a+r.range(-.831,.919),r.range(.181,.852),1.).normalize()
    const x=v().crossVectors(n,v(0,0,1)).normalize()
    const z=v().crossVectors(x,n).normalize()
    const count=pale?13:poppy?5:6
    const hue=r.choice(palettes[kind])
    const petalPaint=paint(hue,0,.747,14)
    const mid=paint(poppy?0x321d19:0xd18c13,0,.64,15)
    const summit=paint([0x6b643d,0xffbb19,0xeab011][kind],0,.72,15)
    const next=r.range(-.37,.481)
    const stalk=[]
    for(let j=0;j<=(level===2?6:2);j++){
      const t=j/(level===2?6:2)
      const at=stem(t)
      stalk.push([at,.0051-.0021*t])
      if(level===2&&j>0&&j<5){
        const angle=j*2.4+a
        const tip=at.clone().add(radial(angle,.126,.111))
        spray(g,at,tip,radial(angle+PI*.5,.056),radial(angle,.61,1.),leafPaint(0x63823a,10),angle,1)
      }
    }
    grow(g,stalk,midrib,level===2?5:3,a)
    if(level===2){
      grow(g,[[sepals,.0034],[center,.0065]],bud,5,a)
      for(let k=0;k<4;k++){
        const angle=k*PI*.5
        grass(g,sepals,angle,.057,.006,.032,.156,blade(0x40521c),blade(0x809536),3,true)
      }
    }
    for(let k=0;k<count;k++){
      const t=k*TAU/count+next
      const along=x.clone().multiplyScalar(cos(t)).addScaledVector(z,sin(t))
      const across=v().crossVectors(along,n)
      const size=span*r.range(.889,1.086)
      const lift=span*(poppy?.393:pale?.328:.473)*r.range(.56,1.35)
      petal(g,center,along,across,n,kind,size,lift,t,shade(petalPaint,r.range(.927,1.051)),level)
    }
    const origin=center.clone().addScaledVector(n,.121*span)
    seedDisc(g,origin,x,z,n,span*(poppy?.157:.241),mid,summit,level)
    if(level===2){
      const dots=poppy?14:9
      for(let k=0;k<dots;k++){
        const angle=k*TAU/dots
        const spoke=x.clone().multiplyScalar(cos(angle)).addScaledVector(z,sin(angle))
        const foot=origin.clone().addScaledVector(spoke,.148*span)
        const tip=origin.clone().addScaledVector(spoke,.227*span).addScaledVector(n,span*(.147+.057*sin(5.*k)))
        const tilt=v().crossVectors(spoke,n)
        const delta=tilt.clone().multiplyScalar(.039*span)
        if(poppy)card(g,foot,tip,tilt.clone().multiplyScalar(.011*span),n,mid)
        g.tri(tip.clone().sub(delta),tip.clone().add(delta),tip.clone().addScaledVector(n,.061*span),silk,n)
      }
    }
  }
  return g.geometry()
}
