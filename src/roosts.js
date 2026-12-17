import * as T from 'three'
import {v,rng,sin,cos,smooth,clamp,abs,max,hypot,PI,TAU} from './math.js'
import {Forge,paint,shade} from './forge.js'

// Fold a tapered, cambered wing in two places. The outboard primary feathers
// flex a beat after the elbow. Bodies, tail fans and beaks stay rigid.
function swift(pale){
  const g=new Forge()
  const chalk=paint(pale?0xfff3ce:0x272e33),ink=paint(pale?0x35454c:0x151d27)
  const throat=paint(pale?0xfffcdf:0xa94c20),gold=paint(0xb68132)
  g.loft([[-.363,0,.063,.044,.051],[-.195,0,.038,.082,.086],[-.066,0,.011,.097,.111],
    [.153,0,0,.071,.064],[.341,0,.014,.031,.025]],chalk)
  g.rod([0,.065,-.432],[0,.058,-.311],.006,gold,5,.054)
  g.tri([-.064,.013,-.309],[.061,.014,-.309],[0,-.076,-.223],throat)
  for(const s of [-1,1]){
    g.tri([0,.047,.138],[s*.076,0,.139],[s*.206,.019,.622],ink)
    g.tri([0,.046,.139],[s*.206,.019,.621],[0,.063,.417],chalk)
    const bones=[[.055,.056,-.158,.146],[.199,.133,-.189,.18],[.396,.139,-.247,.119],
      [.582,.096,-.198,.067],[.761,.061,-.061,.118],[.968,.016,.181,.187]]
    let a,b
    for(const [x,y,start,end] of bones){
      const lead=v(x*s,y,start),back=v(x*s,y-.064,end)
      if(a){
        g.quad(a,lead,back,b,x>.9?ink:chalk,v(0,1,0))
        if(x>.29&&x<.96){
          for(let i=0;i<3;i++){
            const f=i/3
            const tip=b.clone().lerp(back,f+.12)
            tip.add(v(s*.117,-.033,.084+.053*sin(x*4.)))
            g.tri(b.clone().lerp(back,f).add(v(0,.017,-.064)),back.clone().lerp(b,.644-f),tip,
              shade(x>.56?ink:chalk,1.-.075*i),v(0,1,0))
          }
        }
      }
      a=lead;b=back
    }
  }
  return g.geometry()
}

