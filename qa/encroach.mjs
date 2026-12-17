import {Scene} from 'three'
import assert from 'node:assert/strict'
import {colossus} from '../src/colossus.js'
import {leviathan} from '../src/leviathan.js'
import {RECORDS} from '../src/journey.js'
import {v,quat} from '../src/math.js'
import {Land} from '../src/land.js'

const land=new Land()
const e={scene:new Scene(),material:()=>null,cast:m=>m}
const env={vine(){},garden(){},support(){},vines:[],plants:[]}
for(const [i,fn] of [colossus,leviathan].entries()){
  fn(e,land,env)
  const {x,y,z}=RECORDS[i]
  const {index,attributes:{position,aPaint}}=e.scene.children.at(-1).geometry
  const P=v(x,y,z),Q=quat(0,i?1.854:-1.84,0)
  const a=v(),b=v(),c=v(),q=v()
  const result=new Map()
  for(let j=0;j<index.array.length;j+=3){
    const J=index.array[j]
    a.fromBufferAttribute(position,J).sub(P).applyQuaternion(Q)
    b.fromBufferAttribute(position,index.array[j+1]).sub(P).applyQuaternion(Q)
    c.fromBufferAttribute(position,index.array[j+2]).sub(P).applyQuaternion(Q)
    if(Math.max(a.y,b.y,c.y)<0)continue
    const paint=Array.from(aPaint.array.slice(J*3,J*3+3),x=>x.toString(16).padStart(2,'0')).join('')
    for(let [p,r] of [[a,b],[b,c],[c,a]]){
      for(let k=0;k<=20;k++){
        q.copy(p).lerp(r,k/20)
        let R=Math.hypot(q.x,q.z)
        if(R>4.24||q.y<-.02||q.y>3.861)continue
        const name=paint+(q.x>0?'+':'-')+(q.z>0?'+':'-')
        const d=result.get(name)||{key:name,r:4.24,max:-.02}
        if(R<d.r){d.near=q.toArray().map(x=>+x.toFixed(2));d.r=+R.toFixed(2)}
        if(q.y>d.max){d.high=q.toArray().map(x=>+x.toFixed(2));d.max=+q.y.toFixed(2)}
        result.set(name,d)
      }
    }
  }
  console.log(RECORDS[i].name)
  console.table([...result.values()].sort((a,b)=>a.r-b.r).slice(0,20))
  assert.equal(result.size,0,'Reading table intersects an upper casting')
}
