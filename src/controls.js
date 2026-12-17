import {clamp,abs,max,min,hypot} from './math.js'

const allCodes=new Set(('KeyW KeyS KeyA KeyD KeyQ KeyE KeyF KeyJ KeyK KeyL KeyC KeyR KeyH KeyP KeyV KeyB KeyM KeyT KeyI KeyG KeyX KeyZ Space ShiftLeft ShiftRight ArrowUp ArrowDown ArrowLeft ArrowRight Digit1 Digit2 Digit3 Digit4 Numpad1 Numpad2 Numpad3 Numpad4 Escape Tab Enter Slash Backquote').split(' '))
const map={
  Digit1:'form0',Digit2:'form1',Digit3:'form2',Digit4:'form3',Numpad1:'form0',Numpad2:'form1',Numpad3:'form2',Numpad4:'form3',
  KeyJ:'strike',KeyK:'pulse',KeyF:'pulse',KeyE:'use',KeyQ:'evade',KeyX:'evade',
  Space:'jump',KeyH:'hud',KeyR:'return',KeyV:'center',KeyP:'photo',KeyM:'map',
  Escape:'pause',Tab:'guide',Slash:'guide',KeyI:'guide',KeyB:'sound',KeyT:'fullscreen',Enter:'enter'
}
const norm=a=>abs(a)<.159?0:Math.sign(a)*clamp((abs(a)-.159)/.841)
const actions=['jump',null,'strike','pulse','evade','use','center',null,'map','pause','guide','center','form2','form0','form1','form3']
export const padLabels={WASD:'LS',W:'LS ↑','A D':'LS ↔','W S':'LS ↕',Shift:'RT',Space:'A',C:'B',Tab:'L3',E:'RB',Q:'LB','Q E':'LB RB',F:'Y',J:'X',1:'↓',2:'←',3:'↑',4:'→'}

