import {PI,HALF,sin,cos,mix,smooth,max} from './math.js'
import {shell,aged,slate,raven,voided,iron,steel,chrome,brass,gold,copper,aqua,cyan,bearing,lens} from './alloy.js'
import {flightPin} from './remiges.js'

const spans=[1.63,1.48,1.43], counts=[5,5,6]

function spar(g,index,L){
  const r=[.102,.089,.076][index]
  g.rod([0,0,0],[L,0,0],r,raven,10,r*.86)
  for(const d of [-1,1]){
    g.rod([.051,0,d*r*.81],[L-.039,0,d*r*.71],r*.44,d>0?brass:iron,7)
    g.rod([.158,d*r*.79,0],[L-.111,d*r*.79,0],r*.29,steel,8)
  }
  g.vane([[.1,-r*.51],[.271,-r*1.86],[L-.48,-r*1.645],[L-.05,-r*.242],[L-.321,r*.77],[.383,r*.9]],r*.575,.095,index===1?slate:aged,.027)
  g.vane([[.15,-r*.81],[.321,-r*1.52],[L*.61,-r*1.442],[L*.758,-r*.489],[.342,r*.44]],r+.028,.039,index===1?brass:shell,.012)
  g.rod([.31,r+.046,-r*.823],[L*.58,r+.043,-r*.74],.013,cyan,6)
  for(let i=0;i<4;i++) {
    const a=.187+i*.244
    g.rod([a,0,0],[a+.052,0,0],r*1.18,i===2?gold:slate,8)
  }
  for(let x of [0,L]) {
    g.rod([x,-r*1.36,0],[x,r*1.36,0],r*1.49,slate,12,r*1.49,.018)
    g.rod([x,r*1.207,0],[x,r*1.484,0],r*1.22,brass,14)
    g.rod([x,r*1.444,0],[x,r*1.527,0],r*.894,voided,12)
    g.at([x,r*1.527,0],[-HALF,0,0],()=>{
      g.ring(0,0,.035*r,.694*r,.518*r,.107*r,iron,23)
      g.ring(0,0,.054*r,.516*r,.427*r,.076*r,chrome,23)
      lens(g,.061*r,.426*r,.134*r)
      for(let i=0;i<3;i++){
        const a=PI*.667*i
        g.ring(0,0,r*.084,r*.862,r*.777,.071*r,cyan,8,[a+.122,a+1.721])
      }
    })
    g.rod([x,-r*1.482,0],[x,-r*1.285,0],r*1.14,iron,10)
    g.at([x,-r*1.482,0],[HALF,0,0],()=>{
      g.rod([0,0,-.139*r],[0,0,.114*r],.946*r,voided,18)
      g.ring(0,0,.084*r,.888*r,.697*r,.131*r,brass,22)
      g.ring(0,0,.124*r,.631*r,.562*r,.111*r,aqua,19)
      g.rod([0,0,.086*r],[0,0,.193*r],r*.493,slate,9,.416*r)
      g.rod([0,0,.18*r],[0,0,.249*r],r*.282,steel,6)
      g.rod([0,0,.24*r],[0,0,.254*r],r*.147,raven,6)
    })
    g.rod([x,-r*.925,0],[x,-r*.685,0],r*1.544,brass,14)
    g.rod([x,r*.71,0],[x,r*.861,0],r*1.543,iron,14)
    for(let i=0;i<6;i++){
      g.at([x,0,0],[0,i*PI/3,0],()=>{
        g.box(0,.048*r,1.45*r,.288*r,1.285*r,.166*r,voided)
        g.box(0,.47*r,1.55*r,.212*r,.25*r,.064*r,i===0?gold:chrome)
        g.rod([0,1.421*r,1.031*r],[0,1.542*r,1.031*r],.106*r,raven,6)
      })
    }
  }
}

export function wings(r,trunk) {
  return [-1,1].map(s=>{
    const root=r.bone(trunk,[s*.633,.386,-1.001])
    root.scale.x=s
    r.bind(root,g=>{
      g.rod([-.219,-.097,0],[.098,0,0],.121,copper,12)
      g.box(.023,0,0,.251,.259,.3,slate,.041)
      bearing(g,.133,0,0,.115,1,0)
    })
    const arms=[],pins=[]
    let last=root
    for(let i=0;i<3;i++){
      const arm=r.bone(last,[i?spans[i-1]:0,0,0],g=>spar(g,i,spans[i]))
      for(let j=0;j<counts[i];j++)pins.push(flightPin(r,arm,i,j,counts[i],spans[i]))
      arms.push(arm)
      last=arm
    }
    const hook=r.bone(last,[spans[2],0,0],g=>{
      g.vane([[-.168,0],[.091,-.137],[.285,-.099],[.602,.108],[.206,.077]],0,.106,brass,.025)
      g.vane([[.201,-.139],[.507,-.066],[1.031,.338],[.729,.227],[.334,.06]],0,.058,shell,.015)
      g.vane([[.207,-.077],[.537,.035],[.884,.252],[.594,.132]],.034,.01,aqua)
      g.rod([.122,-.089,-.069],[.473,-.113,.009],.033,iron,7,.022)
    })
    return {root,s,arms,pins,hook}
  })
}

