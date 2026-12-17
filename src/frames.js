import * as T from 'three'
import {v,quat,mix,rotateTo} from './math.js'

// Gameplay has a fixed clock. Display refresh need not divide it. Keep the last
// two view transforms and the preceding local pose. Blend within that interval,
// composing the kinematic tree in order, so metal links never shear or shrink.
export class Frames {
  constructor(e,rig,game){
    this.e=e;this.rig=rig;this.game=game
    const state=game.s
    this.pose=Object.assign(Object.create(state),{p:v(),q:quat(),vel:v()})
    const actors=game.enemies.map(enemy=>Object.assign(Object.create(enemy),{p:v(),yaw:0}))
    this.view=Object.assign(Object.create(game),{enemies:actors,s:this.pose})
    this.actors=game.enemies.map(()=>({p:v(),yaw:0}))
    this.player={p:v(),q:quat(),vel:v()}
    this.eye=[0,1].map(()=>({p:v(),q:quat(),focus:v(),fov:0,rush:0}))
    this.last=rig.bones.map(()=>({p:v(),q:quat(),scale:v()}))
    this.world=rig.bones.map(()=>new T.Matrix4())
    this.tmp={p:v(),q:quat(),scale:v()}
    this.reset()
  }
  reset(){
    this.history=0
    this.blended=false
  }
  begin(){
    const {game,player,actors}=this,{s}=game
    player.p.copy(s.p);player.q.copy(s.q);player.vel.copy(s.vel)
    for(let i=0;i<actors.length;i++){
      const f=game.enemies[i]
      actors[i].p.copy(f.p);actors[i].yaw=f.yaw
    }
    for(let i=0;i<this.last.length;i++){
      const bone=this.rig.bones[i],slot=this.last[i]
      slot.p.copy(bone.position);slot.q.copy(bone.quaternion);slot.scale.copy(bone.scale)
    }
  }
  end(){
    const {eye,game,e}=this,c=e.camera
    const frame=eye[0]
    eye[0]=eye[1];eye[1]=frame
    frame.p.copy(c.position);frame.q.copy(c.quaternion);frame.fov=c.fov
    frame.focus.copy(e.u.uFocus.value);frame.rush=e.u.uRush.value
    // Respawns and explicit returns cut to the new location.
    if(this.player.p.distanceToSquared(game.s.p)>12||frame.p.distanceToSquared(eye[0].p)>65)this.history=0
    this.history++
    this.blended=false
  }
  present(t,alpha,dt){
    const {game,e,pose,rig,world,last,player,actors,view,tmp}=this
    const cam=e.camera,u=e.u,s=game.s
    if(alpha>=1||this.history<2){
      if(this.blended)rig.flush()
      this.blended=false
      u.uPlayer.value.copy(s.p)
      return {time:t,s,game,world:null}
    }
    const a=this.eye[0],b=this.eye[1]
    cam.position.lerpVectors(a.p,b.p,alpha)
    cam.quaternion.slerpQuaternions(a.q,b.q,alpha)
    cam.fov=mix(a.fov,b.fov,alpha)
    cam.updateProjectionMatrix();cam.updateMatrixWorld()
    u.uFocus.value.lerpVectors(a.focus,b.focus,alpha)
    u.uRush.value=mix(a.rush,b.rush,alpha)
    pose.p.lerpVectors(player.p,s.p,alpha)
    pose.q.slerpQuaternions(player.q,s.q,alpha)
    pose.vel.lerpVectors(player.vel,s.vel,alpha)
    u.uPlayer.value.copy(pose.p)
    for(let i=0;i<actors.length;i++){
      const a=actors[i],b=game.enemies[i],proxy=view.enemies[i]
      proxy.p.lerpVectors(a.p,b.p,alpha)
      proxy.yaw=rotateTo(a.yaw,b.yaw,alpha)
    }
    const data=rig.texture.image.data
    for(let i=0;i<rig.bones.length;i++){
      const a=last[i],b=rig.bones[i],m=world[i]
      tmp.p.lerpVectors(a.p,b.position,alpha)
      tmp.q.slerpQuaternions(a.q,b.quaternion,alpha)
      tmp.scale.lerpVectors(a.scale,b.scale,alpha)
      m.compose(tmp.p,tmp.q,tmp.scale)
      if(b.parent)m.premultiply(world[b.parent.idInRig])
      m.toArray(data,16*i)
    }
    rig.texture.needsUpdate=true
    this.blended=true
    return {time:t-(1.-alpha)*dt,s:pose,game:view,world}
  }
}
