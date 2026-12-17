import {clamp,abs,min,max} from './math.js'
import {VENTS} from './land.js'
import {STORIES,RECORDS} from './journey.js'
import {crest,icon,emblem,gem} from './icons.js'
import {key,$,setText,actionButton} from './hud.js'
import {Atlas} from './atlas.js'
import {padLabels} from './controls.js'

const optionsKey='vesper.sunfall.preferences.v1'
const settings=['성능','균형','높음','최고']
const skyNames=['여정에 따름','낮','밤']
const formNames=['질주','등반','비행','전투']
const focalLengths=[24,35,50,85,18]
const apertures=[0,4,1.8,1.2]
const subjects=['베스퍼','기수','머리','어깨','꼬리']
const manual=[
  ['오래된 길을 따라 달리세요. 전력 질주를 유지하다 끊어진 길 끝에서 점프해 협곡을 건너세요.',
    [['W S','달리기 / 제동·후진'],['A D','방향 조절'],['Shift','전력 질주'],['Space','점프'],['C','방향을 틀며 드리프트']]],
  ['탑이나 가파른 절벽 앞에서 전진하면 발톱으로 벽을 붙잡습니다. 계속 오르면 벽 끝을 넘어갑니다.',
    [['W S','오르기 / 내려가기'],['A D','벽에서 가로 이동'],['Shift','빠르게 오르기'],['Space','벽을 차고 뛰기'],['3','날아오르기']]],
  ['지상·공중·벽에서 날개를 펼 수 있습니다. 조작을 멈추면 제자리 비행을 하고, 형태를 바꾸면 착지합니다.',
    [['W S','앞으로 비행 / 제동'],['A D','몸을 기울여 선회'],['Space','상승'],['C','급강하'],['Shift','가속'],['Q E','좌우로 회전']]],
  ['세 번째 타격은 주위를 휩씁니다. 공격 직전에 회피하면 충격파가 충전됩니다. 높은 곳에서 전투 형태로 바꾸면 착지할 때 충격파가 퍼집니다.',
    [['J','타격 (또는 마우스 왼쪽 버튼)'],['F','충격파 (또는 마우스 오른쪽 버튼)'],['Q','돌진 피하기'],['Shift','앞으로 돌진'],['E','수호자를 물리친 첨탑 깨우기']]]
]
const touchManual=[
  [['스틱','방향 조절 및 이동'],['전력 질주','누르고 있으면 가속'],['점프','틈 뛰어넘기'],['드리프트','방향을 틀 때 누르기']],
  [['스틱 위로','벽을 붙잡고 오르기'],['스틱 아래로','내려가기'],['스틱 좌우로','벽에서 가로 이동'],['점프','벽을 차고 뛰기']],
  [['스틱','비행과 선회'],['상승','고도 높이기'],['급강하','내려가기'],['가속','더 빠르게 비행'],['회전','몸을 기울여 회피']],
  [['타격','길게 눌러 연속 공격'],['충격파','주변 수호자 공격'],['회피','돌진 피하기'],['깨우기','봉인이 풀린 프리즘 가까이서 탭']]
]
function guideText(tab,touch,pad){
  const [description,controls]=manual[tab]
  const bindings=pad?controls.map(([k,t])=>[padLabels[k],t.split(' (또는 ')[0]]):touch?touchManual[tab]:controls
  return '<h2>기수의 조작법</h2><div class="manual-tabs">'+formNames.map((name,i)=>'<button class="'+(tab===i?'selected':'')+'" data-guide="'+i+'">'+emblem(i)+'<span>'+(touch?'':key(pad?padLabels[i+1]:i+1)+' ')+name+'</span></button>').join('')+'</div>'+
  '<p>'+description+'</p><div class="bind-list">'+bindings.map(([k,t])=>'<div><span>'+t+'</span>'+key(k)+'</div>').join('')+'</div>'+
  (pad?'<div class="keyline">방향패드로 형태를 바꾸세요. 오른쪽 스틱으로 시점을 움직이고, 스틱을 눌러 시점을 중앙에 맞추세요.</div><div class="keyline">'+key('View')+' 지도 &nbsp; '+key('L3')+' 조작법 &nbsp; '+key('Menu')+' 일시 정지</div>':
  touch?'<div class="keyline">아이콘을 탭하면 형태가 바뀝니다. 화면을 끌어 시점을 돌리고 두 손가락을 오므리거나 벌려 확대·축소하세요. 목표를 탭하면 지도가 열립니다.</div>':
  '<div class="keyline">드래그로 시점 회전 &nbsp; · &nbsp; 스크롤로 확대·축소 &nbsp; · &nbsp; '+key('V')+' 시점 초기화</div>'+
  '<div class="keyline">'+key('M')+' 지도 &nbsp; '+key('P')+' 사진 모드 &nbsp; '+key('H')+' HUD 켜기/끄기 &nbsp; '+key('R')+' 시작 지점으로</div>')
}
function slider(label,id,val){
  return '<label class="volume-line"><span>'+label+'</span><input type="range" min="0" max="100" value="'+Math.round(val*100)+'" id="'+id+'"><output>'+Math.round(val*100)+'%</output></label>'
}
function toggle(label,id,active){
  return '<button class="toggle" data-page="'+id+'" aria-pressed="'+active+'"><span>'+label+'</span><span>'+(active?'켜짐':'꺼짐')+' <i></i></span></button>'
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
    dialog.setAttribute('aria-label','베스퍼 메뉴')
    dialog.innerHTML=`
    <div class="pause-wrap">
      <div class="title-col">
        <div id="pause-header"><i></i><div><h1>베스퍼</h1><span>기계수의 기수</span></div></div>
        <div class="pause-list">
          <button data-page="resume">계속하기 <span>Esc</span></button>
          <button data-page="guide">조작법 <span>Tab</span></button>
          <button data-page="map">계곡 지도 <span>M</span></button>
          <button data-page="options">설정</button>
          <button data-page="photo">사진 모드 <span>P</span></button>
          <button data-page="return">시작 지점으로 <span>R</span></button>
          <button data-page="restart" class="reset">새 여정</button>
        </div>
      </div>
      <section id="pane"></section>
      <button class="x" data-page="resume" aria-label="게임 계속하기"></button>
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
    this.photoBar.innerHTML='<div class="photo-sub"><b>사진 모드</b><span></span></div>'+
      '<div class="optics">'+[['lens','렌즈'],['focus','초점'],['aperture','조리개'],['step','다음 프레임']].map(([id,label])=>
        '<button data-page="'+id+'"><small>'+label+'</small><strong></strong></button>').join('')+'</div>'+
      '<div class="film-tools"><button data-page="pose-center" aria-label="시점 초기화">'+icon('shutter')+'<span>초기화</span></button><button data-page="save" aria-label="이미지 저장">'+icon('download')+'<span>이미지 저장</span></button><button data-page="exit" aria-label="사진 모드 닫기">'+icon('close')+'<span>닫기</span></button></div>'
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
    setText(this.photoBar.querySelector('.photo-sub span'),pad?'오른쪽 스틱: 회전 · LT / RT: 확대·축소 · X: UI 숨기기':
      '드래그: 회전 · 스크롤: 확대·축소 · H: UI 숨기기')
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
    sound.setAttribute('aria-label',this.audio.muted?'소리 켜기':'소리 끄기')
    sound.querySelector('svg').outerHTML=icon(this.audio.muted?'mute':'volume')
    sound.querySelector('.tooltip').innerHTML=(this.audio.muted?'소리 켜기':'소리 끄기')+' '+key('B')
    const full=document.querySelector('#tools [data-do="fullscreen"]')
    full.querySelector('svg').outerHTML=icon(document.fullscreenElement?'normal':'fullscreen')
    full.setAttribute('aria-label',document.fullscreenElement?'전체 화면 종료':'전체 화면')
    full.querySelector('.tooltip').innerHTML=(document.fullscreenElement?'전체 화면 종료':'전체 화면')+' '+key('T')
  }
  get paused(){return !!(this.page||this.photo)}
  handle(action){
    if(action==='fullscreen'){
      if(!document.fullscreenElement)document.documentElement.requestFullscreen?.().catch(()=>this.hud.showToast('전체 화면을 사용할 수 없습니다'))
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
    const values=[chase.focal+' mm',subjects[this.subject],chase.stop?'f/'+chase.stop:'꺼짐','+ 40 ms']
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
    setText($('journey-progress'),this.game.count+' / 3개 첨탑 활성화')
    pane.className=page
    pane.hidden=page==='home'
    pane.innerHTML=''
    if(page==='guide')pane.innerHTML=guideText(this.tab,this.controls.touched,this.controls.pad)
    if(page==='map'){
      if(!this.atlas)this.atlas=new Atlas(this.land)
      pane.innerHTML='<div class="map-body"><canvas id="atlas" aria-label="선폴 계곡 지도"></canvas><div><h2>선폴 계곡</h2><p>첨탑 세 곳을 모두 깨우고 태양의 성소를 통과하세요.</p><div id="site-list"></div><div id="record"></div></div></div>'
      const atlas=$('atlas')
      this.atlas.draw(atlas,this.game,this.landmark)
      atlas.onclick=event=>{
        const i=this.atlas.clicked(event,atlas)
        if(i!=null&&(i>=0||this.game.count===3))this.track(i)
      }
      for(let i=0;i<3;i++){
        const site=VENTS[i],done=this.game.done(i)
        const label=done?icon('check'):gem
        const value=done?'활성화':Math.round(this.game.s.p.distanceTo(this.game.nodes[i]))+' m'
        $('site-list').insertAdjacentHTML('beforeend','<button data-track="'+i+'" class="'+(i===this.landmark?'selected ':'')+(done?'complete':'')+'">'+label+'<span>'+site.koName+'</span><span>'+value+'</span></button>')
      }
      const id=this.landmark
      const list=$('site-list')
      if(this.game.count===3)list.insertAdjacentHTML('beforeend','<button data-track="-1" class="'+(id<0?'selected':'')+'">'+gem+'<span>태양의 성소</span><span>'+Math.round(this.game.s.p.distanceTo(this.game.gate))+' m</span></button>')
      list.insertAdjacentHTML('beforeend','<div class="logs">녹음 기록 &nbsp; '+((this.game.heard&1)+(this.game.heard>>1))+' / 2</div>')
      for(const [j,entry] of RECORDS.entries()){
        const done=!!(this.game.heard&(1<<j))
        const symbol=done?icon('check'):'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3" fill="currentColor"/></svg>'
        const label=done?'청취 완료':Math.round(this.game.s.p.distanceTo(this.game.memories[j]))+' m'
        list.insertAdjacentHTML('beforeend','<button data-track="'+(j+3)+'" class="'+(id===3+j?'selected ':'')+(done?'complete':'')+'">'+symbol+'<span>'+entry.koName+'</span><span>'+label+'</span></button>')
      }
      let info=id<0?(this.game.victory?'여정을 마쳤습니다. 자유롭게 탐험하거나 새 여정을 시작하세요.':'고리가 열렸습니다. 중앙을 날아 통과하면 여정이 끝납니다.'):
        id>=3?(this.game.heard&(1<<(id-3))?RECORDS[id-3].log:RECORDS[id-3].location+'에 있는 기록 근처에서 속도를 줄여 들어 보세요.'):
        this.game.done(id)?STORIES[id][1]:
        VENTS[id].koName+' 추적 중. 수호자들을 물리치고 프리즘 앞에서 E를 누르세요.'
      setText($('record'),this.controls.touched?info.replace('E를 누르세요','깨우기 버튼을 탭하세요'):this.controls.pad?info.replace('E를 누르세요','RB를 누르세요'):info)
    }
    if(page==='options'){
      pane.innerHTML='<h2>설정</h2><div class="pref-label">그래픽 품질</div><div id="quality">'+settings.map((n,i)=>'<button data-quality="'+i+'" class="'+(this.e.quality===i?'selected':'')+'">'+n+'</button>').join('')+
      '</div>'+toggle('카메라 흔들림 줄이기','reduced',this.chase.reduced)+toggle('소리','sound',!this.audio.muted)+slider('전체 음량','master',this.audio.level)+slider('음악','music',this.audio.score)+
      '<button class="toggle" data-page="sky"><span>하늘</span><span><span id="sky-name">'+skyNames[this.e.sky]+'</span>'+icon('arrow')+'</span></button>'+
      '<p class="footnote">‘여정에 따름’에서는 태양의 성소를 통과하면 밤이 됩니다. 첨탑과 녹음 기록은 이 기기에 저장됩니다.</p>'
      if(this.game.saveUnavailable)pane.querySelector('.footnote').textContent='브라우저에 저장할 수 없습니다. 이 페이지를 닫거나 새로고침하면 첨탑 상태가 초기화됩니다.'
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
      pane.innerHTML='<h2>새 여정</h2><p>다시 시작하면 첨탑 세 곳이 초기화되고 수호자들이 되살아나며 녹음 기록 두 개가 지워집니다. 기존 저장 진행도를 덮어씁니다.</p><div class="dialog-actions"><button data-page="home">취소</button><button class="confirm" data-page="clear">다시 시작 '+icon('arrow')+'</button></div>'
    }
    pane.scrollTop=0
    if(this.controls.pad){
      const focus=page==='home'?this.dialog.querySelector('.pause-list button'):pane.querySelector('.selected')||pane.querySelector('button')
      focus?.focus({preventScroll:true})
    }
  }
}
