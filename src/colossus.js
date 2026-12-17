import {v,quat,rng,mix,PI,TAU,HALF,sin,cos,abs,max} from './math.js'
import {Forge,paint,shade,metal,glow} from './forge.js'
import {haunch} from './haunch.js'
import {capstan} from './capstan.js'
import {scale,rib,yoke} from './vertebrae.js'
import {saddleback} from './saddleback.js'
import {wreck,trace,bronze,brass,gold,iron,zinc,basalt,jade,rust,night} from './masonry.js'

// A disused canal tender, kneeling where the spillway tore itself loose.
// In the tender's frame, the snout points down -Z and the shoulder bearings turn about X.
const porcelain=paint(0xe2d8b7,.29,.57)
const shell=paint(0xbab699,.31,.68)
const copper=metal(0xb1743c,.51,.62)
const enamel=metal(0x254e52,.413,.43)
const patina=metal(0x427369,.52,.46)
const socket=paint(0x111a1a,.46,.65)
const filament=glow(0xa1eee6,1.44)
const slumber=glow(0xffb657,2.71)
const gilt=trace(brass,.682),cold=trace(jade,.571)
const binder=metal(0x152524,.274,.646)
const quartz=paint(0x186675,.62,.13,.14)
const side=[-1,1]

function coupling(g,x,y,z,s,r,n=8,lit=false){
  g.at([x,y,z],[0,HALF*s,0],()=>{
    g.turn([[-.72,.79],[-.33,1.01],[-.16,1.03],[-.09,1],[.04,.91]],iron,32)
    g.ring(0,0,.007,.991,.812,.16,shell,32)
    g.ring(0,0,.073,.853,.784,.128,copper,32)
    g.ring(0,0,.124,.754,.503,.073,socket,32)
    g.ring(0,0,.168,.695,.661,.06,patina,48)
    g.ring(0,0,.156,.51,.376,.191,bronze,40)
    g.turn([[.055,.436],[.217,.391],[.288,.238]],night,24)
    g.ring(0,0,.244,.344,.241,.1,brass,24)
    g.ring(0,0,.302,.22,.129,.043,lit?slumber:enamel,40)
    g.ring(0,0,.263,.321,.294,.071,iron,32)
    g.ring(0,0,.316,.235,.212,.034,zinc,32)
    g.ring(0,0,.319,.147,.126,.045,lit?bronze:copper,32)
    g.rod([0,0,.183],[0,0,.314],.141,iron,16,.107)
    g.rod([0,0,.292],[0,0,.327],.087,binder,9,.069)
    g.ring(0,0,.329,.061,.057,.012,lit?filament:cold,16)
    const crown=r>6.32||lit
    if(crown){
      // The armature is carried on twin shell bearings. The outer
      // green sectors are removable shoes over the drive ring.
      g.ring(0,0,-.184,1.038,1.011,.059,binder,40)
      g.ring(0,0,-.224,1.03,1.014,.028,copper,40)
      g.ring(0,0,-.43,.995,.923,.043,enamel,40)
      g.ring(0,0,.086,.969,.946,.023,bronze,56)
      g.ring(0,0,.081,.931,.924,.021,binder,56)
      g.ring(0,0,.161,.646,.598,.039,zinc,48)
      g.ring(0,0,.241,.497,.468,.032,socket,40)
      g.ring(0,0,.254,.382,.363,.019,enamel,48)
      g.ring(0,0,.237,.578,.572,.014,lit?filament:cold,48)
    }
    for(let j=0;j<n;j++){
      const a=TAU*j/n,b=TAU*(j+1)/n
      if(j%7!==2){
        g.ring(0,0,.193,.799,.658,.127,j%2?jade:enamel,5,[a+.031,b-.031])
        g.ring(0,0,.191,.584,.553,.052,lit&&j%4!==3?filament:brass,5,[a+.03,b-.11])
        if(crown){
          g.ring(0,0,.256,.779,.742,.019,binder,5,[a+.084,b-.089])
          g.ring(0,0,.265,.767,.757,.014,j%3===2?gilt:zinc,5,[a+.092,b-.172])
          g.ring(0,0,.254,.692,.679,.021,bronze,5,[a+.047,b-.076])
          g.at([0,0,0],[0,0,a+.058],()=>{
            g.rod([.728,0,.246],[.728,0,.274],.021,copper,7)
          })
        }
      }
      g.at([0,0,0],[0,0,a],()=>{
        g.box(0,.865,.084,.127,.279,.112,j%3?bronze:zinc,.017)
        g.box(0,.872,.148,.061,.122,.042,socket)
        g.box(.013,.432,.241,.088,.177,.067,j%2?brass:rust)
        g.rod([.141,.894,.082],[.141,.894,.117],.0365,iron,6)
        g.rod([.012,.458,.261],[.012,.458,.292],.024,socket,6)
        g.box(.007,.194,.329,.016,.052,.015,lit?brass:gilt)
        if(crown){
          g.box(.002,.871,.175,.016,.092,.014,j%4?brass:cold)
          g.box(.022,.944,.146,.021,.027,.021,iron)
          g.box(.136,.879,.116,.041,.014,.009,brass)
          g.rod([-.037,.273,.284],[-.037,.273,.316],.021,socket,7)
          g.box(-.037,.273,.315,.024,.009,.012,zinc)
          g.at([0,0,0],[0,0,PI/n],()=>{
            g.rod([.005,.417,.244],[.005,.417,.267],.027,iron,6,.023)
            for(let k=-1;k<=1;k++){
              const r=Math.sin(.713*PI/n)*k
              g.box(r*.629,.613,.19,.038,.084,.044,j%3&&k===0?rust:enamel)
              g.box(r*.758,.885,.089,.012,k?.039:.084,.014,j%2||k!==0?bronze:socket)
            }
          })
        }
      })
    }
  },[r,r,r])
}

