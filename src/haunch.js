import {v,segment} from './math.js'
import {metal,paint} from './forge.js'
import {iron,brass,bronze,rust,zinc} from './masonry.js'

const glaze=paint(0xadab88,.27,.597),cream=paint(0xd6ceb1,.386,.471)
const enamel=metal(0x244d50,.52,.59),tarnish=metal(0x415342,.561,.67)
const copper=metal(0x8d4f29,.394,.689),washer=metal(0x222d2d,.36,.71)
const ends=[-1,1]

// A run of cast ribs on an armature. The narrower nickel piston enters
// a scored sleeve. Add two narrower, articulated balance tubes alongside.
function suspension(g,a,b,w){
  const length=a.distanceTo(b)
  g.using(segment(a,b),()=>{
    g.turn([[0,.54*w],[.12*length,.673*w],[.79*length,.527*w],[length,.546*w]],zinc,12)
    g.turn([[0,.631*w],[.061*length,w],[length*.518,w],[length*.543,.903*w]],enamel,12)
    g.turn([[length*.827,.576*w],[length*.866,.744*w],[length*.971,.847*w],[length,.614*w]],iron,12)
    for(let j=0;j<9;j++){
      const z=(.105+j*.046)*length
      g.ring(0,0,z,1.082*w,.968*w,length*.017,j===1||j===7?copper:washer,12)
    }
    for(let t of [.088,.419,.514,.89]){
      g.ring(0,0,length*t,(t>.6?.811:1.143)*w,w*.714,w*.166,brass,16)
    }
    for(let s of ends){
      g.rod([.96*s*w,.39*w,.09*length],[1.139*s*w,.36*w,.713*length],.169*w,rust,8)
      g.rod([1.13*s*w,.36*w,.713*length],[.479*s*w,.31*w,.963*length],.163*w,brass,8,.106*w)
    }
  })
}

function spar(g,a,b,r,cut=false){
  const d=a.distanceTo(b)
  g.using(segment(a,b),()=>{
    g.loft([[.052*d,0,0,r*.634,r*.731],[d*.211,0,0,r*.831,r*.971],
      [d*.58,0,0,r*.591,r*.714],[d*.958,0,0,r*.642,r*.677]],iron)
    for(const s of ends){
      g.rod([s*r*.598,0,d*.083],[s*r*.472,0,d*.938],r*.395,tarnish,12,.324*r)
      const mat=s===1?cream:glaze
      for(let i=0;i<3;i++){
        if(cut&&s===1&&i===2)continue
        const z=d*(.086+i*.249),w=r*(.803-i*.091)
        g.loft([[z,0,s*w*.821,.921*w,w*.192],[z+d*.074,0,s*w*.959,w,w*.346],
           [z+d*.234,0,s*w*.941,w*.94,w*.259],[z+d*.273,0,s*w*.927,w*.777,w*.174]],i===2?enamel:mat)
        const y=s*w*1.31
        for(let k of ends){
          g.beam([k*w*.656,y,z+d*.076],[k*w*.541,y*.913,z+d*.221],.044*r,.058*r,bronze)
          g.rod([k*w*.742,y*.841,z+d*.132],[k*w*.742,y*.962,z+d*.132],r*.073,washer,7)
        }
      }
      const x=r*s
      suspension(g,v(x*1.097,.312*r,d*.137),v(x*.798,.265*r,d*.861),r*.219)
      g.cable([[x,.264*r,d*.196],[1.248*x,-.292*r,d*.231],[1.135*x,-.561*r,d*.412],
          [x,-.414*r,d*.669],[.782*x,-.163*r,d*.85]],.112*r,copper,9)
    }
  })
}

