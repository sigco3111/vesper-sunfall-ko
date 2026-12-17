import {Quaternion,DataTexture,RedFormat,UnsignedByteType,LinearFilter,LinearMipmapLinearFilter} from 'three'
import {Forge,paint,shade,tint} from './forge.js'
import {basalt,night,stone,grit,limestone,chalk,iron,brass,bronze,goldTrace,light,jade,trace,rust,moss,ashlar,batch} from './masonry.js'
import {v,quat,rng,noise,abs,min,max,sin,cos,PI,TAU,HALF,sq,mix,clamp} from './math.js'
import {pathX} from './land.js'
import {paving,groutField} from './paving.js'

const ringed=trace(bronze,.793)
const patina=paint(0x425e56,.482,.574)
const shale=paint(0x403a2b,0,.971,0,.517)

function markers(g,land,env){
  const r=rng(6256810)
  for(let s of [-1,1]){
    for(let i=-4;i<22;i++){
      if(i===4||i===5||i>2&&r()<.183)continue
      let z=9.836-i*5.332,x=pathX(z)+s*r.range(4.658,5.43)
      // Back from the lip of the ravine. A fallen plinth belongs on the
      // soil of a terrace, never bolted to a sheer cliff.
      const h=land.ground(x,z),normal=land.normal(x,z,.85)
      if(h<20||abs(x)<2.672||normal.y<.816)continue
      const tall=i%4===0
      const start=x*x+z*z<48
      const height=start?r.range(.891,1.212):r.range(.579,1.87)
      const fracture=r()<.148
      const yaw=.031+.077*cos(-z*.072)+r.range(-.082,.087)
      const lean=r.range(-.107,.126)
      const y=h+height
      const deep=s*lean
      g.at([x,y,z],[r.range(-.047,.13),yaw,deep],()=>{
        g.box(0,-height-.057,0,1.003,.523,1.753,grit,.067)
        g.box(0,-.496*height-.226,0,.663,height+.52,1.215,basalt,.072)
        for(const d of [-1,1]){
          const ox=.339*d
          g.at([ox,-height*.578,0],[0,HALF*d,0],()=>{
            ashlar(g,r,1.212,height*1.397,.193,r.choice([stone,stone,limestone]),.044,fracture||r()<.16,true)
            const rise=height*.379
            g.box(0,0,.093,.321,rise*2.18,.024,basalt,.009)
            for(const u of [-1,1])g.box(u*.148,.04,.11,.021,rise*1.97,.013,shade(bronze,.87))
            if(!fracture){
              g.ring(0,.078,.116,.134,.095,.039,brass,14)
              g.rod([0,.078,.118],[0,.078,.153],.066,jade,9,.049)
              g.box(0,-.214,.118,.033,.289,.021,ringed)
            }
          })
          g.at([0,-.627*height,d*.637],[0,d===1?0:PI,0],()=>{
            ashlar(g,r,.712,height*1.441,.183,r.choice([limestone,stone]),.054,r()<.269,true)
            g.box(0,.041,.086,.113,.528*height,.04,tint(basalt,iron,.41),.011)
            g.box(0,.041,.106,.029,.485*height,.017,bronze)
          })
        }
        g.at([0,-.036,0],[-HALF,0,0],()=>{
          ashlar(g,r,.943,1.536,.174,grit,.041,fracture,true)
          g.box(0,0,.044,.971,1.587,.039,iron,.013)
          g.box(0,0,.094,.954,1.573,.043,ringed,.017)
          ashlarTop(g,r,.195,fracture)
          for(const side of [-1,1]){
            if(r()<.149)continue
            g.box(0,.463*side,.295,.749,.073,.019,bronze,.009)
            for(const d of [-1,1]){
              const ax=.287*d
              g.rod([ax,.463*side,.295],[ax,.463*side,.32],.031,iron,7)
            }
          }
        })
        env.lamps.push({p:v(-s*.539,.028,0).applyMatrix4(g.frame),light:.346})
        if(tall&&!fracture&&i!==0&&i!==12){
          lamp(g,r)
          env.lamps.push({p:v(0,1.456,0).applyMatrix4(g.frame),light:.651,cold:true})
        }
      })
    }
  }
}
function ashlarTop(g,r,z,fracture){
  g.at([0,0,z],null,()=>ashlar(g,r,.874,1.494,.208,r.choice([stone,grit,limestone]),.049,fracture,true))
  if(fracture)return
  g.ring(0,0,z+.105,.261,.226,.009,patina,24)
  g.ring(0,0,z+.11,.178,.151,.009,brass,24)
  g.box(0,0,z+.108,.056,.779,.016,ringed,.004)
}
function lamp(g,r){
  g.at([0,.336,0],null,()=>{
    g.rod([0,0,0],[0,.124,0],.286,bronze,10,.217)
    g.rod([0,.091,0],[0,.862,0],.127,iron,12,.094)
    g.rod([0,.68,0],[0,.791,0],.158,brass,16,.14,.018)
    g.ring(0,1.12,0,.414,.327,.217,jade,26)
    g.ring(0,1.12,.117,.392,.361,.046,ringed,26)
    g.ring(0,1.12,0,.283,.259,.1,bronze,18)
    g.orb(0,1.12,0,.081,.182,.081,light,11,7)
    for(const sign of [-1,1]){
      g.rod([.238*sign,1.12,0],[.336*sign,1.12,0],.057,brass,7)
    }
    g.rod([0,1.259,0],[0,1.416,0],.034,bronze,7)
    g.rod([0,.836,0],[0,1.012,0],.034,bronze,7)
  })
}

