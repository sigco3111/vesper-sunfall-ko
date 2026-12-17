import * as T from 'three'
import {Vesper} from '../src/beast.js'
import {Motion,RATE,MODES} from '../src/motion.js'
import {Journey} from '../src/journey.js'
import {v} from '../src/math.js'

export function wingProbe(){
  const e={scene:new T.Scene(),material:()=>new T.MeshBasicMaterial(),cast:()=>{}}
  const a=new Vesper(e)
  const land={floor:()=>0,ground:()=>0,nearby:()=>[],normal:()=>v(0,1,0)}
  const motion=new Motion(land),s=motion.s
  const {position:source,aJoint}=a.rig.mesh.geometry.attributes
  const groups=new Map()
  const boneData=new Map()
  for(const w of a.wings){
    const add=(b,name)=>{
      const set=[]
      boneData.set(b,{name,set})
      groups.set(b.idInRig,{name,set})
    }
    add(w.root,'root');add(w.hook,'hook')
    w.arms.forEach((b,i)=>add(b,'arm'+i))
    for(const {base,slide,tip,index,j} of w.pins){
      for(const [name,b] of Object.entries({base,slide,tip}))add(b,name+index+'-'+j)
    }
  }
  for(let i=0;i<source.count;i++){
    const g=groups.get(aJoint.getX(i))
    if(!g)continue
    g.set.push(v().fromBufferAttribute(source,i))
  }
  const result={}
  let id
  const sample=frame=>{
    const entry=result[id]??={height:1e9}
    for(const [b,data] of boneData){
      const m=b.matrixWorld.elements
      for(const p of data.set){
        const h=m[1]*p.x+m[5]*p.y+m[9]*p.z+m[13]
        if(h<entry.height){
          entry.height=h
          entry.bone=data.name
          entry.frame=frame
        }
      }
    }
  }
  const run={drive:1,steer:0,boost:true}
  const wait={drive:0,steer:0}
  const step=(count,input=wait,measure=true)=>{
    for(let i=1;i<=count;i++){
      motion.update(RATE,input)
      a.update(s,RATE,motion.t,land)
      if(measure)sample(i)
    }
  }
  for(const x of [0,1,2,3])for(const y of [0,1,2,3]){
    motion.reset();a.resetFeet()
    if(x!==0)motion.select(x)
    step(271,wait,false)
    id=MODES[x]+'-'+MODES[y]
    if(x===y){
      step(100,wait)
      id+=' run'
      step(326,run)
    }else{
      motion.select(y)
      step(286)
    }
  }
  for(const command of ['run','dive','bank','roll','climb','combat','bank-landing','roll-landing','rapid']){
    motion.reset();a.resetFeet()
    motion.select(2)
    const fly={drive:1,steer:0,dive:true}
    step(277,wait,false)
    id='Fly + '+command
    step(117,fly)
    if(command==='climb'||command==='combat'){motion.select(command==='climb'?1:3);step(276,run);continue}
    if(command==='bank-landing'){
      step(97,{...fly,steer:-1})
      motion.select(3);step(264,{...run,steer:-1})
      continue
    }
    if(command==='rapid'){
      for(let i=0;i<6;i++){motion.select((i+1)%4);step(26,run)}
      continue
    }
    if(command==='roll-landing'){
      motion.key('rightRoll');step(24,{...fly,dive:false})
      motion.select(1);step(264,run)
      continue
    }
    if(command==='roll')motion.key('leftRoll')
    step(167,{...fly,dive:command!=='roll',steer:command==='bank'?1:0})
    if(command==='run'){motion.select(0);step(254,run)}
  }
  for(const action of ['strike','pulse']){
    id='Combat + '+action
    motion.reset();a.resetFeet()
    motion.select(3);step(249,wait,false)
    const duel=new Journey(motion,{sites:[{},{},{}],gate:{rotation:new T.Quaternion()}},()=>{},false)
    for(let i=0;i<142;i++){
      if(!i)duel.action(action)
      motion.update(RATE,run)
      duel.update(RATE,{...run,attack:action==='strike'})
      a.update(s,RATE,motion.t,land)
      sample(i)
    }
  }
  return result
}
if(import.meta.main)console.log(wingProbe())
