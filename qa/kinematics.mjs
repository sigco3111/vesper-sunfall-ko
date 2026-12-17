import * as T from 'three'
import {Vesper} from '../src/beast.js'
import {Motion,RATE} from '../src/motion.js'
import {v} from '../src/math.js'
export function probe(verbose=false){
 const e={scene:new T.Scene(),material:()=>new T.MeshBasicMaterial(),cast:()=>{}}
 const a=new Vesper(e)
 const land={floor:()=>0,ground:()=>0,nearby:()=>[],normal:()=>v(0,1,0)}
 const motion=new Motion(land)
 const s=motion.s
 const names=[],nodes=a.rig.bones
 const classify=(o,name)=>{
   if(o?.isObject3D){names[o.idInRig]=name;return}
   if(!o||typeof o!=='object'||o.isVector3)return
   for(const [k,b] of Object.entries(o))classify(b,name+'.'+k)
 }
 for(const name of ['head','legs','wings','rider','tail','panels'])classify(a[name],name)
 const previous=nodes.map(b=>b.matrix.clone())
 const axis=nodes.map(b=>b.quaternion.clone())
 const max={},metrics={}
 let relative=0
 const peak=(kind,i,f,amount)=>{
   const id=(names[i]||'body').split('.')[0]+' '+kind
   if(!max[id]||max[id].v<amount)max[id]={node:names[i],f,v:amount}
 }
 const gather=(name,value)=>{
  const b=metrics[name]??={min:1000,max:-1000}
  b.min=Math.min(value,b.min);b.max=Math.max(value,b.max)
 }
 const idle={drive:0,steer:0}
 const step=(n,input=idle,measure=true)=>{
  for(let t=1;t<=n;t++){
    motion.update(RATE,input)
    a.update(s,RATE,motion.t,land)
    for(let j=1;j<nodes.length;j++){
      const b=nodes[j]
      if(measure){
        const local=Math.hypot(...[12,13,14].map(i=>b.matrix.elements[i]-previous[j].elements[i]))
        const rot=axis[j].angleTo(b.quaternion)*180/Math.PI
        if(verbose&&names[j]?.startsWith('legs.')&&(local>.354||rot>30)&&!names[j].includes('piston')){
          const l=a.legs[Number(names[j][5])]
          const fmt=p=>p.toArray().map(x=>x.toFixed(2)).join(' ')
          console.log('peak',motion.t.toFixed(2),s.form,s.speed.toFixed(2),a.phase.toFixed(3),names[j],local.toFixed(3),rot.toFixed(2),fmt(l.hip.position),fmt(l.paw.position),fmt(l.ankleArm.position))
        }
        peak('shift',j,t,local);peak('deg',j,t,rot)
      }
      previous[j].copy(b.matrix);axis[j].copy(b.quaternion)
    }
    if(!measure)continue
    for(const l of a.legs){
     gather('upper',l.upperArm.scale.y);gather('lower',l.foreArm.scale.y)
     gather('paw',l.ankleArm.scale.y)
     for(const {tube,ram} of l.pistons)gather('extension',tube.position.distanceTo(ram.position))
    }
    for(const {plate} of a.head.mane){
      for(const h of [-.018,.064]){
        const point=v(0,h,-.193).applyQuaternion(plate.quaternion).add(plate.position)
        gather('slide',point.z)
        gather('rail',Math.abs(point.y-h))
      }
    }
    for(const arm of a.rider.arms){
     gather('arm',arm.upper.scale.z);gather('forearm',arm.lower.scale.z)
     const wrist=v(0,0,.33).applyQuaternion(arm.lower.quaternion).add(arm.lower.position)
     gather('gripError',wrist.distanceTo(v(arm.s*.31,.715,-.596)))
    }
    for(const {nodes,index} of a.rider.tails){
      let L=0
      for(let i=1;i<nodes.length;i++)L+=nodes[i].position.distanceTo(nodes[i-1].position)
      gather('ribbonError',Math.abs(L-(index?1.776:2.113)))
    }
    if(s.speed>1)gather('foot',a.legs[0].localFoot.z)
    relative++
  }
 }
 let largest=0,twist=0
 for(const [from,to] of [[0,2],[0,1],[0,3],[1,0],[1,2],[1,3],[2,0],[2,1],[2,3],[3,0],[3,1],[3,2]]){
   motion.reset()
   a.resetFeet()
   if(from!==0)motion.select(from)
   step(275,idle,false)
   motion.select(to)
   step(264)
   if(verbose)console.log(from+'->'+to,Object.entries(max).filter(([k,m])=>k.endsWith('deg')?m.v>13:m.v>.105).map(([k,m])=>m.node+':'+k.split(' ')[1]+' '+m.v.toFixed(3)+' @'+m.f))
   for(const [k,m] of Object.entries(max)){
     if(k.endsWith('deg'))twist=Math.max(twist,m.v)
     else largest=Math.max(largest,m.v)
     delete max[k]
   }
 }
 motion.reset()
 step(97,idle,false)
 const run={drive:1,steer:0,boost:true}
 step(402,run)
 motion.key('jump')
 step(208,run)
 motion.select(2)
 step(284,{...run,up:true})
 motion.key('rightRoll')
 step(108,{...run,dive:true,steer:1})
 motion.select(3)
 step(275,{...run,steer:-1})
 const out={largest,twist,metrics,relative,max}
 if(verbose)console.log(out)
 return out
}
if(process.argv[1]?.endsWith('kinematics.mjs'))probe(true)
