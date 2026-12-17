import {PerspectiveCamera,Vector2} from 'three'
import {Chase} from '../src/camera.js'
import {simulate} from './simulate.mjs'
import {v,quat,angle} from '../src/math.js'
import {VENTS} from '../src/land.js'

export function runs(brief=false){
  const cases=[]
  function camera(name,spawn,route){
    const api=simulate(),{state:s,motion,step,dispatch}=api
    if(spawn)spawn(api)
    const e={camera:new PerspectiveCamera(55,16/9,.075,2400),
      u:{uLens:{value:new Vector2()},uFocus:{value:v()},uRush:{value:0}}}
    const c=new Chase(e,motion.land,s)
    const prev=v(),q=quat(),speed=v()
    let tick=-128,lastYaw=0,worst={},max=0
    const peaks=[],history=[]
    function peak(id,val){
      if(val>(worst[id]?.value||0))worst[id]={index:tick,value:val}
    }
    const drive=(frames,keys={},action)=>{
      if(action)dispatch(action)
      for(let i=0;i<frames;i++,tick++){
        step(.01,keys)
        c.update(s,.01,keys,motion.t)
        const cam=e.camera
        const speed1=cam.position.clone().sub(prev)
        if(tick>1){
          const turn=q.angleTo(cam.quaternion)*180/Math.PI
          peak("rotation",turn)
          const distance=prev.distanceTo(cam.position)
          peak("translation",distance)
          peak("jerk",speed1.distanceTo(speed))
          peak("yaw",100*Math.abs(angle(c.yaw-lastYaw)))
          peak("proximity",1./c.limit)
          if(turn>3.8||distance>.652||speed1.distanceTo(speed)>.36)peaks.push(tick)
          const report=[tick,...s.p.toArray(),s.yaw,c.yaw,c.sideAngle,c.liftAngle,c.limit,turn,distance,...cam.position.toArray()]
          history.push(report.map(n=>+n.toFixed(2)))
        }
        speed.copy(speed1)
        prev.copy(cam.position);q.copy(cam.quaternion)
        lastYaw=c.yaw
      }
    }
    drive(128)
    route({drive,c,step,dispatch,s})
    if(!brief)console.log(name,peaks.length,Object.entries(worst).map(([key,m])=>key+" "+m.value.toFixed(3)+"@"+m.index).join(" "))
    if(process.env.TRACE===name)for(let h of history){
      if(h[0]>(+process.env.MIN||0)&&h[0]<(+process.env.MAX||9999)&&(h[0]%8===0||peaks.includes(h[0])))console.log(h.join(" "))
    }
    cases.push({name,peaks,worst,history})
  }
  const boost={drive:1,boost:true},advance={drive:1}
  camera('catch',null,({drive})=>{drive(708,{drive:1,steer:.119});drive(412,advance,'form1')})
  camera('opening',null,({drive})=>{drive(418,boost);drive(218,boost,'jump');drive(933,boost,'form1');drive(261,{attack:true},'form3')})
  for(const next of ['form0','form2','form3','jump','side']){
    camera(next,({state:s,motion:m})=>{
      s.p.set(6.4,m.land.floor(6.4,-92),-92);s.intro=0;s.q.identity()
    },({drive,s})=>{
      drive(289,advance,'form1')
      drive(27)
      if(next==='side')drive(237,{drive:1,steer:1},'form2')
      else drive(254,{drive:1},next)
    })
  }
  camera("rock",({motion,state:s})=>{
    s.p.set(2,motion.land.floor(2,-51),-51)
    s.intro=0;s.q.identity()
  },({drive})=>{
    drive(68,advance)
    drive(317,boost,'form1')
    drive(204,{drive:.6,steer:1,boost:true})
    drive(316,{drive:1},'form2')
  })
  camera('spire',({motion})=>motion.reset(VENTS[0]),({drive})=>{
    drive(288,{attack:true},'form3');drive(196,{drive:1,steer:1,attack:true});drive(335,{up:true},'form2')
  })
  for(const exit of ['drag','rise','wait']){
    const point=v(6.4,39.195,-108.)
    camera('prism-'+exit,({motion,state:s,game})=>{
      motion.reset(VENTS[0])
      game.enemies[0].reset(true)
      s.p.set(point.x-2.19,37.,point.z+3.181)
      s.yaw=-.439
    },({drive,c,s})=>{
      c.awaken(s,point,true);drive(96)
      c.awaken(s,point);drive(106)
      if(exit==='wait')drive(768)
      if(exit==='rise')drive(336,{up:true},'form2')
      if(exit==='drag'){drive(57,{lookX:.382,lookY:.178});drive(182,advance)}
    })
  }
  camera('roll',null,({drive})=>{
    drive(237,{up:true},'form2')
    drive(138,boost,'leftRoll');drive(159,{...boost,steer:1},'rightRoll')
    drive(163,{drive:1,dive:true,steer:1})
  })
  return cases
}
if(process.argv[1]?.endsWith('chase.mjs'))runs()
