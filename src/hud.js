import {v,clamp,smooth,angle,abs,min,max,mix,sin,cos,PI,TAU,atan2,hypot} from './math.js'
import {RUN,CLIMB,FLY,COMBAT} from './motion.js'
import {GATE,VENTS} from './land.js'
import {STORIES,RECORDS} from './journey.js'
import {padLabels} from './controls.js'
import {icon,emblem,crest,gem} from './icons.js'

const labels=['Running','Climbing','Flying','Combat']
export const key=text=>'<kbd>'+text+'</kbd>'
export function actionButton(action,id,hint,shortcut=''){
  return '<button class="tool" aria-label="'+hint+'" data-do="'+action+'">'+icon(id)+'<span class="tooltip">'+hint+(shortcut?' '+key(shortcut):'')+'</span></button>'
}
export function formButton(i){
  return '<button data-do="form'+i+'" data-form="'+i+'" aria-label="'+labels[i]+' form" aria-keyshortcuts="'+(i+1)+'" class="mode">'+
    '<span class="frame"><i></i></span>'+emblem(i)+'<span class="num">'+(i+1)+'</span><span class="tooltip">'+labels[i]+'</span></button>'
}
export const setText=(el,t)=>{if(el.textContent!==String(t))el.textContent=String(t)}
export const $=id=>document.getElementById(id)
const format=m=>Math.round(m)+' m'

