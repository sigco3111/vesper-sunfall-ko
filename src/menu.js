import {clamp,abs,min,max} from './math.js'
import {VENTS} from './land.js'
import {STORIES,RECORDS} from './journey.js'
import {crest,icon,emblem,gem} from './icons.js'
import {key,$,setText,actionButton} from './hud.js'
import {Atlas} from './atlas.js'
import {padLabels} from './controls.js'

const optionsKey='vesper.sunfall.preferences.v1'
const settings=['Performance','Balanced','High','Ultra']
const skyNames=['Follow journey','Daylight','Moonlight']
const formNames=['Running','Climbing','Flying','Combat']
const focalLengths=[24,35,50,85,18]
const apertures=[0,4,1.8,1.2]
const subjects=['Vesper','Rider','Crown','Shoulder','Tail']
const manual=[
  ['Ride along the old road. Hold sprint and jump near the broken edge to cross the ravine.',
    [['W S','Run / brake & reverse'],['A D','Steer'],['Shift','Sprint'],['Space','Jump'],['C','Drift while turning']]],
  ['Approach a tower or steep cliff, then move forward to engage the claws. Keep climbing to pull over the rim.',
    [['W S','Ascend / descend'],['A D','Traverse a wall'],['Shift','Climb faster'],['Space','Push off'],['3','Launch into flight']]],
  ['Unfold the wings from the ground, midair, or a wall. Release the controls to hover. Change form to land.',
    [['W S','Fly forward / brake'],['A D','Bank and turn'],['Space','Rise'],['C','Dive'],['Shift','Boost'],['Q E','Roll left / right']]],
  ['The third strike sweeps around you. A last-second evade restores your pulse. Enter combat from high above for a shockwave landing.',
    [['J','Strike or left click'],['F','Energy pulse or right click'],['Q','Evade a rush'],['Shift','Charge forward'],['E','Awaken a cleared spire']]]
]
const touchManual=[
  [['Stick','Steer and move'],['Sprint','Hold for speed'],['Jump','Leap a gap'],['Drift','Hold while turning']],
  [['Stick up','Grip and ascend'],['Stick down','Descend'],['Stick across','Traverse a wall'],['Jump','Push off']],
  [['Stick','Fly and turn'],['Rise','Gain altitude'],['Dive','Descend'],['Boost','Fly faster'],['Roll','Bank and evade']],
  [['Strike','Hold to chain attacks'],['Pulse','Hit nearby wardens'],['Evade','Dodge a rush'],['Awaken','Tap near the freed prism']]
]
function guideText(tab,touch,pad){
  const [description,controls]=manual[tab]
  const bindings=pad?controls.map(([k,t])=>[padLabels[k],t.split(' or ')[0]]):touch?touchManual[tab]:controls
  return '<h2>Rider guide</h2><div class="manual-tabs">'+formNames.map((name,i)=>'<button class="'+(tab===i?'selected':'')+'" data-guide="'+i+'">'+emblem(i)+'<span>'+(touch?'':key(pad?padLabels[i+1]:i+1)+' ')+name+'</span></button>').join('')+'</div>'+
  '<p>'+description+'</p><div class="bind-list">'+bindings.map(([k,t])=>'<div><span>'+t+'</span>'+key(k)+'</div>').join('')+'</div>'+
  (pad?'<div class="keyline">Use the D-pad to change form. Aim with the right stick and press it to recenter.</div><div class="keyline">'+key('View')+' Map &nbsp; '+key('L3')+' Controls &nbsp; '+key('Menu')+' Pause</div>':
  touch?'<div class="keyline">Tap a crest to transform. Drag the scene to orbit and pinch to zoom. Tap the objective to see the map.</div>':
  '<div class="keyline">Drag to orbit &nbsp; · &nbsp; Scroll to zoom &nbsp; · &nbsp; '+key('V')+' Recenter</div>'+
  '<div class="keyline">'+key('M')+' Map &nbsp; '+key('P')+' Photo &nbsp; '+key('H')+' HUD &nbsp; '+key('R')+' Return to start</div>')
}
function slider(label,id,val){
  return '<label class="volume-line"><span>'+label+'</span><input type="range" min="0" max="100" value="'+Math.round(val*100)+'" id="'+id+'"><output>'+Math.round(val*100)+'%</output></label>'
}
function toggle(label,id,active){
  return '<button class="toggle" data-page="'+id+'" aria-pressed="'+active+'"><span>'+label+'</span><span>'+(active?'On':'Off')+' <i></i></span></button>'
}