export class Controls {
  constructor(canvas,dispatch,wake,cam,state){
    this.canvas=canvas;this.dispatch=dispatch
    this.wake=wake
    this.keys=new Set()
    this.tap={};this.padButtons=[]
    this.stick={x:0,y:0}
    this.pointers=new Map()
    this.pad=false
    this.touched=matchMedia('(pointer:coarse)').matches
    this.cam=cam
    this.state=state
    this.idle=()=>state.speed<.986
    addEventListener('keydown',e=>{
      if(document.getElementById('boot').classList.contains('fault'))return
      if(e.altKey||e.ctrlKey||e.metaKey)return
      const code=e.code
      if(!allCodes.has(code))return
      if(code==='Tab'&&document.querySelector('dialog[open]'))return
      if(e.target instanceof HTMLInputElement&&e.target.type==='range'&&code.startsWith('Arrow'))return
      if(e.target instanceof HTMLButtonElement&&(code==='Enter'||code==='Space')&&document.querySelector('dialog[open]'))return
      e.preventDefault()
      if(e.code!=='Escape')this.device('keyboard')
      wake()
      this.keys.add(code)
      if(!e.repeat){
        let action=map[code]
        if(['KeyA','KeyD','ArrowLeft','ArrowRight'].includes(code)){
          const t=performance.now()
          if(this.tap[code]&&t-this.tap[code]<265)action=code==='KeyA'||code==='ArrowLeft'?'leftRoll':'rightRoll'
          this.tap[code]=t
        }
        if(action)dispatch(action)
      }
    })
    addEventListener('keyup',e=>this.keys.delete(e.code))
    addEventListener('blur',()=>this.clear())
    addEventListener('pointerdown',e=>{
      wake()
      this.device(e.pointerType==='touch'?'touch':'keyboard')
    },{capture:true})
    canvas.addEventListener('pointerdown',e=>{
      canvas.focus({preventScroll:true})
      canvas.setPointerCapture(e.pointerId)
      if(e.button===1){dispatch('center');return}
      this.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,dx:0,dy:0,button:e.button})
    })
    canvas.addEventListener('pointermove',e=>{
      let p=this.pointers.get(e.pointerId)
      if(!p)return
      if(e.pointerType==='touch'&&this.pointers.size===2){
        const q=[...this.pointers.values()].find(q=>q!==p)
        const before=hypot(q.x-p.x,q.y-p.y)
        const after=hypot(q.x-e.clientX,q.y-e.clientY)
        if(before>10&&after>10)cam.wheel(Math.log(before/after)*1230)
        p.x=e.clientX;p.y=e.clientY;p.moved=q.moved=true
        return
      }
      const x=e.clientX-p.x,y=e.clientY-p.y
      p.dx+=x;p.dy+=y;p.x=e.clientX;p.y=e.clientY
      if(!p.moved)p.moved=hypot(p.dx,p.dy)>3.7
      if(p.moved)cam.drag(x,y,this.idle())
    })
    canvas.addEventListener('pointerup',e=>{
      let p=this.pointers.get(e.pointerId)
      if(!p)return
      if(!p.moved&&e.pointerType!=='touch')dispatch(p.button===2?'pulse':'strike')
      this.pointers.delete(e.pointerId)
    })
    canvas.addEventListener('pointercancel',e=>this.pointers.delete(e.pointerId))
    canvas.addEventListener('contextmenu',e=>e.preventDefault())
    canvas.addEventListener('wheel',e=>{e.preventDefault();cam.wheel(e.deltaY)},{passive:false})
    if(this.touched)document.body.classList.add('touch')
  }
  device(kind){
    const pad=kind==='pad',touch=kind==='touch'
    if(pad===this.pad&&touch===this.touched)return
    this.pad=pad
    this.touched=touch
    document.body.classList.toggle('touch',touch)
    document.body.classList.toggle('pad',pad)
    this.onDevice?.()
  }
  gamepad(){
    if(this.blocked||document.hidden||!document.hasFocus())return
    try{
      const pads=navigator.getGamepads?.()
      if(!pads)return
      let pad=pads[this.padIndex]
      for(const other of pads){
        if(!other?.connected)continue
        if(!pad?.connected||other.buttons.some(b=>b.pressed))pad=other
      }
      if(pad?.connected){this.padIndex=pad.index;return pad}
    }catch{this.blocked=true}
  }
  clear(){
    this.keys.clear()
    this.pointers.clear()
    this.tap={}
    this.stick.x=this.stick.y=0
    if(this.thumb)this.thumb.style.transform=''
    document.querySelectorAll('#touch-actions .held').forEach(el=>el.classList.remove('held'))
  }
  bindStick(el){
    const thumb=this.thumb=el.firstElementChild
    const roll=e=>{
      const r=el.getBoundingClientRect()
      const x=e.clientX-(r.left+r.width*.5),y=e.clientY-(r.top+r.height*.5)
      const scale=1/max(1,hypot(x,y)/(r.width*.371))
      thumb.style.transform='translate('+x*scale+'px,'+y*scale+'px)'
      this.stick.x=norm(x*scale/(r.width*.371))
      this.stick.y=-norm(y*scale/(r.height*.371))
    }
    el.onpointerdown=event=>{el.setPointerCapture(event.pointerId);roll(event)}
    el.onpointermove=event=>{if(el.hasPointerCapture(event.pointerId))roll(event)}
    el.onlostpointercapture=()=>{thumb.style.transform='';this.stick.x=this.stick.y=0}
  }
  bindHold(el,key,action){
    el.onpointerdown=event=>{
      event.preventDefault()
      el.setPointerCapture(event.pointerId)
      this.keys.add(key)
      if(action)this.dispatch(action)
      el.classList.add('held')
    }
    el.onlostpointercapture=()=>{this.keys.delete(key);el.classList.remove('held')}
  }
  read(){
    const has=(...keys)=>keys.some(k=>this.keys.has(k))
    const input={
      drive:clamp(+has('KeyW','ArrowUp')-has('KeyS','ArrowDown')+this.stick.y,-1,1),
      steer:clamp(+has('KeyD','ArrowRight')-has('KeyA','ArrowLeft')+this.stick.x,-1,1),
      boost:has('ShiftLeft','ShiftRight'),up:has('Space'),dive:has('KeyC','KeyZ'),lookX:0,lookY:0,attack:has('KeyJ')
    }
    const pad=this.gamepad()
    if(pad){
      const buttons=pad.buttons.map(b=>b.pressed)
      const pressed=i=>buttons[i]&&!this.padButtons[i]
      if(buttons.some((_,i)=>pressed(i))||pad.axes.slice(0,4).some(a=>abs(a)>.28)){
        if(!this.pad)this.wake()
        this.device('pad')
      }
      input.lookX=-norm(pad.axes[2]||0)
      input.lookY=norm(pad.axes[3]||0)
      if(this.pad&&this.onPad?.(pressed,pad)){
        this.padButtons=buttons
        return input
      }
      input.drive=clamp(input.drive-norm(pad.axes[1]||0),-1,1)
      input.steer=clamp(input.steer+norm(pad.axes[0]||0),-1,1)
      input.boost||=!!buttons[7];input.up||=!!buttons[0];input.dive||=!!buttons[1]
      input.attack||=!!buttons[2]
      buttons.forEach((_,i)=>{if(pressed(i)&&actions[i])this.dispatch(actions[i])})
      this.padButtons=buttons
    }else if(this.pad&&!document.hidden&&document.hasFocus()){
      this.padButtons=[]
      this.device('keyboard')
    }
    return input
  }
}
