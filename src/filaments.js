import {v,max,min,clamp,smooth,mix} from './math.js'

// A single camera-facing strip through all the samples of the source.
// Share each cross-section with the previous segment. Independent quads
// leave cracks along the outside of a bend and brighten the inside.
const radii=[-1,-.379,-.142,0,.142,.379,1]
const opacity=[0,.071,.275,1,.275,.071,0]
const cool=[.076,2.176,3.684]
const hot=[3.292,.982,.128]
class Emitter{
  constructor(joint,point,life,diameter){
    this.joint=joint
    this.offset=point
    this.life=life
    this.width=diameter*.5
    this.last=0
    this.count=0
    this.track=Array.from({length:42},()=>({p:v(),q:0,k:0,hot:0}))
    this.tip=v()
    this.screens=[radii.map(()=>v()),radii.map(()=>v())]
    this.axis=v();this.tangent=v();this.view=v();this.prev=v()
    this.hue=[0,0,0]
  }
  tick(t,k,thermal){
    const p=this.tip.copy(this.offset).applyMatrix4(this.joint.matrixWorld)
    const head=this.track[this.last]
    if(p.distanceToSquared(head.p)>12||t-head.q>.036||t<=head.q)this.count=0
    this.last=(this.last+1)%this.track.length
    const sample=this.track[this.last]
    sample.p.copy(p)
    sample.q=t
    sample.k=k
    sample.hot=thermal
    this.count=min(this.track.length,this.count+1)
  }
  draw(lines,eye,time,pose){
    if(this.count<2)return
    const {last,track,life,width,tip,tangent,axis,view,prev,hue,screens}=this
    const N=track.length
    const home=this.joint
    const latest=track[last]
    if(pose)tip.copy(this.offset).applyMatrix4(pose[home.idInRig])
    else tip.copy(latest.p)
    let before=0
    prev.set(0,0,0)
    for(let i=0;i<this.count;i++){
      const q=(last+N-i)%N,entry=track[q]
      const p=i===0?tip:entry.p
      const age=max(0,time-entry.q)/life
      const k=entry.k*(1.-smooth(.027,1,age))
      if(k<.0001&&before<.0001){
        if(age>=1.)break
        for(const edge of screens[i%2])edge.copy(p)
        continue
      }
      const back=track[(q+N-1)%N].p
      const front=i===0?p:i===1?tip:track[(q+1)%N].p
      tangent.subVectors(front,i===this.count-1?p:back).normalize()
      view.subVectors(eye,p).normalize()
      axis.crossVectors(tangent,view)
      const ratio=axis.length()
      if(ratio<.001)axis.copy(prev)
      else{
        if(axis.dot(prev)<0)axis.negate()
        axis.divideScalar(ratio)
      }
      prev.copy(axis)
      const thickness=width*Math.sqrt(k)*(.893+.186*age)
      const cur=screens[i%2],old=screens[1-i%2]
      for(let j=0;j<radii.length;j++)cur[j].copy(p).addScaledVector(axis,radii[j]*thickness)
      const a=k*(.238+.621*smooth(.041,.698,ratio))
      if(i>0){
        for(let j=0;j<3;j++)hue[j]=mix(cool[j],hot[j],entry.hot)
        for(let j=1;j<radii.length;j++){
          const x=opacity[j-1],y=opacity[j]
          lines.strip(old[j-1],old[j],cur[j],cur[j-1],hue,x*before,y*before,y*a,x*a)
        }
      }
      before=a
      if(age>=1.)break
    }
  }
}

export class Filaments{
  constructor(beast){
    this.tips=beast.wings.map(w=>new Emitter(w.hook,v(.918,.012,.252),.354,.207))
    this.tail=new Emitter(beast.tail.fans[1].b,v(0,.057,.386),.318,.181)
    this.taps=[-1,1].map(s=>new Emitter(beast.trunk,v(s*.271,.25,1.557),.074,.253))
  }
  tick(t,s){
    const speed=s.vel.length()
    const rush=smooth(2.374,12.173,speed)
    const power=clamp(s.boost)
    const tail=max(power*rush*.531,s.evade*1.831)
    this.tail.tick(t,tail,s.fight)
    const flight=max(s.fly*(.197+.684*power)*rush,s.hit*.869)
    for(const p of this.tips)p.tick(t,flight,s.fight)
    for(const p of this.taps)p.tick(t,s.fly*power*rush*.613,s.fight)
  }
  draw(lines,eye,time,pose){
    this.tail.draw(lines,eye,time,pose)
    for(const p of this.tips)p.draw(lines,eye,time,pose)
    for(const p of this.taps)p.draw(lines,eye,time,pose)
  }
}