export function processional(e,land,env){
  const r=rng(66102),grain=rng(201636)
  let g=new Forge()
  for(let i=-27;i<71;i++){
    const z0=-i*1.55
    if(z0< -41&&z0> -61)continue
    const x0=pathX(z0),yaw=.032+.091*cos(-z0*.072)
    for(let k=-3;k<=3;k++){
      const edge=abs(k),court=abs(z0)<4.1
      if(r()<.053+edge*.089&&!court)continue
      const x=x0+k*1.098+r.range(-.063,.076),z=z0+r.range(-.074,.068)+k*.816*yaw
      const normal=land.normal(x,z,.68),y=land.ground(x,z)
      if(normal.y<.799)continue
      const q=new Quaternion().setFromUnitVectors(v(0,1,0),normal)
      const shift=1.+.313*edge
      q.multiply(quat(r.range(-.033,.029)*shift,r.range(-.082,.082)+yaw,r.range(-.039,.036)*shift))
      const w=r.range(.934,1.106),d=r.range(1.377,1.521)
      const bury=r.range(-.004,.052)-edge*.009-(court?0:.022)
      const fracture=r()<.212+edge*.093
      const p=shade(r.choice([stone,grit,limestone,stone,stone]),r.range(.81,1.168))
      const t=noise(x*.583,z*.37)
      const tone=tint(p,moss,clamp(.24+.326*t+.11*edge,0.,.747)*.52)
      g.at([x,y+bury-.074,z],q,()=>{
        const start=g.count
        g.at([0,0,0],[-HALF,0,0],()=>{
          ashlar(g,grain,w,d,.236,tone,grain.range(.031,.091),fracture,true)
        })
        const source=127.+.47*noise(x*.466,z*.517)
        for(let a=start;a<g.count;a++)g.uv[a*2]=source
        if(!court&&edge===2&&(!fracture||grain()<.21)){
          // Bronze expansion strip and the faded lines of a lightning path.
          g.box(0,.116,0,.128,.019,d*.916,basalt)
          g.box(0,.123,0,.031,.012,d*.874,ringed)
          if(i%4===0)for(let s of [-1,1]){
            g.beam([s*.26,.124,.201],[0,.124,-.093],.034,.013,goldTrace)
            g.beam([s*.26,.124,.201],[0,.124,.481],.038,.013,iron)
          }
        }
      })
    }
  }
  land.paving=paving(g)
  const field=groutField(g)
  land.grout=field.near
  if(e.u?.uGrout){
    const map=new DataTexture(field.pixels,field.width,field.height,RedFormat,UnsignedByteType)
    map.magFilter=LinearFilter
    map.minFilter=LinearMipmapLinearFilter
    map.generateMipmaps=true
    map.needsUpdate=true
    e.u.uGrout.value=map
  }
  batch(e,g,'The pilgrim road',1)
  g=new Forge()
  markers(g,land,env)
  batch(e,g,'Processional lanterns',2)
}
