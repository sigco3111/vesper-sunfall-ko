import * as T from 'three'
import {simulate} from './simulate.mjs'
import {ride} from './riding.mjs'
import {geology} from '../src/rocks.js'
import {channel} from '../src/land.js'
import {Vesper} from '../src/beast.js'

const {motion,game}=simulate(),land=motion.land
const e={scene:new T.Scene(),material:()=>new T.MeshBasicMaterial(),cast:m=>m,shaders:new Map(),selections:[]}
land.field=geology(e,land,game.env)
const a=new Vesper(e)
const {position:source,aJoint}=a.rig.mesh.geometry.attributes
const wing=new Map()
for(const {root,s} of a.wings)root.traverse(b=>wing.set(b.idInRig,{b,s,verts:[]}))
for(let i=0;i<source.count;i++){
  wing.get(aJoint.getX(i))?.verts.push(new T.Vector3().fromBufferAttribute(source,i))
}
function check(tick){
const api=simulate(),{motion,state:s}=api
let worst=1e3,count=0,point
a.resetFeet()
for(let t=-217;t<1949;t++){
 api.step(.01,ride(t,api))
 if(t<1350)continue
 a.update(s,.01,motion.t+tick*.01,land)
 if(t<1539)continue
 let gap=[50,50]
 for(const {b,s,verts} of wing.values()){
   const m=b.matrixWorld.elements,k=s<0?0:1
   for(let i=0;i<verts.length;i+=+process.argv[3]||7){
     const p=verts[i]
     const x=m[0]*p.x+m[4]*p.y+m[8]*p.z+m[12],y=m[1]*p.x+m[5]*p.y+m[9]*p.z+m[13],z=m[2]*p.x+m[6]*p.y+m[10]*p.z+m[14]
     // The bow of the beached ferry juts into the last bend.
     const d=y-(x< -44&&z< -231&&z> -254?land.surface(x,z):land.ground(x,z))
     gap[k]=Math.min(gap[k],d)
     if(d<worst){worst=d;point={t,x,y,z,side:s,b:b.idInRig}}
   }
 }
 if(Math.min(...gap)<0)count++
 if(tick===0&&t%16===0&&t<1861)console.log(t,...[s.p.x,s.p.y,s.p.z,channel(s.p.z),...s.sweep,...gap].map(x=>+x.toFixed(2)))
}
console.log(JSON.stringify({tick,worst,count,point,events:api.events.slice(-5)}))
if(count>0)process.exitCode=1
}
for(const tick of (process.argv[2]||'0').split(',').map(Number))check(tick)
