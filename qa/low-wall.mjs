import {Scene,MeshBasicMaterial} from 'three'
import {Vesper} from '../src/beast.js'
import {Motion,RATE} from '../src/motion.js'
import {v} from '../src/math.js'

// Measure the actual transformed skin, not just the tail centreline.
// The terrace is six metres above a small river. The wall starts below it.
export function lowWall(verbose=false){
  const e={scene:new Scene(),material:()=>new MeshBasicMaterial(),cast:()=>{}}
  const a=new Vesper(e)
  const solid={x:0,z:-5,rx:20,rz:5,c:1,s:0,slope:0,pivot:-10,y:48,base:-10}
  const land={floor:()=>6,ground:()=>-2,nearby:()=>[],normal:()=>v(0,1,0),roof:()=>48}
  const m=new Motion(land),s=m.s
  const joints=new Map()
  const group=(b,id)=>b.traverse(part=>joints.set(part.idInRig,{id,b:part,coords:[]}))
  group(a.tail.nodes[0].b,'tail')
  for(const {nodes} of a.rider.tails)group(nodes[0],'scarf')
  for(const {paw,f} of a.legs)if(f<0)group(paw,'heel')
  for(const {root} of a.wings)group(root,'wing')
  const {position:source,aJoint}=a.rig.mesh.geometry.attributes
  for(let i=0;i<source.count;i++){
    const d=joints.get(aJoint.getX(i))
    if(!d)continue
    d.coords.push(source.getX(i),source.getY(i),source.getZ(i))
  }
  const ids=Array.from(joints.values())
  for(const o of ids)o.coords=new Float32Array(o.coords)
  const tip=()=>v().setFromMatrixPosition(a.tail.fans[1].b.matrixWorld)
  const measure=()=>{
    const levels={tail:11,scarf:11,heel:11,wing:11}
    for(const {id,b,coords} of ids){
      let x=levels[id]
      const mat=b.matrixWorld.elements
      const y=mat[13]-6
      if(y>x+3)continue
      for(let k=0;k<coords.length;k+=3){
        const h=mat[1]*coords[k]+mat[5]*coords[k+1]+mat[9]*coords[k+2]+y
        if(h<x)x=h
      }
      levels[id]=x
    }
    return levels
  }
  const result=[]
  for(const dir of ['still','climb','boost','down','jump','run']){
    m.reset();a.resetFeet()
    s.intro=0
    const down=dir==='down',height=down?15:6
    s.p.set(0,height,down?.036:3.42)
    s.yaw=0;s.q.identity()
    const step=(drive=0)=>{m.update(RATE,{steer:0,drive,boost:dir==='boost'});a.update(s,RATE,m.t,land)}
    for(let i=0;i<113;i++)step()
    m.select(1)
    for(let i=0;i<41;i++)step()
    s.p.y=height
    m.attach(solid,v(0,0,1))
    const low={tail:11,scarf:11,heel:11,wing:11,dir,speed:0}
    let last=tip()
    const n=down?553:dir==='still'?313:268
    for(let i=0;i<n;i++){
      if(i===81&&dir==='jump')m.key('jump')
      if(i===81&&dir==='run')m.select(0)
      step(down&&i>95?-1:['climb','boost'].includes(dir)?1:0)
      const p=tip(),speed=p.distanceTo(last)/RATE
      if(i&&low.speed<speed){low.peak=i;low.speed=speed}
      last=p
      if(i%3)continue
      const y=measure()
      for(let k in y)low[k]=Math.min(y[k],low[k])
      if(y.tail===low.tail)low.frame=i
      if(verbose===dir&&i%9===0&&(dir!=='down'||i>280))console.log(i,[s.p.y-6,...Object.values(y),speed,a.curl,s.vel.y].map(x=>x.toFixed(2)).join(' '))
    }
    for(let k in low)if(typeof low[k]==='number')low[k]=+low[k].toFixed(3)
    result.push(low)
  }
  return result
}
