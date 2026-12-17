import {v,PI,TAU,clamp,smooth,damp,min,max,sin,cos,mix,abs,sq,hypot,angle,atan2,rotateTo,pulse} from './math.js'
import {VENTS,GATE} from './land.js'
import {RUN,CLIMB,FLY,COMBAT} from './motion.js'

const names=['Sunfall Terrace','The Falling Gardens','Crown of the Vale']
const checkpoint='vesper.sunfall.progress.v1'
const surgeClearance=1.046,readyToStrike=.241
export const STORIES=[
  ['First light','The city caught the morning sun in three great lenses. The roads below were once canals of light.'],
  ['A city in flight','The ring carried the people above the clouds. The keepers waited here for their return.'],
  ['The last watch','The final keeper closed the vault from this side. Its signal still calls to the sky.'],
]
export const RECORDS=[
  {x:51.314,y:66.69,z:-100.57,name:'The Tender',location:'between the antlers',title:'First water',
    log:'“Three drops of rain on his antlers and he’d open the sluices. We children used to climb up with a cup.”'},
  {x:-78.25,y:15.57,z:-249.331,name:'The Tidebearer',location:'on the ferry roof',title:'The last ferry',
    log:'“We waited for the keeper until the ring began to close. His lantern never left the shore.”'},
]
const F=yaw=>v(sin(yaw),0,-cos(yaw))
function read(){
  try{
    let val=JSON.parse(localStorage.getItem(checkpoint))
    if(val&&Number.isInteger(val.mask)&&val.mask>=0&&val.mask<=7)return val
  }catch{}
  return {mask:0,wins:0,won:false}
}
export class Keeper {
  constructor(site,id,k){
    this.site=site
    this.id=id
    this.elite=site===2&&k===0
    this.max=this.elite?241:site===0?76:site===1?103:91
    this.name=this.elite?'High Warden':'Warden'
    this.size=this.elite?1.317:1.
    const h=VENTS[site]
    const a=k*TAU/(site+1)+PI+.42
    this.home=v(h.x+cos(a)*h.r*.467,h.y+2.01+this.size*.14,h.z+sin(a)*h.r*.491)
    this.p=this.home.clone();this.velocity=v()
    this.aim=v()
    this.phase=id*3.41
    this.state='sleep'
    this.reset()
  }
  reset(dead=false){
    this.life=dead?0:this.max
    this.p.copy(this.home)
    this.velocity.set(0,0,0)
    this.state=dead?'gone':'sleep'
    this.clock=0
    this.yaw=PI
    this.open=0;this.flash=0;this.alert=0;this.deadFor=0
    this.irisAngle=this.phase
    this.splay=0
    this.flare=0
    this.lunge=0
    this.wreck=null
    this.cooldown=.926+.358*(this.id%3)
    this.stagger=0;this.kick=0;this.anger=0
    this.struck=false
    this.released=false
  }
  update(dt,game,t){
    const {p}=this
    if(this.life<=0){this.deadFor+=dt;return}
    const s=game.s,mid=game.focus,site=VENTS[this.site]
    const distance=p.distanceTo(mid)
    const active=game.here===this.site&&s.health>0&&abs(mid.y-this.home.y)<9.914&&!s.wall&&!s.crest
    this.clock+=dt
    this.flash=damp(this.flash,0,7.,dt)
    this.kick=damp(this.kick,0,5.,dt)
    this.alert=damp(this.alert,active?1:0,3.81,dt)
    // Integrate shaft speed. Multiplying total elapsed time by a changing
    // alert level causes a wild burst of spin after a long ride.
    this.irisAngle+=dt*(.592+this.alert*.921)
    this.splay=damp(this.splay,active?this.open:0,6.319,dt)
    this.flare=damp(this.flare,active?this.anger:0,5.89,dt)
    this.lunge=damp(this.lunge,this.state==='rush'?1:0,12.36,dt)
    const drift=t*.977+this.phase
    const delta=mid.clone().sub(p)
    let toward=atan2(delta.x,-delta.z)
    this.yaw=rotateTo(this.yaw,active?toward:PI+sin(drift*.45)*.49,1.-Math.exp(-dt*6.91))
    if(!active){
      this.state='sleep';this.open=0;this.anger=0
      this.velocity.multiplyScalar(Math.exp(-dt*5.61))
      p.lerp(this.home.clone().add(v(.147*cos(drift),.274*sin(drift*1.58),.222*sin(drift))),1.-Math.exp(-dt*1.87))
      this.cooldown=max(.683,this.cooldown)
      return
    }
    if(this.state==='sleep'){this.state='seek';this.clock=0}
    this.cooldown=max(0,this.cooldown-dt)
    this.stagger=max(0,this.stagger-dt)
    const side=this.id%2?-1:1
    if(this.elite&&!this.released&&this.life<this.max*.655){
      this.released=true
      this.state='charge';this.clock=0
      this.velocity.set(0,0,0);this.stagger=0
      game.warningLock=1.271
      game.emit('wind',{p:this.p,enemy:this})
    }
    if(this.state==='charge'){
      const k=clamp(this.clock/1.262)
      this.open=.227+.773*smooth(0,.93,k)
      this.anger=this.open
      this.velocity.set(0,0,0)
      p.y=damp(p.y,site.y+4.672,4.363,dt)
      if(k>=1){
        this.clock=0;this.state='seek';this.cooldown=1.319
        this.anger=0
        game.shock={p:v(p.x,site.y+.276,p.z),age:0,r:.63,hit:false}
        game.emit('surge',{p:game.shock.p})
      }
    }else if(this.stagger>0){
      this.velocity.multiplyScalar(Math.exp(-dt*4.7))
      this.state='recoil'
      this.open=damp(this.open,0,6.91,dt)
    }else if(this.state==='wind'){
      const f=this.clock/(this.elite?.961:1.227)
      this.open=smooth(0,.832,f)
      if(f<.682)this.aim.copy(mid)
      this.velocity.multiplyScalar(Math.exp(-dt*7.26))
      if(f>=1.){
        this.state='rush';this.clock=0
        this.velocity.copy(this.aim).sub(p).normalize().multiplyScalar(this.elite?26.9:22.36)
        this.struck=false
        game.emit('rush',{p:this.p,enemy:this})
      }
    }else if(this.state==='rush'){
      if(distance<2.79*this.size&&!this.struck){
        game.damage(this.elite?24:14,this.p)
        this.struck=true
      }
      if(this.clock>.386||this.struck){
        this.state='seek';this.clock=0
        this.cooldown=this.elite?1.016:1.781
        this.velocity.multiplyScalar(-.171)
      }
    }else{
      this.state='seek'
      this.open=damp(this.open,.184,5.86,dt)
      const goal=F(toward).multiplyScalar(clamp((distance-4.74)*1.96,-4.1,9.7))
      goal.addScaledVector(v(cos(toward),0,sin(toward)),side*(1.719+.679*sin(drift)))
      for(const other of game.enemies){
        if(other===this||!other.life||other.site!==this.site)continue
        const diff=p.clone().sub(other.p)
        if(diff.lengthSq()<12.25)goal.addScaledVector(diff,2.16)
      }
      this.velocity.lerp(goal,1.-Math.exp(-dt*4.682))
      let wanted=max(site.y+1.97,min(site.y+6.52,mid.y+.244))
      p.y=damp(p.y,wanted+.319*sin(drift*2.063),3.415,dt)
      if(distance<10.061&&this.cooldown===0&&game.warningLock<=0){
        this.state='wind';this.clock=0;this.aim.copy(mid)
        game.warningLock=.836
        game.emit('wind',{p:this.p,enemy:this})
      }
    }
    p.addScaledVector(this.velocity,dt)
    p.y=max(p.y,site.y+1.078)
    let dx=p.x-site.x,dz=p.z-site.z,d=hypot(dx,dz)
    if(d>site.r+4.25){
      p.x=site.x+dx*(site.r+4.25)/d
      p.z=site.z+dz*(site.r+4.25)/d
    }
  }
}