function prong(g,points,radius,broken=false){
  const n=points.length-1
  for(let i=0;i<n;i++){
    const a=v(...points[i]),b=v(...points[i+1]),t=i/n
    const end=i===n-1&&!broken
    const r=radius*(1-t*.88),u=end?.06:radius*(1-(i+1)/n*.88)
    g.land.addRail(a.clone().applyMatrix4(g.frame),b.clone().applyMatrix4(g.frame),.469*(r+u)+.083)
    const point=f=>a.clone().lerp(b,f)
    g.rod(a,b,r,i===0?jade:bronze,8,u)
    g.rod(point(-.054),point(.125),r*1.1,iron,10,r*1.17)
    g.rod(point(.106),point(.166),r*1.22,brass,10,r*1.17)
    g.rod(point(.18),point(1.01),r*1.036,i%2?porcelain:shell,7,u*.93)
    g.rod(point(.192),point(.27),r*1.053,copper,7,r*.965)
    const pc=f=>point(f).add(v(0,0,-mix(r,u,f)*.909))
    g.rod(pc(.29),pc(.96),r*.199,end?gold:patina,5,u*.14)
  }
}

function antlers(g,s){
  // Segmented antlers are the remains of a pair of conductive collector rails.
  g.at([s*4.632,4.253,1.86],[.184,s*.139,-s*.173],()=>{
    g.rod([0,-1.2,0],[s*.56,2.6,1.89],2.213,iron,12,1.869,.211)
    g.rod([s*.42,2.,1.184],[s*.656,2.691,1.808],2.15,brass,12,2.076)
    const main=[[0,0,0],[s*1.28,5.92,2.47],[s*3.74,9.7,6.83],[s*5.97,14.63,13.739],[s*6.34,20.243,18.6],[s*5.78,24.62,23.437]]
    prong(g,main,1.716)
    prong(g,[main[1],[s*4.3,10.8,1.59],[s*5.15,15.91,-.26],[s*5.36,20.23,-1.68]],1.163)
    prong(g,[[s*5,14.72,.117],[s*6.17,17.13,2.827],[s*5.87,20.334,4.02]],.624)
    prong(g,[main[2],[s*6.53,14.8,7.58],[s*7.45,20.,7.12],[s*7.4,24.63,9.03]],1.144)
    prong(g,[main[3],[s*8.14,19.9,14.2],[s*9.021,25.9,15.419]],.806)
    prong(g,[main[4],[s*6.94,25.027,19.7],[s*6.479,28.66,19.6]],.714,s>0)
    prong(g,[main[1],[s*4.96,6.43,5.53],[s*8.5,7.72,10.35],[s*9.43,9.83,14.77]],.961)
    for(let j=0;j<3;j++){
      let a=v(...main[j+1]),b=a.clone().add(v(-s*2.9,-2.66,-1.56)),c=a.clone().add(v(-s*1.78,-3.98,-4.72))
      g.cable([a,b,c],.189,iron)
    }
  },[.987,.738,.811])
}

