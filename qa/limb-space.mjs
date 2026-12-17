import * as T from 'three'
import {v} from '../src/math.js'
import {Motion,RATE} from '../src/motion.js'
import {Vesper} from '../src/beast.js'

const land={floor:()=>0,ground:()=>0,nearby:()=>[],normal:()=>v(0,1,0)}
const e={scene:new T.Scene(),material:()=>new T.MeshBasicMaterial(),cast:()=>{}}
let rig=null
// Sample centres along each link. The radii enclose the moving parts,
// excluding purely cosmetic trims and the ends of the talons.
function centers(l){
 const points=[]
 const add=(name,p,r)=>points.push({name,p,r})
 const p=l.paw.position,h=l.ankleArm.position,k=l.foreArm.position
 const head=l.hip.position
 for(const [a,b,r,name] of [[head,k,.153,'upper'],[k,h,.131,'fore'],[h,p,.102,'ankle']]){
   for(let i=0;i<6;i++)add(name,a.clone().lerp(b,i/6),r)
 }
 add('paw',p,.167)
 add('toe',v(0,-.016,-.191).applyQuaternion(l.paw.quaternion).add(p),.156)
 add('claw',v(0,-.056,-.312).applyQuaternion(l.paw.quaternion).add(p),.103)
 return points
}
export function space({drive=1,steer=0,boost=false,form=0,wall=false,pivot=false},verbose=false){
 if(!rig)rig=new Vesper(e)
 const motion=new Motion(land),s=motion.s
 rig.resetFeet()
 motion.reset()
 if(form)motion.select(form)
 if(wall){
   s.p.set(0,26,0)
   motion.attach({x:0,z:-5,rx:84,rz:5,c:1,s:0,slope:0,pivot:-20,y:141,base:-20},v(0,0,1))
   land.roof=()=>141
 }
 let peak=0,worst=10,first=10,frame=0,sample=''
 const links=rig.legs.flatMap(l=>[l.upperArm,l.foreArm,l.ankleArm])
 const qs=links.map(b=>b.quaternion.clone())
 for(let i=0;i<750;i++){
    motion.update(RATE,{steer,drive,boost})
    rig.update(s,RATE,motion.t,land)
    for(const [j,b] of links.entries()){
      if(i>0)peak=Math.max(peak,b.quaternion.angleTo(qs[j])/RATE)
      qs[j].copy(b.quaternion)
    }
    const legs=rig.legs.map(centers)
    for(let j=0;j<4;j++)for(let k=j+1;k<4;k++){
      for(const a of legs[j])for(const b of legs[k]){
        const d=a.p.distanceTo(b.p)-a.r-b.r
        if(i<319)first=Math.min(first,d)
        else if(d<worst){
          worst=d
          frame=i
          sample=[j,a.name,k,b.name,rig.phase.toFixed(2)].join(' ')
          if(verbose)console.log(sample,worst.toFixed(3),...a.p.toArray().map(x=>x.toFixed(3)),...b.p.toArray().map(x=>x.toFixed(3)))
        }
      }
    }
 }
 return {worst,first,peak,frame,sample}
}
if(import.meta.main){
 const list=[{drive:-1},{drive:.3},{},{boost:true},{drive:0,steer:1},{steer:-1},{steer:1,boost:true},{wall:true,form:1},{wall:true,form:1,boost:true},{wall:true,form:1,steer:1},{form:3},{form:3,boost:true},{form:2},{steer:-1,drive:0,wall:true,form:1},{steer:1,drive:1,boost:true,wall:true,form:1}]
 console.log('start settled peakRate where')
 for(const [i,test] of list.entries()){
   const {first,worst,peak,frame,sample}=space(test,process.argv.includes(String(i)))
   console.log(i,first.toFixed(3),worst.toFixed(3),peak.toFixed(1),sample,JSON.stringify(test))
 }
}
