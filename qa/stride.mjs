import * as T from 'three'
import {Vesper} from '../src/beast.js'
import {Motion,RATE} from '../src/motion.js'
import {v} from '../src/math.js'
// Follow a material point on each heel during the supporting phase, after
// speed and stride length have settled. Distances here are in metres.
export function stride(input,wall=false){
 const land={floor:()=>0,ground:()=>0,nearby:()=>[],normal:()=>v(0,1,0)}
 const e={scene:new T.Scene(),material:()=>new T.MeshBasicMaterial(),cast:()=>{}}
 const a=new Vesper(e),m=new Motion(land)
 const s=m.s,samples=[]
 if(wall){
   s.intro=0
   s.p.set(0,62,0)
   s.yaw=0
   m.select(1)
   m.attach({x:0,z:-5,rx:84,rz:5,c:1,s:0,slope:0,pivot:-20,y:141,base:-20},v(0,0,1))
   land.roof=()=>141
 }
 const heel=a.legs.map(()=>null)
 let count=0
 for(let i=0;i<1194;i++){
   m.update(RATE,{steer:0,...input})
   a.update(s,RATE,m.t,land)
   if(i<368)continue
   a.legs.forEach((l,k)=>{
     if(!l.planted){heel[k]=null;return}
     const p=v().setFromMatrixPosition(l.paw.matrixWorld)
     if(heel[k]){
       samples.push(Math.hypot(p.x-heel[k].x,wall?p.y-heel[k].y:p.z-heel[k].z))
     }else{
       heel[k]=p
       count++
     }
   })
 }
 samples.sort((a,b)=>a-b)
 return {wall:!!s.wall,speed:s.signedSpeed,count,mean:samples.reduce((a,b)=>a+b,0)/samples.length,p95:samples[Math.floor(samples.length*.95)],worst:samples.at(-1)}
}