// Dormant rangefinder. Six channels are still lit under the glazed slit.
function sight(g,s){
  const blade=[[-8.234,-.574],[-5.692,.554],[-2.161,.974],[-4.691,-.368],[-7.491,-.989]]
  g.fin(blade,s*5.871,.409,binder,.05)
  g.fin([[-8.124,-.592],[-5.699,.391],[-2.619,.845],[-4.862,-.243],[-7.409,-.852]],s*6.044,.087,quartz)
  g.fin([[-8.013,-.549],[-6.096,.172],[-6.352,-.136],[-7.338,-.688]],s*6.086,.072,filament)
  g.fin([[-5.37,.349],[-2.829,.747],[-4.811,-.117],[-5.214,-.234]],s*6.087,.058,filament)
  g.fin([[-7.563,-.91],[-4.962,-.398],[-3.286,.441],[-4.981,-.561],[-6.731,-1.079]],s*6.061,.218,bronze,.066)
  for(let j=0;j<5;j++){
    let z=-5.1+j*.303
    g.rod([s*6.157,-.247+j*.144,z],[s*6.17,.388+j*.049,z+.32],.068,j?iron:zinc,7,.042)
  }
  g.at([s*6.201,-.059,-5.87],[0,HALF*s,0],()=>{
    g.turn([[-.664,.623],[-.194,.738],[-.018,.695],[.012,.543]],night,28)
    g.ring(0,0,.048,.714,.643,.125,bronze,40)
    g.ring(0,0,.061,.626,.557,.174,patina,36)
    g.ring(0,0,.123,.543,.497,.105,socket,32)
    g.ring(0,0,.198,.486,.42,.077,brass,40)
    g.orb(0,0,.11,.461,.461,.151,quartz,24,10)
    g.ring(0,0,.243,.384,.308,.071,filament,32)
    g.ring(0,0,.247,.298,.276,.051,brass,32)
    g.ring(0,0,.261,.199,.161,.065,filament,32)
    g.orb(0,0,.211,.14,.14,.084,metal(0x223536,.097,.547),18,7)
    for(let i=0;i<12;i++){
      g.at([0,0,0],[0,0,TAU*i/12],()=>{
        g.rod([.586,0,.139],[.586,0,.203],.041,i%3?iron:brass,6)
        g.box(.36,0,.271,.048,.036,.029,zinc)
        if(i%3===0){
          g.box(.508,.114,.148,.169,.134,.144,enamel,.021)
          g.box(.49,.113,.211,.084,.04,.047,gold)
        }
      })
    }
  })
}