export function poseWings(all,time,fly,climb,fight,turn,attack,beat,run,sweep,cushion=0,dive=0){
  // The gearbox already eases into and out of travel. A small phase shift
  // leads with the shoulder, then the elbow, then each bank of vanes.
  // u + k*u*(1-u) has no dead zone at either end. Factor out (1-u)
  // analytically, so reversing the deployment cannot divide by zero.
  const open=(start,flight,claw,armor,k=0)=>{
    const ground=(claw-start)*climb+(armor-start)*fight
    return start+ground*(1.-k*fly)+(flight-start)*fly*(1.+k*(1.-fly))
  }
  const release=.352,spread=.032,fan=-.246
  for(const {root,s,arms,pins,hook} of all) {
    const wave=sin(time*2.49)*.058+sin(time*1.38)*.044+beat
    const lift=mix(wave,max(-.035,wave*.514)+.113,cushion)
    root.position.x=s*open(.624,.591,.747,.779)
    root.position.y=open(.385,.304,.253,.238)
    root.rotation.x=climb*.184+fight*.027
    // Delayed folding at each double hinge keeps the three spars in separate planes.
    arms[0].rotation.set(0,open(-1.562,.219,-1.14,-1.287+attack*.298,release),
      open(.044+run*.042,.324+lift-s*turn*(.125-.106*cushion),.103,.139-attack*.091,release),'YZX')
    arms[1].rotation.set(0,open(3.073,-.577,2.393,2.709-attack*.586,spread),
      open(.033,-.322+cos(time*2.49)*.096,.068,.132,spread),'YZX')
    arms[2].rotation.set(0,open(-3.108,-.325,-.046,-2.556+attack*.662,-.112),
      open(-.051,-.269+sin(time*2.49-1.)*.116+.083*cushion,-.226+run*.026,.512-attack*.116,-.112),'YZX')
    arms[1].position.y=open(.082,.0,.029,.09)
    arms[2].position.y=open(-.196,.0,.032,.115)
    // Fold against the slipstream when cutting past a wall. The outer spar
    // takes up the remaining angle while the sleeve stack pulls in.
    const fold=(sweep?.[s>0?1:0]||0)*smooth(.04,.88,fly)
    arms[0].rotation.y-=fold*1.307
    arms[0].rotation.z+=fold*.27
    arms[1].rotation.y+=fold*.133
    arms[2].rotation.y+=fold*.507
    arms[2].rotation.z+=fold*.305
    hook.rotation.y=open(.117,.237,-.373,.106)
    hook.rotation.x=open(1.02,.07,1.379,.831)
    for(const {base,slide,tip,index:i,t,j} of pins){
      const reverse=i===1
      let yaw=reverse?-3.033:-.022
      const outYaw=i===0?-1.769+t*.023:i===1?-1.173+t*.113:-.719+t*.655
      const clawYaw=i===0?-.164:reverse?-.827+t*.725:.803-t*.822
      const armorYaw=i===0?-.197+t*.314:reverse?-2.713+t*.283:-.116+t*.318
      const travel=-.233-t*.467
      // The outer leaves cross neutral just after their spar. A rising
      // wing vents pressure, while the opposite wing closes the slots.
      const span=(i+t)/3
      const pitch=.053*sin(time*2.49-.71-1.396*span)-.048*wave
      const feather=(pitch+span*s*turn*.099-.033*dive)*(1.-.721*cushion)
      const trim=pitch+.043*(1.-2.*span)+.053*dive
      const offset=.015*sin(time*1.629-span*2.)*(1.-attack)
      const brace=i===0?-.311-.396*t:i===1?-.417-t*.35:-.828+t*.852
      base.rotation.set(open((reverse?-1.:1.)*1.227,.073-.1*t+trim,.936,(reverse?-1.:1.)*1.137,fan),
        open(yaw,outYaw,clawYaw,armorYaw,fan),open(.13-t*.168,-.176-.088*i+.075*t+feather,-.21-.49*t,brace+offset,fan),'YZX')
      base.position.y=open(-.069+.031*j,.0036*j,-.033+.019*j,-.078+.032*j,travel)
      let extra=i===0?.586+.105*t:i===1?.747-.079*t:.676+.068*t
      extra*=1.-fold*.656
      slide.position.x=open(.051,extra,.249+.114*t,.198+.104*t+.203*attack,travel)
      tip.position.x=open(.027,extra*1.009,.149+.13*t,.127+.177*t+attack*.299,travel-.254)
    }
  }
}