function shoe(g,s){
  // Split hoof, splayed by the weight of the tilted hip.
  g.loft([[-3.63,0,-.372,2.746,1.47],[-.629,0,.051,3.043,2.33],
     [1.337,0,.52,2.581,1.669],[2.523,0,.661,1.412,1.237]],iron)
  for(let k of ends){
    g.at([1.419*k,0,-1.179],[-.146,-.092*k,-.121*s],()=>{
      g.loft([[-8.69,0,-1.468,.941,.719],[-7.571,0,-1.22,1.217,1.419],
        [-3.334,0,-.351,1.353,1.641],[.213,0,0,1.139,1.417]],washer)
      g.loft([[-8.944,0,-1.232,.439,.19],[-7.419,0,-.58,1.202,1.019],
        [-5.113,0,.286,1.342,1.551],[-3.13,0,.611,1.201,1.206]],glaze)
      g.loft([[-9.029,0,-1.531,.675,.371],[-7.51,0,-.676,1.397,.211],
          [-5.029,0,.213,1.416,.143]],bronze)
      for(const x of [-1,1]){
        g.beam([.883*x,.149,-7.517],[.992*x,1.769,-4.741],.071,.122,copper)
      }
      g.rod([-1.366,.716,-2.626],[1.366,.716,-2.626],1.121,enamel,16,1.121,.16)
      for(let j=0;j<4;j++)g.box(0,-1.872,-3.314-j*.924,2.69,.532,.621,tarnish,.147)
    })
  }
}

export function haunch(g,s,coupling,block,hang){
  // The shelf has broken away under the eastern leg. The other hock is
  // tucked beneath the hip and its knuckles are half buried in the turf.
  const fallen=s>0
  const hip=v(10.947*s,-23.472,43.162)
  const knee=fallen?v(15.386,-32.573,31.206):v(-13.808,-28.61,31.813)
  const hock=fallen?v(15.231,-40.181,48.13):v(-13.764,-29.392,48.513)
  const heel=fallen?v(13.842,-50.716,45.76):v(-17.832,-30.026,41.186)
  const protect=(a,b,r)=>g.land.addRail(a.clone().applyMatrix4(g.frame),b.clone().applyMatrix4(g.frame),r)
  spar(g,hip,knee,4.794)
  spar(g,knee,hock,3.049,fallen)
  spar(g,hock,heel,2.301)
  protect(knee,hock,2.687);protect(hock,heel,2.15)
  for(let [p,w] of [[knee,4.278],[hock,3.739],[heel,2.656]]){
    coupling(g,p.x+s*w*.746,p.y,p.z,s,w,8)
    g.rod([p.x-s*w*.841,p.y,p.z],[p.x+s*w*.671,p.y,p.z],w*.849,iron,18,w*.816,w*.081)
    block(p.x,p.y-w*.828,p.z,p.y+w*.879,w*.884)
    if(fallen)hang(p.x+w*.776,p.y+.792*w,p.z,w*1.386,w*.489)
  }
  g.fin([[32.173,knee.y+3.21],[36.83,-22.144],[41.477,-21.819],[42.65,-24.711],
    [37.66,knee.y+.542],[33.346,knee.y+1.416]],s*15.49,1.732,cream,.292)
  for(let j=0;j<3;j++){
    const x=s*(10.31+j*1.56)
    const a=v(x,-26.484,45.482),b=v(x+s*.281,hock.y+.222,hock.z-2.12)
    if(fallen)suspension(g,a,b,.818)
    else g.rod(a,b,.817,bronze,9)
  }
  if(fallen){
    suspension(g,v(16.71,-34.716,33.312),v(17.129,-48.167,44.493),.696)
    for(const s of ends)g.cable([[11+s,-23.61,46.327],[13+s,-33.616,49.72],[14+s,-39.921,48.62],
      [15+s,-44.,47.71],[14+s,-49.43,45.216]],.272,s<0?copper:iron,9)
  }
  const tilt=fallen?[-1.416,.009,-.094]:[-.049,-.36,-.084]
  g.at(heel,tilt,()=>{
    shoe(g,s)
    protect(v(0,0,0),v(0,-.19,-9.),2.166)
  })
}