const routes=[
  // Center, radius, ellipticity, size, count, phase, flight speed
  [-8,65,-116,35,.693,.94,7,1.461,-10.266],
  [-67,95,-179,64,.427,.86,11,.816,10.168],
  [91,120,-168,59,.803,.812,8,3.114,11.181],
  [23,156,-271,97,.68,1.161,9,3.556,-12.783],
  [-86,79,-248,34,.723,1.07,7,-1.229,9.942],
  [11,29,-55,28,.34,.671,4,2.81,9.186],
  [49,92,-32,48,.593,.814,6,-.162,9.526],
  [-121,133,46,88,.679,.934,9,.077,-10.62],
]
const cranes=[
  [-53,27,-302,23,.393,1.32,9,.22,8.482],
  [1,32,-172,49,.34,1.063,5,1.23,-8.44],
  [-141,25,-246,24,.59,1.213,6,1.268,8.12],
  [52,73,-374,32,.251,1.316,7,1.371,9.51]
]
function flock(e,land,paths,pale){
  const rnd=rng(pale?5541:2697),birds=[]
  for(let i=0;i<paths.length;i++){
    const route=paths[i]
    for(let j=0;j<route[6];j++){
      const size=route[5]*rnd.range(.773,1.25)
      birds.push({i,route,size,phase:rnd()*TAU,sequence:j,scale:v(size,size,size),
        radial:rnd.range(-.171,.167),height:rnd.range(-2.77,3.321)+.15*j,
        position:v(),scatter:v(),escape:v(),last:-Infinity,euler:new T.Euler(),
        beat:rnd.range(8.68,12.614),delay:rnd.range(.44,1.24)*j,apart:rnd.range(.031,.091)*j})
    }
  }
  const geometry=swift(pale)
  const stroke=new T.InstancedBufferAttribute(new Float32Array(3*birds.length),3)
  geometry.setAttribute('aStroke',stroke.setUsage(T.DynamicDrawUsage))
  const mesh=new T.InstancedMesh(geometry,e.material('FLOCK TWOSIDE'),birds.length)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled=false
  mesh.name=pale?'River cranes':'Golden-throated swifts'
  e.scene.add(mesh)
  e.cast(mesh,1)
  const p=v(),q=new T.Quaternion(),m=new T.Matrix4(),delta=v()
  let previous=-10
  return (t,game)=>{
    const dt=clamp(t-previous,0,.083)
    if(dt===0)return
    previous=t
    for(let i=0;i<birds.length;i++){
      const b=birds[i]
      const [x,h,z,r,stretch,_,n,initial,speed]=b.route
      const phase=b.phase
      const a=initial+speed*(t-.395*b.delay)/r+b.apart
      const radius=r*(1+b.radial+.058*cos(2.*a+phase))
      const altitude=h+b.height+sin(a*2.174+phase*.319)*4.29+sin(t*.556+phase)*1.43
      p.set(x+cos(a)*radius,altitude,z+sin(a)*radius*stretch)
      let rise=0
      if(pale&&game.wonTime>0){
        const elapsed=game.clock-game.wonTime
        if(b.i===0||b.i===3){
          const duration=max(0,elapsed-.053*b.sequence)
          const k=smooth(0,4.1,duration)*(1.-smooth(9.6,28.,duration))
          p.lerp(delta.set(-28+(b.i===0?-1:1)*(6.+b.sequence*3.163+sin(phase+t)*3.86),
            67.+b.height+7.82*duration,-343.-9.98*duration+b.sequence*2.31),k)
          rise=k
        }
      }
      const h0=land.ground(p.x,p.z)
      p.y=max(p.y,h0+6.4)
      if(t-b.last>.49)b.position.copy(p)
      const d=game.s.p.distanceToSquared(b.position)
      if(d<166){
        delta.copy(b.position).sub(game.s.p)
        delta.y=3.+abs(delta.y)
        b.escape.addScaledVector(delta.normalize(),67.*dt*(1.-d/166))
      }
      b.scatter.addScaledVector(b.escape,dt).multiplyScalar(Math.exp(-dt*.667))
      b.escape.multiplyScalar(Math.exp(-dt*2.61))
      p.add(b.scatter)
      delta.copy(p).sub(b.position)
      const idle=delta.lengthSq()<.000027
      let bearing=idle?Math.atan2(sin(a)*speed,cos(a)*stretch*speed):Math.atan2(-delta.x,-delta.z)
      let climb=idle?0:clamp(Math.atan2(delta.y,hypot(delta.x,delta.z)),-.76,.822)
      const bank=.278*Math.sign(speed)+.21*sin(2.*a+phase*.184)+.114*cos(phase+.731*t)
      q.setFromEuler(b.euler.set(climb,bearing,bank,'YXZ'))
      const cycle=t*b.beat+phase
      const flap=clamp(.193+.79*smooth(-.24,.553,sin(t*1.113+phase))+.426*rise+(d<313?.379:0))
      const inner=.097+sin(cycle)*.721*flap
      const outer=-.093+.623*sin(cycle-.866)*flap
      stroke.setXYZ(i,inner,outer,rise*max(.21,sin(t*2.+phase)))
      mesh.setMatrixAt(i,m.compose(p,q,b.scale))
      b.position.copy(p);b.last=t
    }
    stroke.needsUpdate=mesh.instanceMatrix.needsUpdate=true
  }
}
export function roosts(e,land){
  const dark=flock(e,land,routes,false),bright=flock(e,land,cranes,true)
  return (time,game)=>{dark(time,game);bright(time,game)}
}
