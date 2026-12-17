import assert from 'node:assert/strict'
import {test} from 'node:test'
import * as T from 'three'
import {v} from '../src/math.js'
import {Motion,RATE} from '../src/motion.js'
import {Vesper} from '../src/beast.js'
const e={scene:new T.Scene(),material:()=>new T.MeshBasicMaterial(),cast:()=>{}}
const a=new Vesper(e),{position:pos,aJoint:joint}=a.rig.mesh.geometry.attributes
const motion=new Motion({floor:()=>0,ground:()=>0,nearby:()=>[],normal:()=>v(0,1,0)})
const s=motion.s
const groups=new Map()
const points=part=>{
 if(!groups.has(part)){
   const list=[]
   for(let j=0;j<joint.count;j++)if(joint.getX(j)===part.idInRig)list.push(v().fromBufferAttribute(pos,j))
   groups.set(part,list)
 }
 return groups.get(part)
}
const m=new T.Matrix4(),p=v()
const shoulders=a.legs.filter(l=>l.f>0)
const trials=['idle','run','gallop','turn','reverseTurn','arc','bank','climb','flight','combat']
test('cheek slides clear both shoulder covers through a complete stride in all four forms',()=>{
 const errors=[]
 for(const kind of trials){
  motion.reset();a.resetFeet()
  const mode=kind==='climb'?1:kind==='flight'?2:kind==='combat'?3:0
  motion.select(mode)
  let peak=-Infinity,peakAt=0,part=''
  const steer=kind==='turn'||kind==='bank'?1:kind==='arc'?.45:kind==='reverseTurn'?-1:0
  const input={drive:kind==='idle'||mode===3?0:1,steer,boost:kind==='gallop'||kind==='bank'}
  for(let t=0;t<465;t++){
    motion.update(RATE,input)
    a.update(s,RATE,motion.t,motion.land)
    if(t%2===1)continue
    a.rig.root.updateMatrixWorld(true)
    for(const l of shoulders){
      const c=l.cowling
      for(const {s:sign,i,pivot,plate} of a.head.mane){
        if(sign!==l.s)continue
        for(const [j,b] of [pivot,plate].entries()){
          m.copy(b.matrixWorld).invert().multiply(c.matrixWorld)
          for(const vtx of points(c)){
            p.copy(vtx).applyMatrix4(m)
            // Signed penetration of the cowl into a tapered bounding slab.
            const x=p.x*sign,y=p.y,z=p.z
            const d=Math.min(z-.007,.629-z,.114-Math.abs(y-.009),
                j?x+.085:x+.042,j?-.014-x:.061-x)
            if(d>peak){peak=d;peakAt=t;part=''+i+(j?'B':'A')+(l.s>0?'R':'L')}
          }
        }
      }
    }
  }
  if(!part||peak>=-.008)errors.push(kind+' vane '+part+' clearance '+(-peak).toFixed(3)+' m at frame '+peakAt)
 }
 assert.deepEqual(errors,[])
})
