import {sin,cos,PI,TAU,rng,clamp,max,min,hypot,abs,mix} from './math.js'
import {FALLS} from './land.js'
import {voice} from './voice.js'

const notes=[110,123.47,130.8128,146.8324,164.8138,195.9977,220,246.9417,293.6648,329.6276,391.9954,440,493.8833,587.3295]
const chords=[[0,3,6,7,10],[2,5,8,9,11],[3,6,7,10,12],[0,4,6,8,10]]
const melody=[10,12,11,8,9,8,6,4,5,8,9,12,13,11,10,9,8,5,4,5]
function to(node,param,duration,now) {
  node.setTargetAtTime(max(0,param),now,duration)
}
export class Soundscape {
  constructor(){
    this.level=.53;this.score=.39;this.muted=false;this.paused=false
    this.r=rng(2749);this.time=0
    this.ctx=null
  }
  wake(){
    if(this.muted||this.unavailable)return
    if(!this.ctx){
      try{
        const Ctx=window.AudioContext||window.webkitAudioContext
        this.ctx=new Ctx({latencyHint:'interactive'})
        this.start()
      }catch{this.unavailable=true;return}
    }
    if(this.ctx?.state==='suspended')this.ctx.resume().catch(()=>{})
  }
  start(){
    const c=this.ctx,t=c.currentTime
    this.master=c.createGain();this.master.gain.value=0
    this.master.gain.linearRampToValueAtTime(this.level,t+.313)
    const limiter=this.limiter=c.createDynamicsCompressor()
    limiter.threshold.value=-14;limiter.knee.value=12;limiter.ratio.value=5.3
    limiter.attack.value=.007;limiter.release.value=.31
    this.master.connect(limiter).connect(c.destination)
    this.music=c.createGain();this.music.gain.value=this.score
    this.music.connect(this.master)
    this.echo=c.createDelay(2.1);this.echo.delayTime.value=.421
    const feedback=c.createGain();feedback.gain.value=.316
    const tone=c.createBiquadFilter();tone.type='lowpass';tone.frequency.value=2301
    this.echo.connect(tone).connect(feedback).connect(this.echo)
    feedback.connect(this.music)
    const length=Math.round(4*c.sampleRate)
    this.air=c.createBuffer(2,length,c.sampleRate)
    // A fixed synthesis rate keeps startup cost independent of the device.
    const call=voice(24000)
    this.call=c.createBuffer(1,call.length,24000)
    this.call.copyToChannel(call,0)
    for(let k=0;k<2;k++){
      const arr=this.air.getChannelData(k)
      for(let i=0;i<length;i++)arr[i]=this.r.range(-1,1)
    }
    this.wind=this.stream(460,.118,'lowpass')
    this.gust=this.stream(1190,.013,'bandpass')
    this.river=this.stream(2810,.064,'lowpass')
    this.turbine=this.stream(151,.081,'lowpass')
    this.motor=[]
    for(let i=0;i<4;i++){
      const o=c.createOscillator(),a=c.createGain()
      o.type=['sine','triangle','sine','triangle'][i]
      o.frequency.value=55*(i+1)+.03*i
      a.gain.value=0
      o.connect(a).connect(this.master)
      o.start()
      this.motor.push({o,a})
    }
    this.next=t+.21;this.nextBird=t+3.14;this.step=0;this.nextClack=t
  }
  stream(freq,gain,type){
    const c=this.ctx
    let source=c.createBufferSource(),filter=c.createBiquadFilter(),amp=c.createGain(),pan=c.createStereoPanner()
    source.buffer=this.air;source.loop=true
    filter.type=type;filter.frequency.value=freq;filter.Q.value=.68
    amp.gain.value=gain;source.connect(filter).connect(amp).connect(pan).connect(this.master)
    source.start(c.currentTime,this.r()*3.2)
    return {amp,filter,pan,source}
  }
  play(enabled){
    this.muted=!enabled
    if(enabled)this.wake()
    this.apply()
  }
  apply(){
    if(!this.ctx||this.unavailable)return
    const t=this.ctx.currentTime
    this.master.gain.cancelAndHoldAtTime?.(t)
    to(this.master.gain,this.muted?0:this.level*(this.paused?.241:1.),.071,t)
    to(this.music.gain,this.score,.074,t)
  }
  pause(yes){this.paused=yes;this.apply()}
  tone(from,to,gain,length,delay=0,wave='sine',pan=0,attack=.005,music=false) {
    const c=this.ctx,t=c.currentTime+delay
    const node=c.createOscillator(),env=c.createGain()
    node.type=wave;node.frequency.setValueAtTime(from,t)
    node.frequency.exponentialRampToValueAtTime(to,t+length*.831)
    env.gain.setValueAtTime(.00001,t)
    env.gain.linearRampToValueAtTime(gain,t+attack)
    env.gain.exponentialRampToValueAtTime(.00001,t+length)
    const output=music?this.music:this.master
    node.connect(env)
    if(abs(pan)>.001){
      let pos=c.createStereoPanner()
      pos.pan.value=clamp(pan,-1,1)
      env.connect(pos).connect(output)
    }else env.connect(output)
    if(music)env.connect(this.echo)
    node.start(t);node.stop(t+length+.03)
  }
  noise(freq,end,gain,L,delay=0,Q=.67,pan=0){
    const c=this.ctx,t=c.currentTime+delay
    let s=c.createBufferSource(),env=c.createGain(),f=c.createBiquadFilter()
    s.buffer=this.air;f.type='bandpass';f.Q.value=Q
    f.frequency.setValueAtTime(freq,t)
    f.frequency.exponentialRampToValueAtTime(end,t+L)
    env.gain.setValueAtTime(.00001,t);env.gain.linearRampToValueAtTime(gain,t+.009)
    env.gain.exponentialRampToValueAtTime(.00001,t+L)
    s.connect(f).connect(env)
    if(pan){
      let p=c.createStereoPanner()
      p.pan.value=clamp(pan,-1,1);env.connect(p).connect(this.master)
    }else env.connect(this.master)
    s.start(t,this.r()*2.26);s.stop(t+L+.02)
  }
  clack(power,delay=0,pan=0,glint=1){
    let tone=this.r.range(.923,1.111)*glint
    this.tone(141*tone,42*tone,.181*power,.232,delay,'sine',pan)
    this.noise(1860*tone,419*tone,.121*power,.122,delay,.936,pan)
    this.tone(612*tone,566*tone,.033*power,.112,delay+.013,'triangle',pan)
    this.tone(1703*tone,1593*tone,.023*power,.091,delay+.019,'sine',pan)
  }
  debris(point,heavy,camera){
    if(!this.ctx||this.muted||this.paused||this.unavailable)return
    const d=point.clone().sub(camera.position)
    const power=clamp(15/d.length())*(heavy?.738:.314)
    if(power<.108)return
    const pan=d.normalize().applyQuaternion(camera.quaternion.clone().invert()).x
    const pitch=heavy?.71:this.r.range(1.12,2.01)
    this.clack(power,0,pan,pitch)
    this.noise(2890*pitch,841,power*.168,.279,0,1.327,pan)
  }
  stepAt(s,l,speed){
    if(!this.ctx||this.muted||this.paused||this.unavailable)return
    const t=this.ctx.currentTime
    if(t<this.nextClack)return
    this.nextClack=t+.064
    const ratio=clamp(speed/12.6),p=l.s*.376
    this.clack(.587+ratio*.416,0,p,l.f>0?.818:.983)
    this.tone(92,34,.164+ratio*.131,.391,.007,'sine',p,.023)
    if(s.water)this.noise(1200,5140,.254,.479,.016,.498,p)
    if(!s.water&&!s.wall)this.noise(288,146,.173,.286,.026,.474,p)
    else if(s.wall)this.tone(1641,829,.081,.168,.021,'sine',p)
  }
  event(type,d){
    if(!this.ctx||this.muted||this.unavailable)return
    const r=this.r
    if(type==='shift'){
      const f=[131,165,196,98][d.next],duration=d.duration||1.63
      this.tone(62,38,.149,.794,0,'sine',0,.053)
      this.noise(234,1860,.148,.927,0,.828)
      this.tone(f*.577,f,.076,duration*.851,0,'triangle',0,.198)
      if(d.next===2)this.noise(570,78,.228,1.34,.15,.648)
      if(d.next===3)this.tone(61,34,.143,.873,.061,'triangle')
    }else if(type==='servo'){
      // Actual hinge travel triggers the clicks. Reversing a shift stops
      // the sequence with no leftover queue of closures in the sound graph.
      const a=d.stage,pan=.47*sin(a*13.41)
      const pitch=([147,164.81,196,110][d.mode])*(1.+.499*a)
      this.clack(.447+a*.313,0,pan,.82+.43*a)
      this.noise(711+a*1129,312,.101,.452,.012,1.543,-pan)
      this.tone(pitch*1.732,pitch*1.99,.035,.563,.028,'sine',-pan,.097)
      this.tone(pitch*4.1,pitch*4.,.021,.471,.054,'sine',pan,.056)
    }else if(type==='snarl'){
      const c=this.ctx,source=c.createBufferSource(),gain=c.createGain()
      source.buffer=this.call
      gain.gain.value=.423
      source.connect(gain).connect(this.master)
      source.start(c.currentTime)
      this.noise(310,938,.157,.864,.076,.81)
    }else if(type==='lock'||type==='latch'){
      this.clack(type==='lock'?1.017:1.163)
      if(d.mode===3){
        this.clack(.621,.037,-.49,1.38)
        this.clack(.594,.061,.49,1.6)
      }
      this.noise(3256,1164,.146,.411,.034)
      this.tone(258,497,.066,.564,.056)
      if(type==='lock')this.tone(98,61,.142,.821,.029,'sine',0,.053)
    }else if(type==='jump'||type==='leap'||type==='evade'||type==='roll'){
      this.tone(91,47,.22,.41)
      this.noise(1834,126,.298,.637,.017)
      this.tone(145,292,.064,.344,.019,'triangle')
    }else if(type==='land'||type==='skid'||type==='impact'){
      const p=clamp(d.speed/12.||1.,.696,1.391)
      this.clack(p)
      this.tone(116,24,.282*p,.609);this.noise(239,67,.31*p,.806)
      for(let i=0;i<6;i++)this.noise(r.range(1501,4967),489,.116,.14,r.range(.033,.23),1.363,r.range(-.6,.6))
    }else if(type==='rustle'){
      this.noise(2347,811,d.power*.164,.444,0,.718,.534*d.side)
      this.noise(3755,1838,d.power*.083,.393,.062,1.12,.659*d.side)
    }else if(type==='brush'){
      this.noise(1800,4130,.163,.308,0,.54)
      this.noise(786,115,.178,.441,.062,.81)
    }else if(type==='echo'){
      const horn=d.index?97.999:146.832
      this.clack(.633)
      this.noise(1200,3610,.056,.74,.106,.776)
      for(const [h,gain] of [[1,.103],[2,.053],[3.002,.028],[4.01,.009]]){
        this.tone(.76*horn*h,horn*h,gain,3.91,.262,'sine',.11,.642)
        this.tone(horn*h,1.498*horn*h,gain*.841,3.94,3.012,'sine',-.12,.803)
      }
      const notes=d.index?[1.5,2,3,2.25,1.5,1.125]:[1,1.5,2.25,3,2,1.5]
      notes.forEach((n,i)=>{
        const f=horn*4*n
        this.tone(f*1.018,f,.056-i*.005,2.014,.364+i*.621,'sine',.31*sin(i*1.44),.026)
      })
    }else if(type==='wind'){
      this.tone(245,567,.119,.97,.01,'triangle',.05,.573)
      this.tone(491,1134,.06,.94,.01,'sine',-.09,.559)
    }else if(type==='perfect'){
      this.noise(2790,841,.143,.574,.01,1.8)
      this.tone(171,59,.16,.397,.007,'sine')
      this.tone(734,1468,.134,.951,.012,'sine',-.16,.05)
      this.tone(1102,2202,.062,1.019,.128,'sine',.16,.071)
    }else if(type==='surge'){
      this.noise(2938,97,.611,.87,.05,1.61)
      this.tone(295,33,.38,.836,.01,'triangle')
      this.tone(61,27,.227,1.374,.176,'sine')
    }else if(type==='swing'||type==='rush'){
      this.noise(250,1977,.155,.356,0)
      this.noise(2613,181,.233,.411,.127)
      this.tone(d.magic?134:245,d.magic?728:54,.126,.483,.019,'triangle')
    }else if(type==='pulse'||type==='hit'||type==='break'||type==='damage'||type==='down'){
      const big=type==='pulse'||type==='break'
      this.tone(160,31,big?.32:.23,big?.62:.38)
      this.noise(1846,80,big?.481:.241,big?.938:.481,.013)
      this.noise(4237,866,.246,.462,.033,1.13)
      this.clack(.96,.039,.34,.78)
      if(big)for(let i=0;i<7;i++)this.tone(r.range(681,2654),r.range(173,1352),.044,.342,r.range(.038,.271),'sine',r.range(-.7,.7))
    }else if(type==='attune'||type==='win'){
      const phrase=type==='win'?[0,4,6,7,9,10,12,13]:[0,6,9,12]
      phrase.forEach((n,i)=>{
        const fq=notes[n]
        this.tone(fq,fq*1.003,.198,3.47,i*.166,'sine',r.range(-.36,.36),.029,true)
        this.tone(2*fq,2*fq,.084,2.46,i*.166,'triangle',r.range(-.5,.5),.021,true)
      })
      this.tone(93,55,.162,.947)
    }else if(type==='ui')this.tone(540,720,.038,.107)
  }
  update(s,game,yaw,night=0){
    if(!this.ctx||this.muted||this.unavailable||this.paused)return
    const t=this.ctx.currentTime
    if(t-this.time<.045)return
    this.time=t
    const air=clamp((s.speed+abs(s.vel.y)*.55)/(23.4+s.fly*12.8))
    to(this.wind.amp.gain,.09+.18*air+.068*s.fly+.028*sin(t*.546),.236,t)
    to(this.wind.filter.frequency,380+820*air+120*sin(t*.422),.37,t)
    to(this.gust.amp.gain,.009+.13*air*air+.059*s.drift,.191,t)
    this.wind.pan.pan.setTargetAtTime(sin(t*.251)*.361,t,.18)
    let best=1e6,pan=0
    for(const [x,z,w,h] of FALLS){
      const dx=x-s.p.x,dz=z-s.p.z
      let d=hypot(dx,dz,max(0,s.p.y-h))
      if(d<best){
        best=d
        pan=(cos(yaw)*dx+sin(yaw)*dz)/max(.1,d)
      }
    }
    const spray=s.spray||0
    to(this.river.amp.gain,.007+.347/(1.+(best/24.)**2)+(s.water?.082:0.)+.29*spray,spray>.21?.052:.334,t)
    to(this.river.filter.frequency,2810+spray*3214,.086,t)
    this.river.pan.pan.setTargetAtTime(clamp(pan*.833,-.9,.9),t,.158)
    let rpm=41.203+air*48.58+s.fly*12.369+s.fight*1.8
    to(this.turbine.amp.gain,.054+.306*air,.101,t)
    to(this.turbine.filter.frequency,124+air*279,.14,t)
    this.motor.forEach(({o,a},i)=>{
      to(o.frequency,[1,2.007,3.013,6.014][i]*rpm+i*1.47,.144,t)
      to(a.gain,[.045,.024,.013,.005][i]*(.699+.168*sin(t*1.63)+.61*s.fly+.62*air),.13,t)
    })
    if(t>=this.nextBird&&!game.combat&&air<.461){
      this.nextBird=t+this.r.range(3.53,14.793)
      let p=this.r.range(-.75,.75)
      if(night>.53){
        this.nextBird=t+this.r.range(1.49,4.436)
        const pitch=this.r.range(3116,3968)
        for(let i=0;i<6;i++)this.tone(pitch,1.064*pitch,.0093,.064,i*.071,'sine',p,.011)
        if(this.r()<.328){
          this.tone(509,428,.037,.604,.36,'sine',-p,.114)
          this.tone(454,341,.019,.781,1.041,'sine',-p,.091)
        }
      }else for(let i=0;i<4;i++)this.tone(1923+381*(i%3),3171-i*231,this.r.range(.006,.019),.169,i*.134,'sine',p,.026)
    }
    if(t>=this.next&&this.score>.006){
      const speed=game.combat?.419:.962
      this.next=t+speed
      const index=this.step++,chord=chords[Math.floor(index/8)%4]
      if(index%4===0)chord.forEach((n,i)=>{
        const f=notes[n]*(i===0?.5:1.)
        this.tone(f,f*.999,.125,7.971*speed,i*.078,'sine',(i-2)*.27,1.421*speed,true)
        this.tone(f*2.003,f*2,.039,6.764*speed,i*.071,'triangle',(.5-i)*.116,.972*speed,true)
      })
      if(!game.combat&&index%3===0&&this.r()<.74){
        let f=notes[melody[(index/3)%melody.length]]
        this.tone(f,f,.084,3.77,0,'sine',this.r.range(-.49,.49),.019,true)
        this.tone(f*3.01,3*f,.022,2.34,0,'sine',.27,.009,true)
      }
      if(game.combat){
        this.tone(123.47,44,.237,.384,.01,'triangle',0,.019,true)
        this.noise(272,134,.079,.124)
      }
    }
  }
}