export class Menu {
  constructor(context){
    Object.assign(this,context)
    this.page=''
    this.tab=0
    this.landmark=0
    this.photo=false
    this.auto=false
    this.lastMode=-1
    const dialog=this.dialog=document.createElement('dialog')
    dialog.id='pause'
    dialog.setAttribute('aria-label','Vesper menu')
    dialog.innerHTML=`
    <div class="pause-wrap">
      <div class="title-col">
        <div id="pause-header"><i></i><div><h1>Vesper</h1><span>Mechanical Beast Rider</span></div></div>
        <div class="pause-list">
          <button data-page="resume">Resume <span>Esc</span></button>
          <button data-page="guide">Controls <span>Tab</span></button>
          <button data-page="map">Valley map <span>M</span></button>
          <button data-page="options">Settings</button>
          <button data-page="photo">Photo mode <span>P</span></button>
          <button data-page="return">Return to start <span>R</span></button>
          <button data-page="restart" class="reset">New journey</button>
        </div>
      </div>
      <section id="pane"></section>
      <button class="x" data-page="resume" aria-label="Resume game"></button>
      <div class="menu-base"><span id="current"></span><span id="journey-progress"></span></div>
    </div>`
    document.body.append(dialog)
    dialog.querySelector('.x').innerHTML=icon('close')
    dialog.querySelector('#pause-header i').innerHTML=crest.replaceAll('ear','pause-ear')
    dialog.addEventListener('cancel',ev=>{ev.preventDefault();this.close()})
    dialog.addEventListener('click',e=>{
      const b=e.target.closest('button')
      if(!b)return
      this.audio.event('ui',{})
      if(b.dataset.page)this.choose(b.dataset.page)
      if(b.dataset.guide!==undefined){this.tab=+b.dataset.guide;this.show('guide')}
      if(b.dataset.quality!==undefined){
        this.e.setQuality(+b.dataset.quality);this.remember()
        this.show('options')
      }
      if(b.dataset.track!==undefined)this.track(+b.dataset.track)
    })
    this.photoBar=document.createElement('div')
    this.photoBar.id='photo-bar'
    this.photoBar.hidden=true
    this.photoBar.innerHTML='<div class="photo-sub"><b>Photo mode</b><span></span></div>'+
      '<div class="optics">'+[['lens','Lens'],['focus','Focus'],['aperture','Aperture'],['step','Next frame']].map(([id,label])=>
        '<button data-page="'+id+'"><small>'+label+'</small><strong></strong></button>').join('')+'</div>'+
      '<div class="film-tools"><button data-page="pose-center" aria-label="Reset camera">'+icon('shutter')+'<span>Reset</span></button><button data-page="save" aria-label="Save image">'+icon('download')+'<span>Save image</span></button><button data-page="exit" aria-label="Exit photo mode">'+icon('close')+'<span>Exit</span></button></div>'
    document.body.append(this.photoBar)
    this.photoBar.onclick=event=>{
      const b=event.target.closest('button')
      if(b)this.choose(b.dataset.page)
    }
    addEventListener('fullscreenchange',()=>this.icons())
    this.controls.onPad=(pressed,pad)=>this.navigate(pressed,pad)
    this.controls.onDevice=()=>{
      this.shortcuts()
      if(this.page&&this.controls.pad)this.show(this.page)
    }
    this.restore()
    this.icons()
    this.shortcuts()
    // If focus leaves the game, preserve the encounter and the player's current pose.
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden&&!this.page&&!this.photo&&!this.hud.initial&&!$('boot').classList.contains('fault')){
        this.open('home')
        this.auto=true
      }
    })
  }
  shortcuts(){
    const pad=this.controls.pad
    const hints=pad?['B','L3','View','','']:['Esc','Tab','M','P','R']
    this.dialog.querySelectorAll('.pause-list button span').forEach((el,i)=>setText(el,hints[i]))
    setText(this.photoBar.querySelector('.photo-sub span'),pad?'RS orbit   ·   LT / RT zoom   ·   X hide controls':
      'Drag to orbit   ·   Scroll to zoom   ·   H to hide controls')
    if(this.photo)this.lensInfo()
  }
  navigate(pressed,pad){
    if(!this.paused)return false
    if(this.photo){
      if(pressed(1)||pressed(9))this.closePhoto()
      else if(pressed(0))this.capture()
      else if(pressed(2))this.photoBar.hidden=!this.photoBar.hidden
      else if(pressed(3))this.choose('step')
      else if(pressed(14))this.choose('lens')
      else if(pressed(12))this.choose('focus')
      else if(pressed(15))this.choose('aperture')
      else if(pressed(11))this.choose('pose-center')
      const z=(pad.buttons[6]?.value||0)-(pad.buttons[7]?.value||0)
      if(abs(z)>.1)this.chase.wheel(z*12)
      return true
    }
    if(pressed(9)){this.close();return true}
    if(pressed(8)||pressed(10)){this.handle(pressed(8)?'map':'guide');return true}
    const pane=$('pane'),inside=this.page!=='home'
    if(pressed(1)){
      if(inside){
        const prev=this.page
        this.show('home')
        this.dialog.querySelector('.pause-list [data-page="'+prev+'"]')?.focus()
      }else this.close()
      return true
    }
    const items=[...(inside?pane:this.dialog.querySelector('.pause-list')).querySelectorAll('button,input')]
    if(!items.length)return true
    let i=items.indexOf(document.activeElement)
    if(i<0){i=0;items[i].focus()}
    const item=items[i]
    if(pressed(0)){
      item.click()
      if(this.page&&this.page!=='home'&&inside)
        pane.querySelectorAll('button,input')[i]?.focus()
      return true
    }
    const up=pressed(12),down=pressed(13),left=pressed(14),right=pressed(15)
    const horiz=+!!right-!!left,vert=+!!down-!!up
    if(!horiz&&!vert)return true
    if(horiz&&item.type==='range'){
      item.value=clamp(Number(item.value)+horiz*5,0,100)
      item.dispatchEvent(new Event('input'))
    }else if(!inside&&right)item.click()
    else if(!inside&&left)this.close()
    else{
      let j=i+(horiz||vert)
      if(this.page==='options'){
        if(i<4&&vert>0)j=4
        if(i<4&&vert<0)j=items.length-1
        if(i===4&&vert<0)j=this.e.quality
      }
      items[(j+items.length)%items.length].focus()
    }
    return true
  }
  restore(){
    if(this.test)return
    try{
      const s=JSON.parse(localStorage.getItem(optionsKey))
      if(!s)return
      if(Number.isInteger(s.quality)&&s.quality>=0&&s.quality<4&&s.quality!==this.e.quality)this.e.setQuality(s.quality)
      if(Number.isInteger(s.sky)&&s.sky>=0&&s.sky<skyNames.length)this.e.sky=s.sky
      this.chase.reduced=!!s.reduced
      this.audio.muted=!!s.muted
      if(Number.isFinite(s.level))this.audio.level=clamp(s.level)
      if(Number.isFinite(s.score))this.audio.score=clamp(s.score)
    }catch{}
  }
  remember(){
    if(this.test)return
    const values={quality:this.e.quality,sky:this.e.sky,reduced:this.chase.reduced,muted:this.audio.muted,level:this.audio.level,score:this.audio.score}
    try{localStorage.setItem(optionsKey,JSON.stringify(values))}catch{}
  }
  icons(){
    const sound=document.querySelector('#tools [data-do="sound"]')
    sound.setAttribute('aria-label',this.audio.muted?'Enable sound':'Mute sound')
    sound.querySelector('svg').outerHTML=icon(this.audio.muted?'mute':'volume')
    sound.querySelector('.tooltip').innerHTML=(this.audio.muted?'Enable sound':'Mute sound')+' '+key('B')
    const full=document.querySelector('#tools [data-do="fullscreen"]')
    full.querySelector('svg').outerHTML=icon(document.fullscreenElement?'normal':'fullscreen')
    full.setAttribute('aria-label',document.fullscreenElement?'Exit fullscreen':'Fullscreen')
    full.querySelector('.tooltip').innerHTML=(document.fullscreenElement?'Exit fullscreen':'Fullscreen')+' '+key('T')
  }
  get paused(){return !!(this.page||this.photo)}
  handle(action){
    if(action==='fullscreen'){
      if(!document.fullscreenElement)document.documentElement.requestFullscreen?.().catch(()=>this.hud.showToast('Fullscreen unavailable'))
      else document.exitFullscreen()
      return true
    }
    if(action==='sound'){this.choose('sound');return true}
    if(this.photo){
      if(['photo','pause'].includes(action))this.closePhoto()
      else if(action==='center')this.choose('pose-center')
      else if(action==='hud')this.photoBar.hidden=!this.photoBar.hidden
      else if(action==='enter')this.capture()
      else if(action==='evade')this.choose('lens')
      else if(action==='use')this.choose('focus')
      else if(action==='pulse')this.choose('aperture')
      else if(action==='jump')this.choose('step')
      return true
    }
    if(action==='pause'||action==='guide'||action==='map'){
      if(this.page&&(action==='pause'||this.page===action))this.close()
      else this.open(action==='pause'?'home':action)
      return true
    }
    if(action==='photo'){this.openPhoto();return true}
    if(this.page){
      if(this.page==='guide'&&action.startsWith('form')){this.tab=+action[4];this.show('guide')}
      if(this.page==='map'&&action.startsWith('form')&&action!=='form3')this.track(+action[4])
      if(action==='enter'||action==='jump')this.close()
      return true
    }
    if(action==='hud'){this.hud.visibility(!this.hud.hide);return true}
    return false
  }
  choose(id){
    if(id==='resume'){this.close();return}
    if(id==='photo'){this.openPhoto();return}
    if(id==='save'){this.capture();return}
    if(this.photo&&['lens','focus','aperture','step'].includes(id)){
      if(id==='lens')this.lens=(this.lens+1)%focalLengths.length
      if(id==='focus')this.subject=(this.subject+1)%subjects.length
      if(id==='aperture')this.aperture=(this.aperture+1)%apertures.length
      if(id==='step')this.nextFrame()
      this.lensInfo()
      return
    }
    if(id==='pose-center'){
      this.chase.yaw=this.game.s.yaw;this.chase.pitch=.191;this.chase.zoom=1
      this.lens=this.subject=this.aperture=0
      this.lensInfo()
      return
    }
    if(id==='exit'){this.closePhoto();return}
    if(id==='sound'){
      this.audio.play(this.audio.muted)
      if(!this.audio.muted)this.audio.event('ui',{})
      this.remember();this.icons()
      if(this.page==='options')this.show('options')
      return
    }
    if(id==='reduced'){
      this.chase.reduced=!this.chase.reduced;this.remember();this.show('options');return
    }
    if(id==='sky'){
      const e=this.e
      e.sky=(e.sky+1)%skyNames.length
      e.light(e.sky===2||e.sky===0&&this.game.victory?1:0)
      this.remember()
      setText($('sky-name'),skyNames[e.sky])
      return
    }
    if(id==='return'||id==='clear'){
      this.close()
      if(id==='clear')this.game.clear()
      this.dispatch('return')
      return
    }
    this.show(id)
  }
  open(page){
    this.controls.clear()
    this.audio.pause(true)
    this.tab=this.game.s.form
    this.landmark=this.game.target
    if(!this.dialog.open)this.dialog.showModal()
    this.show(page)
  }
  close(){
    this.page=''
    this.auto=false
    this.controls.clear()
    if(this.dialog.open)this.dialog.close()
    this.audio.pause(false)
    this.e.r.domElement.focus({preventScroll:true})
  }
  openPhoto(){
    if(this.page)this.close()
    this.wasHidden=this.hud.hide
    this.hud.visibility(true)
    this.photo=this.chase.photo=true
    this.lens=this.subject=this.aperture=0
    this.lensInfo()
    this.savedCamera={yaw:this.chase.yaw,pitch:this.chase.pitch,zoom:this.chase.zoom,manual:this.chase.manual}
    this.controls.clear()
    this.audio.pause(true)
    this.photoBar.hidden=false
  }
  lensInfo(){
    const {chase,beast,controls}=this
    chase.focal=focalLengths[this.lens]
    chase.stop=apertures[this.aperture]
    chase.subject=[null,beast.rider.face,beast.head.skull,beast.wings[1].root,beast.tail.nodes[7].b][this.subject]
    const values=[chase.focal+' mm',subjects[this.subject],chase.stop?'f/'+chase.stop:'Off','+ 40 ms']
    const hints=controls.pad?['←','↑','→','Y']:['Q','E','F','Space']
    this.photoBar.querySelectorAll('.optics strong').forEach((el,i)=>{
      el.innerHTML=values[i]+(controls.touched?'':key(hints[i]))
    })
  }
  closePhoto(){
    this.hud.visibility(this.wasHidden)
    this.photo=this.chase.photo=false
    this.e.u.uLens.value.set(0,0)
    this.chase.subject=null
    this.photoBar.hidden=true
    Object.assign(this.chase,this.savedCamera)
    this.controls.clear()
    this.audio.pause(false)
  }
  capture(){
    const canvas=this.e.r.domElement
    this.e.render()
    canvas.toBlob(blob=>{
      if(!blob)return
      const a=document.createElement('a')
      a.href=URL.createObjectURL(blob)
      a.download='Vesper-'+new Date().toISOString().replace(/[.:-]/g,'')+'.png'
      a.click()
      setTimeout(()=>URL.revokeObjectURL(a.href),3000)
    },'image/png')
  }
  track(i){
    this.landmark=i
    if(!this.game.done(i))this.game.pick(i)
    this.show('map')
  }
  show(page){
    this.page=page
    const pane=$('pane')
    for(const b of this.dialog.querySelectorAll('.pause-list button'))b.classList.toggle('selected',b.dataset.page===page)
    setText($('current'),this.hud.zone)
    setText($('journey-progress'),this.game.count+' of 3 spires awakened')
    pane.className=page
    pane.hidden=page==='home'
    pane.innerHTML=''
    if(page==='guide')pane.innerHTML=guideText(this.tab,this.controls.touched,this.controls.pad)
    if(page==='map'){
      if(!this.atlas)this.atlas=new Atlas(this.land)
      pane.innerHTML='<div class="map-body"><canvas id="atlas" aria-label="Map of Sunfall Vale"></canvas><div><h2>Sunfall Vale</h2><p>Awaken all three spires, then fly through the Sun Vault.</p><div id="site-list"></div><div id="record"></div></div></div>'
      const atlas=$('atlas')
      this.atlas.draw(atlas,this.game,this.landmark)
      atlas.onclick=event=>{
        const i=this.atlas.clicked(event,atlas)
        if(i!=null&&(i>=0||this.game.count===3))this.track(i)
      }
      for(let i=0;i<3;i++){
        const site=VENTS[i],done=this.game.done(i)
        const label=done?icon('check'):gem
        const value=done?'Awake':Math.round(this.game.s.p.distanceTo(this.game.nodes[i]))+' m'
        $('site-list').insertAdjacentHTML('beforeend','<button data-track="'+i+'" class="'+(i===this.landmark?'selected ':'')+(done?'complete':'')+'">'+label+'<span>'+site.name+'</span><span>'+value+'</span></button>')
      }
      const id=this.landmark
      const list=$('site-list')
      if(this.game.count===3)list.insertAdjacentHTML('beforeend','<button data-track="-1" class="'+(id<0?'selected':'')+'">'+gem+'<span>Sun Vault</span><span>'+Math.round(this.game.s.p.distanceTo(this.game.gate))+' m</span></button>')
      list.insertAdjacentHTML('beforeend','<div class="logs">Recordings &nbsp; '+((this.game.heard&1)+(this.game.heard>>1))+' / 2</div>')
      for(const [j,entry] of RECORDS.entries()){
        const done=!!(this.game.heard&(1<<j))
        const symbol=done?icon('check'):'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3" fill="currentColor"/></svg>'
        const label=done?'Heard':Math.round(this.game.s.p.distanceTo(this.game.memories[j]))+' m'
        list.insertAdjacentHTML('beforeend','<button data-track="'+(j+3)+'" class="'+(id===3+j?'selected ':'')+(done?'complete':'')+'">'+symbol+'<span>'+entry.name+'</span><span>'+label+'</span></button>')
      }
      let info=id<0?(this.game.victory?'Journey complete. Explore freely or start a new journey.':'The ring is open. Fly through its center to finish the journey.'):
        id>=3?(this.game.heard&(1<<(id-3))?RECORDS[id-3].log:'Find the recording '+RECORDS[id-3].location+' and slow down to listen.'):
        this.game.done(id)?STORIES[id][1]:
        'Tracking '+VENTS[id].name+'. Defeat its wardens and press E near the prism.'
      setText($('record'),this.controls.touched?info.replace('press E','tap Awaken'):this.controls.pad?info.replace('press E','press RB'):info)
    }
    if(page==='options'){
      pane.innerHTML='<h2>Settings</h2><div class="pref-label">Visual quality</div><div id="quality">'+settings.map((n,i)=>'<button data-quality="'+i+'" class="'+(this.e.quality===i?'selected':'')+'">'+n+'</button>').join('')+
      '</div>'+toggle('Reduced camera motion','reduced',this.chase.reduced)+toggle('Sound','sound',!this.audio.muted)+slider('Master volume','master',this.audio.level)+slider('Music','music',this.audio.score)+
      '<button class="toggle" data-page="sky"><span>Sky</span><span><span id="sky-name">'+skyNames[this.e.sky]+'</span>'+icon('arrow')+'</span></button>'+
      '<p class="footnote">Follow journey brings nightfall when you cross the Sun Vault. Spires and recordings save on this device.</p>'
      if(this.game.saveUnavailable)pane.querySelector('.footnote').textContent='Browser storage is unavailable. Your spires stay awake until you close or reload this page.'
      for(const [node,name] of [['master','level'],['music','score']]){
        $(node).oninput=ev=>{
          const amount=+ev.target.value
          setText(ev.target.nextElementSibling,amount+'%')
          this.audio[name]=amount/100
          this.audio.apply();this.remember()
        }
      }
    }
    if(page==='restart'){
      pane.innerHTML='<h2>New journey</h2><p>Starting over resets all three spires, revives their wardens and clears both recordings. Your saved progress will be replaced.</p><div class="dialog-actions"><button data-page="home">Cancel</button><button class="confirm" data-page="clear">Start over '+icon('arrow')+'</button></div>'
    }
    pane.scrollTop=0
    if(this.controls.pad){
      const focus=page==='home'?this.dialog.querySelector('.pause-list button'):pane.querySelector('.selected')||pane.querySelector('button')
      focus?.focus({preventScroll:true})
    }
  }
}