function mask(g){
  // Layered skull and exposed jaw rails.
  g.loft([[-15.9,0,-4.21,2.26,1.55],[-10.43,0,-2.58,3.04,2.451],[-6.4,0,-1.3,4.849,3.82],
    [.18,0,0,6.38,5.96,.55],[5.22,0,.54,5.33,4.913,.43],[7.18,0,.53,3.15,3.347]],enamel)
  g.loft([[-16.6,0,-3.713,2.261,.947],[-13.94,0,-2.427,2.63,1.389],[-5.13,0,1.42,3.85,1.797],
    [-1.7,0,4.21,4.33,1.641],[2.18,0,5.382,3.89,1.325],[6.87,0,4.94,2.461,.232]],porcelain)
  g.loft([[-16.773,0,-4.05,2.135,.76],[-15.29,0,-3.659,2.67,1.1],[-13.64,0,-2.792,2.842,.77]],iron)
  g.loft([[-15.43,0,-6.299,1.7,.323],[-13.51,0,-6.01,2.1,.873],[-8.,0,-5.87,2.63,.899],[-1.73,0,-4.3,4.61,1.61],[2.73,0,-3.57,4.112,.52]],basalt)
  g.loft([[-13.761,0,-.997,.062,.283],[-5.41,0,3.309,.89,.411],[-.189,0,6.261,1.13,.812],[4.661,0,6.224,.427,.344]],brass)
  g.loft([[-10.871,0,.618,.031,.128],[-3.641,0,4.613,.45,.333],[.712,0,6.819,.51,.483],[3.413,0,6.344,.232,.132]],jade)
  for(let s of side){
    g.fin([[-14.42,-5.01],[-13.44,-3.379],[-9.36,-1.14],[-8.25,-1.312],[-7.73,-3.163],[-9.18,-4.25]],s*2.828,.492,shell,.169)
    g.fin([[-15.11,-6.443],[-12.88,-5.867],[-7.89,-5.422],[-4.12,-4.51],[-6.524,-5.98],[-13.947,-6.78]],s*2.139,.527,copper,.088)
    g.rod([s*2.026,-5.8,-13.35],[s*4.261,-4.436,-3.35],.393,rust,8,.715)
    g.rod([s*2.793,-3.301,-13.722],[s*3.246,-.136,-8.26],.178,bronze,6,.281)
    g.fin([[-9.332,-.437],[-6.236,2.439],[-1.17,4.19],[1.673,2.15],[-2.47,-1.5],[-6.817,-2.073]],s*4.965,1.546,socket,.298)
    g.fin([[-9.743,.613],[-6.18,3.165],[-.914,5.433],[3.639,4.812],[.114,2.139],[-7.69,.113]],s*5.39,2.18,porcelain,.424)
    g.fin([[-8.723,.14],[-5.44,1.66],[-.117,3.12],[-1.523,2.121],[-7.41,-.348]],s*6.411,.498,brass,.063)
    sight(g,s)
    g.fin([[-7.89,-1.523],[-4.461,-1.673],[-1.89,-.581],[.93,-3.431],[-3.86,-5.41],[-6.271,-4.56]],s*5.312,1.837,shell,.383)
    g.fin([[-5.77,-3.267],[-3.22,-2.814],[.95,-4.865],[3.479,-9.619],[-2.25,-6.448]],s*5.971,.843,patina,.188)
    for(let i=0;i<3;i++)g.fin([[-6.18+i*1.11,-1.87],[-5.81+i*1.11,-1.67],[-4.722+i*1.14,-3.4],[-5.1+i*1.113,-3.498]],s*6.311,.161,iron)
    const ear=g.index.length
    g.fin([[.586,1.41],[2.867,5.561],[12.18,10.323],[10.61,5.718],[5.446,1.492]],s*5.879,1.427,iron,.255)
    g.fin([[1.334,3.016],[3.,5.621],[12.65,10.62],[8.42,6.124],[4.31,3.167]],s*6.699,.317,gold,.089)
    g.fin([[1.975,2.238],[9.938,8.014],[8.213,5.087],[5.928,2.535]],s*6.658,.286,enamel)
    g.fin([[1.2,-2.991],[6.527,.731],[11.09,1.932],[9.811,-.736],[5.33,-4.121]],s*5.761,1.726,bronze,.28)
    g.ignore.push([ear,g.index.length])
    coupling(g,s*6.941,-.047,2.573,s,3.91,10,true)
    const rack=g.index.length
    antlers(g,s)
    g.ignore.push([rack,g.index.length])
  }
}

