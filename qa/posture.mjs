import * as T from 'three'
import {v} from '../src/math.js'
import {Vesper} from '../src/beast.js'
import {Motion,RATE} from '../src/motion.js'
const land={floor:()=>0,ground:()=>0,nearby:()=>[],normal:()=>v(0,1,0)}
const e={scene:new T.Scene(),material:()=>new T.MeshBasicMaterial(),cast:()=>{}}
const rig=new Vesper(e)
const fmt=a=>a.map(b=>typeof b==='number'?b.toFixed(3):b).join(' ')
export function inspect({drive=1,steer=0,boost=false,form=0,wall=false,idle=false},verbose=false){
 const m=new Motion(land),s=m.s
 rig.resetFeet()
 if(form)m.select(form)
 if(wall){
   s.intro=0;s.p.set(0,26,0);s.yaw=0
   m.attach({x:0,z:-5,rx:84,rz:5,c:1,s:0,slope:0,pivot:-20,y:141,base:-20},v(0,0,1))
   land.roof=()=>141
 }
 const legs=rig.legs.map(()=>({d:0,gap:0,high:0,air:0,lower:1,upper:0,slip:0}))
 let n=0,freq=0,travel=0
 for(let i=0;i<1016;i++){
    m.update(RATE,{steer,drive,boost})
    const was=rig.phase
    rig.update(s,RATE,m.t,land)
    if(i<385)continue
    freq+=Math.min(Math.abs(rig.phase-was),1-Math.abs(rig.phase-was))
    travel+=s.speed*RATE
    n++
    for(let j=0;j<4;j++){
      const l=rig.legs[j],a=legs[j],q=l.localFoot
      const h=l.hip.position
      const real=v().setFromMatrixPosition(l.paw.matrixWorld)
      if(l.planted){
        const len=q.distanceTo(h)
        const rise=real.y
        a.gap=Math.max(a.gap,l.paw.position.distanceTo(q))
        a.high=Math.max(a.high,rise-.175)
        if(!a.last)a.last=real
        const d=Math.hypot(real.x-a.last.x,wall?real.y-a.last.y:real.z-a.last.z)
        a.d=Math.max(d,a.d)
        const slip=real.distanceTo(l.contact)
        a.slip=Math.max(a.slip,slip)
        if(len>a.upper)a.upper=len
        if(len<a.lower)a.lower=len
        if(verbose&&d>.003&&i<541)console.log(fmt([j,i,rig.phase,d,slip,len,q.x,q.y,q.z,'H',h.x,h.y,h.z]))
      }else{
        a.last=null
        a.air=Math.max(a.air,l.paw.position.distanceTo(q))
      }
    }
 }
 const maximum=key=>Math.max(...legs.map(l=>l[key]))
 const report=[freq/(n*RATE),travel/freq,maximum('d'),maximum('slip'),maximum('gap'),Math.max(legs[0].upper,legs[1].upper),Math.max(legs[2].upper,legs[3].upper),maximum('air')]
 return fmt(report)
}
if(import.meta.main){
 const list=[{drive:-1},{drive:.3},{},{boost:true},{drive:0,steer:1},{steer:-1},{steer:1,boost:true},{wall:true,form:1},{wall:true,form:1,boost:true},{wall:true,form:1,steer:1},{form:3},{form:3,boost:true}]
 console.log('Hz stride heel slip IKerror front rear airIK')
 for(const [i,test] of list.entries())console.log(i+' '+inspect(test,process.argv.includes(String(i))),JSON.stringify(test))
}