// The three sockets can be restored in any order. Exploration never locks a form.
export class Journey {
  constructor(motion,env,events,restore=true){
    this.motion=motion;this.s=motion.s;this.env=env;this.emit=events
    this.persist=restore
    this.enemies=[]
    this.nodes=VENTS.map(a=>v(a.x,a.y+2.195,a.z))
    this.memories=RECORDS.map(a=>v(a.x,a.y+1.61,a.z))
    this.gate=v(GATE.x,GATE.y,GATE.z)
    this.gateNormal=v(0,0,1).applyQuaternion(env.gate.rotation)
    for(let i=0;i<3;i++)for(let k=0;k<=i;k++)this.enemies.push(new Keeper(i,this.enemies.length,k))
    this.focus=v()
    this.mapTarget=-1
    this.death=0
    this.restart(restore?read():null)
  }
  restart(saved){
    this.progress=saved?.mask||0
    this.heard=Number.isInteger(saved?.heard)?saved.heard&3:0
    this.nearLog=-1;this.listening=null;this.s.projection=null
    this.victory=this.progress===7&&!!saved?.won
    this.wins=Number.isSafeInteger(saved?.wins)?max(0,saved.wins):0
    this.gateCharge=this.progress===7?1:0
    this.clock=0
    this.last=-1;this.here=-1
    this.heat=0;this.warningLock=0;this.charge=0;this.hitStop=0
    this.pending=null;this.attack=null;this.lastHit=0;this.combo=0
    this.shock=null
    this.coolMessage=0;this.death=0;this.wonTime=0;this.combat=false
    for(const foe of this.enemies)foe.reset(this.done(foe.site))
    for(let i=0;i<3;i++)this.env.sites[i].energy=this.done(i)?1:0
    this.pick()
  }
  save(){
    if(!this.persist)return
    try{
      localStorage.setItem(checkpoint,JSON.stringify({mask:this.progress,won:this.victory,wins:this.wins,heard:this.heard}))
      this.saveUnavailable=false
    }catch{this.saveUnavailable=true}
  }
  clear(){
    this.restart(null)
    this.motion.reset(null,true)
    this.save()
  }
  returnToStart(){
    this.motion.reset(null,true)
    this.focus.copy(this.s.p)
    this.focus.y+=1.621
    this.heat=this.death=this.warningLock=this.hitStop=this.coolMessage=0
    this.pending=this.attack=null
    this.shock=null
    this.combo=0
    this.here=-1
    this.nearLog=-1;this.listening=null;this.s.projection=null
    this.combat=false
    for(const f of this.enemies)if(f.life>0)f.reset()
  }
  done(i){return !!(this.progress&(1<<i))}
  get count(){return +this.done(0)+this.done(1)+this.done(2)}
  enemyCount(i){let n=0;for(const f of this.enemies)if(f.site===i&&f.life>0)n++;return n}
  pick(selected=-1){
    this.target=selected
    if(selected>=3&&selected<5){
      this.waypoint=this.memories[selected-3]
      return
    }
    if(selected<0||this.done(selected)){
      this.target=this.nodes.findIndex((_,i)=>!this.done(i))
    }
    this.waypoint=this.target<0?this.gate:this.nodes[this.target]
  }
  get name(){return this.target<0?'The Sun Vault':this.target>=3?RECORDS[this.target-3].name:VENTS[this.target].name}
  listen(index){
    if(this.listening&&this.listening.index===index)return
    this.heard|=1<<index
    this.listening={index,start:this.clock,p:this.memories[index]}
    if(this.target===3+index)this.pick()
    this.save()
    this.emit('echo',this.listening)
  }
  siteAction(){
    if(this.here<0||this.done(this.here))return
    const p=this.nodes[this.here]
    if(this.enemyCount(this.here)>0){
      this.tell('Defeat the wardens to release the prism')
      return
    }
    if(this.focus.distanceTo(p)<6.3&&!this.s.wall)this.awaken(this.here)
    else this.tell('Move closer to the floating prism')
  }
  tell(text){
    if(this.coolMessage>0)return
    this.coolMessage=1.532
    this.emit('note',{text})
  }
  awaken(i){
    if(this.done(i))return
    this.progress|=1<<i
    this.last=i
    this.s.power=100;this.s.health=100
    this.pick()
    this.save()
    this.emit('attune',{p:this.nodes[i],site:i,count:this.count})
  }
  action(type){
    if(this.s.health<=0)return type!=='return'
    if(type==='evade'&&this.s.form===COMBAT){
      const s=this.s
      if(s.evadeCooldown>0)return true
      if(s.power<9){this.tell('Energy recharging');return true}
      const incoming=this.enemies.some(f=>{
        if(f.life<=0||f.site!==this.here)return false
        const range=f.p.distanceTo(this.focus)
        if(f.state==='rush'){
          const dir=this.focus.clone().sub(f.p).normalize()
          return range<7.1&&dir.dot(f.velocity)>16.
        }
        if(f.state!=='wind'||range>10.5||this.focus.distanceTo(f.aim)>2.762)return false
        const delay=(f.elite?.961:1.227)-f.clock
        return delay+max(0,range-2.79*f.size)/(f.elite?26.9:22.36)<.263
      })
      const shock=this.shock
      const gap=shock?hypot(s.p.x-shock.p.x,s.p.z-shock.p.z)-shock.r:Infinity
      const through=shock&&!shock.hit&&gap>0&&gap<4.39&&abs(s.p.y-shock.p.y)<surgeClearance
      this.motion.key('evade')
      if(through||incoming){
        s.power=min(100,s.power+32)
        s.pulseLock=0
        s.iFrames=max(.523,s.iFrames)
        this.hitStop=.234
        this.emit('perfect',{p:this.focus.clone()})
      }
      return true
    }
    if(type==='use'&&this.nearLog>=0&&!this.listening){
      this.listen(this.nearLog)
      return true
    }
    if(type==='use'&&this.here>=0&&!this.done(this.here)){
      if(this.s.form===FLY&&(this.enemyCount(this.here)||this.focus.distanceTo(this.nodes[this.here])>=6.3))return
      this.siteAction()
      return true
    }
    if(type!=='strike'&&type!=='pulse')return
    const s=this.s
    if(s.form!==COMBAT)this.motion.select(COMBAT)
    if(s.fight<readyToStrike){
      // A change of form may be interrupted halfway. Buffer until the
      // leading claws have actually cleared the shoulder armor.
      if(type==='pulse'||!this.pending)this.pending={type,wait:s.attackLock}
      return true
    }
    if(s.attackLock>.003){
      if(type==='pulse'||s.attackLock<.226)this.pending={type,wait:s.attackLock+.014}
      return true
    }
    this.swing(type)
    return true
  }
  swing(type){
    const s=this.s
    const magic=type==='pulse'
    if(magic&&(s.pulseLock>0||s.power<23)){
      this.tell(s.power<23?'Energy recharging':'Pulse recharging')
      return
    }
    if(this.clock-this.lastHit>1.726||magic)this.combo=0
    const chain=magic?0:this.combo
    this.lastHit=this.clock
    const enemy=this.closest(14.)
    if(enemy&&!magic){
      const toward=enemy.p.clone().sub(this.focus)
      s.aimYaw=atan2(toward.x,-toward.z)
      s.aimTime=.443
      if(toward.length()>4.901)s.dash=.236
    }
    const len=magic?1.178:chain===2?1.067:.749
    this.attack={type,time:0,chain,len,struck:false}
    s.attackLock=len-.06
    s.iFrames=max(s.iFrames,magic?.286:.123)
    if(magic){s.power-=23;s.pulseLock=3.816}
    else this.combo=(chain+1)%3
    this.emit('swing',{p:this.focus,chain,magic})
  }
  closest(range){
    let best=null
    for(let f of this.enemies){
      if(!f.life)continue
      const d=this.focus.distanceTo(f.p)
      if(d<range){range=d;best=f}
    }
    return best
  }
  hurt(f,amount,kind){
    if(f.life<=0)return
    const braced=f.state==='charge'
    if(braced)amount=Math.ceil(amount*.388)
    f.life=max(0,f.life-amount)
    f.velocity.copy(f.p).sub(this.focus).normalize().multiplyScalar(kind==='strike'?4.613:8.28)
    f.stagger=f.life>0&&!braced?kind==='strike'?.234:.785:0
    if(!f.life)f.wreck={flash:f.flash}
    f.flash=1;f.cooldown=max(f.cooldown,.41)
    this.s.power=min(100,this.s.power+(kind==='strike'?7.631:1.579))
    this.hitStop=f.life===0?.079:.044
    this.emit('hit',{p:f.p.clone(),foe:f,amount,kind})
    if(f.life===0){
      f.state='gone';f.deadFor=0
      this.emit('break',{p:f.p.clone(),foe:f})
      if(this.enemyCount(f.site)===0)this.emit('clear',{p:this.nodes[f.site],site:f.site})
    }
  }
  damage(amount,point){
    const s=this.s
    if(s.iFrames>0||s.health<=0)return
    s.health=max(0,s.health-amount)
    s.damage=1.;s.iFrames=.883
    const push=s.p.clone().sub(point)
    push.y=0;push.normalize()
    s.vel.addScaledVector(push,6.26)
    this.heat=6.01
    this.emit('damage',{p:this.focus,amount})
    if(s.health<=0){
      this.emit('down',{p:this.focus})
      this.death=2.41
    }
  }
  // Impact from a high combat-form landing.
  slam(point,speed){
    if(speed<8.411)return
    for(const f of this.enemies){
      if(f.life>0&&f.p.distanceTo(point)<11.7)this.hurt(f,32,'impact')
    }
    this.emit('impact',{p:point,energy:speed})
  }
  blows(dt){
    const s=this.s
    if(s.form!==COMBAT){this.pending=this.attack=null;s.hit=s.kick=0;return}
    if(this.pending){
      this.pending.wait-=dt
      if(this.pending.wait<=0&&s.fight>=readyToStrike){
        const next=this.pending.type
        this.pending=null;this.swing(next)
      }
    }
    if(this.attack){
      const a=this.attack,magic=a.type==='pulse'
      a.time+=dt
      const t=clamp(a.time/a.len),power=pulse(t)**1.49
      s.hit=power*(magic?.971:.79)
      s.kick=magic?0:sin(t*TAU-.4)*power*(a.chain===1?-1:1)
      if(t>=(magic?.462:.418)&&!a.struck){
        a.struck=true
        const touched=[]
        for(const f of this.enemies){
          if(!f.life)continue
          const vec=f.p.clone().sub(this.focus)
          const d=vec.length()
          const facing=F(s.yaw).dot(vec.normalize())
          if(magic?d<21.6:d<7.36&&(facing>-.327||d<4.441||a.chain===2)){
            if(this.here!==f.site&&d>10.31)continue
            this.hurt(f,magic?51:[27,31,46][a.chain],a.type)
            touched.push(f)
          }
        }
        this.emit(magic?'pulse':'slash',{p:this.focus.clone(),targets:touched,chain:a.chain,yaw:s.yaw})
      }
      if(t>=1){this.attack=null;s.hit=s.kick=0}
    }
  }
  update(dt,input){
    const s=this.s
    this.clock+=dt
    this.focus.copy(s.p);this.focus.y+=1.621
    this.heat=max(0,this.heat-dt);this.coolMessage=max(0,this.coolMessage-dt)
    this.warningLock=max(0,this.warningLock-dt)
    const oldSite=this.here
    this.here=this.nodes.findIndex((node,i)=>this.focus.distanceTo(node)<VENTS[i].r+9.21)
    this.nearLog=this.s.speed<12.68?this.memories.findIndex(node=>this.focus.distanceTo(node)<8.632):-1
    if(this.listening&&this.clock-this.listening.start>11.56)this.listening=null
    s.projection=this.listening&&this.focus.distanceTo(this.listening.p)<12&&s.speed<6.9?this.listening.p:null
    this.combat=this.here>=0&&this.enemyCount(this.here)>0&&abs(this.focus.y-this.nodes[this.here].y)<8.734
    if(this.here!==oldSite&&this.here>=0&&!this.done(this.here)&&this.target!==this.here&&this.target<3)this.pick(this.here)
    if(s.health>0){
      if(input.attack&&s.form===COMBAT&&!this.pending&&s.attackLock===0&&s.fight>=readyToStrike)this.swing('strike')
      this.blows(dt)
      if(!this.combat&&this.heat<=0)s.health=min(100,s.health+dt*4.36)
    }
    if(this.death>0){
      this.death=max(0,this.death-dt)
      if(this.death===0){
        this.motion.reset(this.last<0?null:VENTS[this.last])
        this.s.iFrames=2.62;this.pending=this.attack=null
        for(const f of this.enemies)if(f.life>0)f.reset()
        this.emit('recover',{p:this.s.p})
      }
    }
    for(const f of this.enemies)f.update(dt,this,this.clock)
    if(this.shock){
      const q=this.shock
      q.age+=dt;q.r+=dt*12.66
      const distance=hypot(s.p.x-q.p.x,s.p.z-q.p.z)
      if(!q.hit&&distance<q.r+1.08){
        q.hit=true
        if(abs(s.p.y-q.p.y)<surgeClearance)this.damage(31,q.p)
      }
      if(q.r>21.9)this.shock=null
    }
    let threat=this.combat?this.enemies.find(f=>f.site===this.here&&f.life>0&&f.state==='charge'):null
    const warning=!!threat||!!this.shock
    if(!threat&&this.combat)threat=this.enemies.find(f=>f.site===this.here&&f.life>0&&f.state==='wind'&&f.open>.57)
    s.lockOn=this.combat?(threat||this.closest(11.45))?.p:null
    s.watch=damp(s.watch||0,warning?1.:threat?.371:0,warning?5.32:3.114,dt)
    for(let i=0;i<this.env.sites.length;i++){
      const site=this.env.sites[i]
      site.energy=damp(site.energy,this.done(i)?1:0,2.36,dt)
      site.advance?.(s,dt)
    }
    if(this.progress===7){
      this.gateCharge=damp(this.gateCharge,1.,1.89,dt)
      if(!this.victory&&s.form===FLY){
        const dir=this.focus.clone().sub(this.gate)
        if(abs(this.gateNormal.dot(dir))<1.28&&dir.length()<53.4){
          this.victory=true;this.wins++;this.wonTime=this.clock
          this.save()
          this.emit('win',{p:this.gate})
        }
      }
    }
  }
}
