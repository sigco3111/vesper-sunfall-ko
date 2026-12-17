import assert from 'node:assert/strict'
import {test} from 'node:test'
import {PerspectiveCamera} from 'three'
import {v,quat} from '../src/math.js'
import {Rig} from '../src/forge.js'
import {RATE} from '../src/motion.js'
import {Frames} from '../src/frames.js'

function run(hz){
  const rig=new Rig(),arm=rig.bone(rig.root,[0,2,0]),finger=rig.bone(arm,[1.75,0,0])
  rig.texture={image:{data:new Float32Array(16*3)}}
  const s={p:v(),q:quat(),vel:v(36,0,0)}
  const foe={p:v(),yaw:0}
  const e={camera:new PerspectiveCamera(),u:{uFocus:{value:v()},uRush:{value:0},uPlayer:{value:v()}}}
  const frames=new Frames(e,rig,{s,enemies:[foe]})
  let t=0
  const tick=()=>{
    frames.begin()
    t+=RATE
    s.p.x=t*36;rig.root.position.copy(s.p)
    arm.rotation.z=10*t
    rig.flush()
    e.camera.position.set(s.p.x+3,0,8)
    e.camera.rotation.y=t*.5
    foe.p.x=-20*t;foe.yaw=-2*t
    frames.end()
  }
  tick();tick()
  let last=-1
  for(let i=0;i<hz*2;i++){
    let time=2*RATE+i/hz
    while(time>=t+RATE)tick()
    const draw=frames.present(t,(time-t)/RATE,RATE)
    const dt=draw.time
    assert(Math.abs(time-RATE-dt)<1e-8)
    assert(Math.abs(e.camera.position.x-3-draw.s.p.x)<1e-8)
    assert(Math.abs(draw.s.p.x-dt*36)<1e-8)
    assert(Math.abs(draw.game.enemies[0].p.x+dt*20)<1e-8)
    if(i)assert(Math.abs(draw.s.p.x-last-36/hz)<1e-8)
    last=draw.s.p.x
    const tip=v().setFromMatrixPosition(draw.world[finger.idInRig])
    const elbow=v().setFromMatrixPosition(draw.world[arm.idInRig])
    assert(Math.abs(elbow.distanceTo(tip)-1.75)<1e-7)
    assert(Math.abs(tip.x-elbow.x-1.75*Math.cos(10*dt))<1e-7)
    assert.equal(s.p.x,36*t)
    assert.equal(arm.rotation.z,10*t)
  }
  const view=frames.present(t,1,RATE)
  assert.equal(view.world,null)
  assert.equal(view.s,s)
  assert(Math.abs(rig.texture.image.data[12]-s.p.x)<1e-5)
}
test('rig, camera and actors move in equal steps at mismatched refresh rates',()=>{
  for(const hz of [30,59.94,60,75,90,100,120,144,165,240])run(hz)
})