export class Hud{
  constructor(e,game,controls,chase,dispatch){
    this.e=e;this.game=game;this.controls=controls
    this.chase=chase;this.dispatch=dispatch
    this.s=game.s
    this.hide=false;this.zone='Sunfall Vale'
    this.zoneAge=0
    this.age=0
    this.note=0
    this.reveal=0
    this.once={}
    this.status=''
    this.chart=false
    this.initial=true
    const root=this.root=$('hud')
    root.innerHTML=`
    <div id="game-ui">
      <div id="shade"></div>
      <div id="vitals">
        <div id="badge"></div>
        <div class="bars">
          <div id="rider-name">Vesper</div>
          <div id="armor-track"><i id="armor"></i><b></b></div>
          <div id="charge-track"><i id="charge"></i></div>
        </div>
      </div>
      <div id="compass"><div id="dial"><div id="stops"></div></div><i id="needle"></i>
        <div id="guide-mark"><div id="pin"></div><span id="range"></span></div>
      </div>
      <div id="tools"></div>
      <div id="locus">
        <div class="region"><i class="north-star"></i><span></span><b></b></div>
        <div id="area">Sunfall Vale</div>
        <button id="quest" data-do="map" aria-label="Open the valley map"><span id="goal"></span><span id="task">Awaken the spires</span> <span id="numeral">0 / 3</span></button>
      </div>
      <div id="shape">
        <div id="mode-label"><i></i><span id="form-name"></span><i></i></div>
        <div id="modes"></div>
      </div>
      <div id="keys"></div>
      <div id="foes"></div>
      <div id="compass-alt"></div>
      <div id="prompt"></div>
      <div id="toast"></div>
      <div id="notice"><div id="notice-small"></div><div id="notice-title"></div><div id="notice-rule"></div><div id="notice-text"></div></div>
      <div id="touch-controls">
       <div id="stick"><i></i></div>
       <div id="touch-actions">
         <button id="touch-sprint">Sprint</button><button id="touch-jump">Jump</button>
         <button id="touch-dive">Drift</button><button id="touch-aux" data-do="evade">Evade</button>
         <button id="touch-hit">Strike</button><button id="touch-pulse" data-do="pulse">Pulse</button>
       </div>
      </div>
    </div>
    <div id="veil"></div>
    <div id="live" role="status" aria-live="polite"></div>
    `
    $('badge').innerHTML=crest
    $('goal').innerHTML=gem
    $('pin').innerHTML=gem
    $('tools').innerHTML=actionButton('guide','key','Controls','Tab')+actionButton('sound','volume','Sound','B')+actionButton('photo','camera','Photo mode','P')+actionButton('fullscreen','fullscreen','Fullscreen','T')+actionButton('pause','menu','Menu','Esc')
    $('modes').innerHTML=labels.map((_,i)=>formButton(i)).join('')
    this.buttons=[...root.querySelectorAll('.mode')]
    this.stops=[]
    for(let j=-17;j<=17;j++){
      let mark=document.createElement('span')
      $('stops').appendChild(mark)
      this.stops.push(mark)
    }
    this.tags=game.enemies.map(f=>{
      let el=document.createElement('div')
      el.className='enemy-tag'
      el.innerHTML='<span>'+f.name+'</span><i><b></b></i>'
      $('foes').append(el)
      return el
    })
    this.stopsIndex=null
    this.ctxKey=null
    this.mode=-1
    this.lastGoal=''
    this.ahead=v()
    this.lastHint=''
    root.addEventListener('click',event=>{
      const b=event.target.closest('button[data-do]')
      if(b){dispatch(b.dataset.do);b.blur()}
    })
    controls.bindStick($('stick'))
    controls.bindHold($('touch-sprint'),'ShiftLeft')
    controls.bindHold($('touch-jump'),'Space','jump')
    controls.bindHold($('touch-dive'),'KeyC')
    controls.bindHold($('touch-hit'),'KeyJ','strike')
    this.intro()
  }
  intro(){
    this.note=this.reveal=0
    this.age=0
    this.initial=true
    this.zone='Sunfall Vale'
    this.zoneAge=0
    this.context('intro')
  }
  context(name){
    if(this.ctxKey===name&&this.lastPad===this.controls.pad)return
    this.ctxKey=name
    this.lastPad=this.controls.pad
    this.buttons.forEach((b,i)=>setText(b.querySelector('.num'),this.lastPad?padLabels[i+1]:i+1))
    $('keys').classList.toggle('combat',name==='combat')
    const instructions={
      intro:[['WASD','Move'],['Shift','Sprint'],['Space','Jump'],['Tab','Controls']],
      run:[['Shift','Sprint'],['Space','Jump'],['C','Drift']],
      climb:[['W','Climb'],['A D','Traverse'],['Space','Leap off']],
      flying:[['Shift','Boost'],['Space','Rise'],['C','Dive'],['Q E','Roll']],
      combat:[['J','Strike'],['F','Pulse'],['Q','Evade']],
      wall:[['W','Grip wall'],['Space','Jump']],
    }
    $('keys').innerHTML=(instructions[name]||[]).map(([k,t])=>'<span>'+key(this.lastPad?padLabels[k]:k)+t+'</span>').join('')
  }
  visibility(hide=this.hide){
    this.hide=hide
    $('game-ui').classList.toggle('invisible',hide)
  }
  showToast(text,n=2.1){
    if(this.reveal>0)return
    this.note=n
    setText($('toast'),text)
    $('toast').classList.add('active')
    setText($('live'),text)
  }
  revealTitle(label,title,text,duration=4.46){
    $('notice').classList.remove('echo','dawn','east')
    this.note=0
    $('toast').classList.remove('active')
    this.reveal=duration
    setText($('notice-small'),label)
    setText($('notice-title'),title)
    setText($('notice-text'),text)
    $('notice').classList.add('active')
    setText($('live'),title+'. '+text)
  }
  event(type,d){
    if(type==='note')this.showToast(d.text)
    if(type==='perfect')this.showToast('Perfect evade   ·   Pulse ready',1.52)
    if(type==='shift')this.initial=false
    if(type==='attune'){
      const [title,subtitle]=STORIES[d.site]
      this.revealTitle('Spire awakened   ·   '+d.count+' / 3',title,d.count===3?'The Sun Vault is open. Fly through its center.':subtitle,5.39)
      if(d.side)$('notice').classList.add('dawn')
      if(d.side<0)$('notice').classList.add('east')
    }
    if(type==='clear')this.showToast('The prism is free')
    if(type==='echo'){
      const entry=RECORDS[d.index]
      this.revealTitle('Archive   ·   '+entry.name,entry.title,entry.log,8.64)
      $('notice').classList.add('echo')
    }
    if(type==='win')this.revealTitle('Journey complete','The Sun Vault','The three spires sing again. The valley is yours to explore.',7.64)
    if(type==='down')this.revealTitle('Reconnecting','Signal lost','Returning to your last sanctuary.',2.32)
    if(type==='recover'){this.reveal=0;this.showToast('Link restored')}
  }
  compass(){
    const {s,game,chase}=this
    const step=PI/36, ticks=chase.yaw/step,base=Math.round(ticks)
    const drift=base-ticks
    if(this.stopsIndex!==base){
      this.stopsIndex=base
      const names=['N','NE','E','SE','S','SW','W','NW']
      for(let i=0;i<this.stops.length;i++){
        const n=(base+i-17+144)%72
        const el=this.stops[i]
        el.className=n%9===0?'dir':n%3===0?'medium':'minor'
        setText(el,n%9===0?names[n/9]:'')
        el.style.left=(50+(i-17)*3.89)+'%'
      }
    }
    $('stops').style.transform='translateX('+drift*3.89+'%)'
    const dest=game.waypoint
    const yaw=atan2(dest.x-s.p.x,s.p.z-dest.z)
    const offset=angle(yaw-chase.yaw)/step
    const mark=$('guide-mark')
    mark.style.left=clamp(50+offset*3.89,5.,95.)+'%'
    mark.classList.toggle('behind',abs(offset)>12.3)
    mark.classList.toggle('west',offset<0)
    mark.hidden=game.victory&&game.target<0
    const d=dest.distanceTo(s.p)
    setText($('range'),format(d))
    const diff=dest.y-1.86-s.p.y
    if(abs(diff)>8.6&&d<94&&!mark.hidden){
      setText($('compass-alt'),(diff>0?'↑  ':'↓  ')+format(abs(diff)))
      $('compass-alt').hidden=false
    }else $('compass-alt').hidden=true
  }
  prompts(){
    const s=this.s,g=this.game,here=g.here
    const key=k=>'<kbd>'+(this.controls.pad?padLabels[k]:k)+'</kbd>'
    let text='',act=''
    const moving=s.speed>.17||abs(s.turn)>.08
    if(moving)this.initial=false
    if(s.health<=0){$('prompt').classList.remove('active');return}
    if(g.nearLog>=0&&!g.listening){
      text=key('E')+(g.heard&(1<<g.nearLog)?' Replay the recording':' Listen to the recording')
      act='use'
    }else if(here>=0&&!g.done(here)&&g.enemyCount(here)===0&&g.focus.distanceTo(g.nodes[here])<6.295){
      text=key('E')+' Awaken the spire'
      act='use'
    }else if(here>=0&&!g.done(here)&&!g.enemyCount(here)&&s.grounded&&!s.wall&&Math.abs(s.p.y-g.nodes[here].y)<4.7){
      text='Approach the floating prism'
    }else if(s.warning>.360)text='Turn back toward Sunfall Vale'
    else if(g.combat&&g.enemies.some(f=>f.state==='charge')){
      text=key('Space')+' Jump the shockwave   <i>or</i>  '+key('Q')+' Evade'
      act='jump'
    }
    else if(g.combat&&s.form===COMBAT&&!s.evade&&s.power>=9&&g.enemies.some(f=>f.site===here&&f.state==='wind'&&f.open>.65)){
      text=key('Q')+' Evade the rush'
      act='evade'
    }
    else if(g.combat&&s.form!==COMBAT&&!s.wall&&!s.crest){
      text=key('4')+' Enter combat form';act='form3'
    }else if(g.progress===7&&!g.victory&&g.gate.distanceTo(s.p)<114){
      text=(s.form===FLY?'':key('3'))+'Fly through the Sun Vault'
      act=s.form===FLY?'':'form2'
    }else if((s.nearWall||s.p.z<-81&&s.p.z>-98&&abs(s.p.x-6.4)<10.74)&&s.form!==CLIMB&&s.form!==FLY&&s.grounded&&!s.wall){
      text=key('2')+' Engage climbing claws';act='form1'
    }else if(s.form===RUN&&s.p.z< -21&&s.p.z> -44&&abs(s.p.x)<11.5&&s.grounded&&abs(s.yaw)<.927){
      if(s.speed<10.46||s.p.z> -34.46){
        const canRun=s.p.z> -33.
        text=(canRun?key('Shift')+' Sprint to the edge   <i>or</i>  ':'')+key('3')+' Take flight'
        act='form2'
      }else{
        text=key('Space')+' Leap the ravine   <i>or</i>  '+key('3')+' Take flight'
        act='jump'
      }
    }else if(!s.grounded&&s.form!==FLY&&s.airTime>.968&&s.p.y-s.footing>6.1){
      text=key('3')+' Unfold wings';act='form2'
    }else if(s.form===FLY&&s.p.y-s.footing<3.79&&s.speed<7.36&&s.transition>=1){
      text=key('1')+' Land in running form';act='form0'
    }
    if(this.controls.touched&&act==='jump')text=g.combat?'Jump the shockwave':'Leap the ravine'
    if(s.form===FLY)this.context('flying')
    else if(s.form===COMBAT)this.context('combat')
    else if(s.form===CLIMB)this.context(s.wall?'climb':s.nearWall?'wall':'run')
    else this.context(this.initial?'intro':'run')
    const b=$('prompt')
    if(this.lastHint!==text){
      this.lastHint=text
      b.innerHTML=text?(act?'<button data-do="'+act+'">'+text+'</button>':text):''
    }
    b.classList.toggle('active',!!text&&!this.reveal)
    $('keys').classList.toggle('hidden',this.reveal>0||(!this.initial&&s.form===RUN&&this.age>12.3))
  }
  enemyBars(enemies){
    const {game,s}=this
    enemies.forEach((f,i)=>{
      const node=this.tags[i]
      const active=game.combat&&f.life>0&&f.site===game.here&&s.health>0
      if(!active){node.hidden=true;return}
      const danger=f.state==='wind'||f.state==='charge'||f.state==='rush'
      let p=this.ahead.copy(f.p);p.y+=1.87*f.size
      const camera=this.e.camera
      p.applyMatrix4(camera.matrixWorldInverse)
      const behind=p.z>=-.25,x=p.x
      p.applyMatrix4(camera.projectionMatrix)
      const clipped=behind||p.z>1||p.z<-.99||abs(p.x)>.886||abs(p.y)>.864
      node.hidden=clipped&&!danger
      if(node.hidden)return
      const limit=clamp(1.-119/Math.max(innerWidth,300),.57,.905)
      if(behind){p.x=x<0?-1.1:1.1;p.y=-.126}
      const left=p.x< -limit,right=p.x>limit
      p.x=clamp(p.x,-limit,limit);p.y=clamp(p.y,-.712,.684)
      setText(node.firstElementChild,(left?'‹  ':'')+f.name+(right?'  ›':''))
      node.style.left=(p.x*.5+.5)*100+'%'
      node.style.top=(.5-p.y*.5)*100+'%'
      node.lastElementChild.firstElementChild.style.transform='scaleX('+f.life/f.max+')'
      node.classList.toggle('wind',danger)
      node.classList.toggle('urgent',danger&&f.open>.84)
    })
  }
  tick(dt){
    this.age+=dt
    this.zoneAge+=dt
    this.reveal=max(0,this.reveal-dt)
    this.note=max(0,this.note-dt)
    if(this.game.combat&&this.s.health>0)this.reveal=0
  }
  update(enemies=this.game.enemies){
    const {s,game}=this
    if(!this.reveal)$('notice').classList.remove('active')
    if(!this.note)$('toast').classList.remove('active')
    if(this.hide)return
    if(this.mode!==s.form){
      this.mode=s.form
      this.buttons.forEach((b,i)=>{
        b.classList.toggle('on',i===s.form)
        b.setAttribute('aria-pressed',String(i===s.form))
      })
      setText($('form-name'),labels[s.form]+' form')
      setText($('touch-sprint'),s.form===FLY?'Boost':'Sprint')
      setText($('touch-jump'),s.form===FLY?'Rise':'Jump')
      setText($('touch-dive'),s.form===FLY?'Dive':'Drift')
      setText($('touch-aux'),s.form===FLY?'Roll':'Evade')
      $('touch-hit').hidden=$('touch-pulse').hidden=s.form!==COMBAT
      $('touch-aux').hidden=s.form===CLIMB
      $('touch-dive').hidden=s.form===CLIMB||s.form===COMBAT
    }
    if(s.form===COMBAT&&this.ctxKey==='combat'){
      const f=s.pulseLock/3.816
      const pulseNode=$('keys').children[1]
      if(pulseNode&&pulseNode.firstElementChild){
        const status=f>0?s.pulseLock.toFixed(1)+' s':'Pulse'
        setText($('touch-pulse'),status)
        if(pulseNode.lastChild.nodeValue!==status)pulseNode.lastChild.nodeValue=status
        pulseNode.classList.toggle('cooling',f>0)
      }
    }
    this.root.classList.toggle('low',s.health<=24)
    $('armor').style.transform='scaleX('+s.health/100+')'
    $('charge').style.transform='scaleX('+s.power/100+')'
    const count=game.count
    const target=game.combat?'Defeat the wardens':game.target>=3?'Visit '+game.name:game.victory?'Explore the vale':count===3?'Fly through the Sun Vault':'Awaken the spires'
    setText($('task'),target)
    setText($('numeral'),count<3&&!game.combat&&game.target<3?count+' / 3':'')
    const x=s.p.x,z=s.p.z
    let area='Sunfall Vale'
    if(game.here>=0)area=VENTS[game.here].name
    else if(s.p.y<39&&hypot(x+78,z+249)<45)area='The Tidebearer'
    else if(s.p.y<91&&hypot(x-64,z+101)<29)area='The Tender'
    else if(hypot(x-GATE.x,z-GATE.z)<88)area='The Sun Vault'
    else if(x<-77&&x>-151&&z>-97&&z<24&&s.p.y<74)area='Saffron Market'
    else if(hypot(x-154,z+202)<43&&s.p.y>43)area='The Orangery'
    else if(x>125&&x<224&&z< -16&&z> -149&&s.p.y<76)area='North Quay'
    else if(z<-236)area='Skyreach'
    else if(x<-80)area='Saffron Falls'
    else if(x>96)area='The High Gardens'
    else if(z<-71)area='The Causeway'
    else if(z>58)area='Ashwood'
    if(area!==this.zone){
      this.zone=area;this.zoneAge=0
      setText($('area'),area)
    }else if($('area').textContent!==area)setText($('area'),area)
    this.compass()
    this.prompts()
    this.enemyBars(enemies)
  }
}