function forelimb(g,s){
  const offset=s>0?-5.34:1.63
  const pivot=[s*9.76,-12.7,16.33]
  const knuckle=[s*12.19,-25.32,23.04+offset]
  const wrist=[s*10.94,-29.88,-.291+offset]
  g.beam(pivot,knuckle,6.332,6.871,iron,.72)
  g.beam(knuckle,wrist,6.732,5.6,basalt,.736)
  for(let x of [9,12]){
    g.rod([s*x,-24.06,20+offset],[s*x,-27.51,1.37+offset],1.12,zinc,12)
    g.rod([s*x,-24.45,21+offset],[s*x,-25.82,8+offset],1.612,bronze,12,1.513,.272)
    g.rod([s*x,-24.28,18+offset],[s*x,-24.81,15+offset],1.89,iron,12)
    g.rod([s*x,-12.09,12.47],[s*x,-25.139,17+offset],.934,jade,9,1.507)
  }
  g.fin([[10.9,-10.8],[18.99,-11.29],[25.732+offset,-21.116],[21.18+offset,-24.223],[15.48,-20.13]],s*13.08,2.338,shell,.451)
  g.fin([[.631+offset,-25.091],[10.349+offset,-22.137],[16.3+offset,-24.224],[12.588+offset,-28.375],[.813+offset,-30.21]],s*13.243,1.855,porcelain,.373)
  coupling(g,s*14.323,knuckle[1],knuckle[2],s,5.02,9)
  coupling(g,s*13.188,wrist[1],wrist[2],s,3.73)
  g.loft([[-9.138+offset,s*11.34,-30.53,5.114,1.465],[-5.11+offset,s*10.77,-29.9,5.178,2.854],[1.372+offset,s*10.956,-29.266,3.796,2.523]],iron)
  for(let j=0;j<4;j++){
    const a=(j-1.5),xx=s*11.086+a*2.25
    g.at([xx,-29.645,-7.213+offset],[.04,-a*.161,-.09],()=>{
      const u=abs(a)
      g.loft([[-6.841+u,0,-1.77,.81,1.293],[-4.941+u,0,-.33,1.046,1.282],[-.63,0,.53,1.17,1.241],[1.4,0,-.46,.844,1.03]],shell)
      g.loft([[-11.431+u*2,0,-4.68,.125,.19],[-6.23+u,0,-2.334,.748,1.16],[-4.04+u,0,-1.441,.71,.652]],bronze)
      g.rod([-.912,.152,-2.947],[.912,.152,-2.947],1.099,basalt,9,.977)
    })
  }
}

function frame(g){
  g.loft([[-2.,0,-2.29,3.49,3.66],[6.55,0,-3.54,6.41,6.727],[12.,0,-7.51,8.54,8.86],
    [18.,0,-14.58,10.41,12.3],[29.81,0,-18.476,9.97,10.16],[45.18,0,-22.09,7.17,9.767],[50.13,0,-24.28,5.17,5.848]],night)
  for(let j=0;j<7;j++){
    const z=2+j*2.218,h=-.231-j*1.018-(j===0?.479:0),w=5.87+j*.71
    g.loft([[z-1.78,0,h,w*.747,4.6],[z,0,h,w,6.877],[z+3.822,0,h+1.17,w*.769,5.076]],j%2?patina:iron)
    g.loft([[z-.379,0,h+5.168,w*.668,.743],[z+1.328,0,h+6.308,w*.818,1.13],[z+5.976,0,h+9.98,w*.476,.597]],j%3?porcelain:shell)
    g.loft([[z-.313,0,h+5.663,1.193,1.181],[z+5.93,0,h+10.649,.327,.517]],copper)
    scale(g,z,h,w,j)
  }
  for(let j=0;j<8;j++){
    const z=20+j*3.74,y=-8.348-j*.67
    g.loft([[z-1.291,0,y-2.189,6.446,2.741],[z,0,y,9.434,2.068],[z+3.271,0,y+.561,7.796,.917]],j%3?shell:enamel)
    rib(g,j,z,y)
  }
  for(let s of side){
    const start=g.index.length
    forelimb(g,s)
    g.ignore.push([start,g.index.length])
    for(let j=0;j<7;j++){
      const z=21.9+j*3.871
      g.fin([[z-2,-8-j*.807],[z,-7.767-j*.8],[z+3.78,-11-j*.91],[z+5.25,-22.611-j*.932],[z+3.114,-25.78-j*.967],[z+.348,-20.662]],s*9.46,2.962,j%3?jade:bronze,.778)
    }
    for(let j=0;j<6;j++){
      const y=-5.862-j*1.116,x=s*(4.238+j*.445)
      g.cable([[x,y,1.98],[x+s*2.9,y-4.57,4.461],[x+s*3.71,y-6.24,11.351],[x+s*4.267,y-6.416,16.69]],.496,j%2?copper:iron,7)
    }
    coupling(g,s*14.15,-11.758,16.028,s,9.987,14)
    coupling(g,s*12.634,-23.464,43.46,s,8.423,11)
    g.at([s*14.284,-11.76,16.03],[0,s*HALF,0],()=>{
      for(let j=0;j<9;j++){
        let a=.024+j*.326,b=.013+(j+1)*.326
        if(j===2&&s<0)continue
        g.ring(0,0,-2.368,11.047,9.696,9.511,j%3?shell:jade,5,[a,b])
        g.ring(0,0,2.39,10.583,9.711,.44,bronze,5,[a,b])
        g.ring(0,0,2.37,10.91,10.68,.445,brass,5,[a,b])
      }
    })
  }
}

export function colossus(e,land,env){
  const g=new Forge(false,325000,264000)
  const rng01=rng(7318)
  const origin=v(51.314,58.725,-100.57),rotation=quat(0,1.84,0)
  g.land=land;g.ignore=[]
  const walkable=[]
  const pt=(x,y,z)=>v(x,y,z).applyMatrix4(g.frame)
  const firstVine=env.vines.length,first=land.solids.length
  const hang=(x,y,z,len,w)=>{
    const dir=v(x<0?-1:1,0,0).transformDirection(g.frame)
    env.vine(...pt(x,y,z).toArray(),len,w,Math.atan2(dir.x,dir.z))
  }
  const grove=(x,y,z,w,d)=>env.garden(...pt(x,y,z).toArray(),w,d)
  function block(x,lo,z,hi,r,top=false){
    let p=pt(x,hi,z),q=pt(x,lo,z)
    const s=land.addCylinder((p.x+q.x)*.5,(p.z+q.z)*.5,r,p.y,q.y,'The Tender')
    if(top)walkable.push(s)
  }
  g.at(origin,rotation,()=>{
    frame(g)
    yoke(g)
    for(const s of side)haunch(g,s,coupling,block,hang)
    capstan(g,env)
    g.at([0,0,0],[-.351,-.154,-.077],()=>{
      mask(g)
      for(const s of side){
        hang(s*6.12,4.21,-2.096,5.14,1.33)
        hang(s*7.091,-2.362,2.54,13.3,4.08)
        hang(s*7.262,5.129,6.921,11.96,4.27)
        hang(s*8.545,13.922,6.442,12.313,1.83)
        hang(s*3.73,-2.283,-10.993,7.388,1.61)
        hang(s*2.259,-3.245,-14.522,4.66,1.9)
        grove(s*3.817,5.875,1.48,1.29,1.385)
      }
      block(0,-4.182,0,6.76,6.366,true)
      block(0,-4.637,-5.259,2.95,4.485,true)
      block(0,-5.926,-10.283,-.24,3.361,true)
      block(0,-6.103,-13.87,-2.076,2.619,true)
    })
    for(const s of side){
      hang(s*15.738,-1.663,15.4,13.442,5.86)
      hang(s*16.221,-4.812,22.78,8.641,5.837)
      hang(s*15.516,-13.418,8.28,10.3,4.8)
      hang(s*13.609,-16.912,38.323,8.81,6.48)
      grove(s*12.17,-1.091,16.049,2.211,2.41)
      grove(s*11.863,-24.78,6.983,4.417,2.94)
      block(s*11.131,-22.081,16.22,-1.178,6.954,true)
      block(s*10.388,-35.362,42.671,-16.618,7.833,true)
      block(s*10.849,-34.618,5.132,-24.873,4.628)
      block(s*10.649,-33.41,-5.012,-27.444,4.81)
      block(s*11.178,-33.41,22.18,-19.16,5.287)
    }
    for(let i=0;i<14;i++){
      let x=rng01.range(-7.2,6.7),z=22.894+i*1.796,y=-4.584-(z-20)*.211
      hang(x,y-1.014,z,rng01.range(4.271,13.48),rng01.range(1.96,5.225))
      if(i%3===0){
        const s=x<0?-1:1
        grove(s*(6.657-.351*sin(i*2.49)),y-1.325,z,2.716,2.063)
      }
    }
    block(0,-28.42,14.768,-.621,9.317,true)
    block(0,-14.431,7.376,3.141,6.656,true)
    block(0,-32.423,24.866,-6.138,9.934,true)
    block(0,-32.681,35.774,-9.834,10.517,true)
    block(0,-34.817,44.634,-11.272,8.42,true)
    const neck=pt(0,4.021,19.121)
    const brace=land.addBox(neck.x,neck.z,4.746,2.427,neck.y,origin.y-5.362,'The Tender',1.84)
    brace.buttress=true
  })
  const crest=saddleback(g,v(27,0,-137),87,63)
  for(const s of walkable)s.contour=crest
  wreck(e,land,env,g,'The Tender · broken collector',first,firstVine)
  env.tender=origin
}
