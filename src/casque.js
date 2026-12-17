import {v,PI,TAU,HALF,abs,sqrt,min,max,mix,sin,cos,smooth} from './math.js'
import {paint,metal,glow,tint,shade} from './forge.js'
import {cut,veil} from './tailor.js'
import {boot,leather,midnight,dusk} from './textiles.js'
import {slate,iron,raven,voided,teal,aged,shell,brass,gold,copper,steel,chrome,wire,aqua,cyan,pin} from './alloy.js'

const lens=metal(0x275059,.114,.622)
const ceramic=paint(0x234657,.417,.324)
const bone=paint(0xb6ac90,.49,.39)
const bevel=metal(0xf0b565,.253,.71)
const umber=metal(0x603318,.3)
const gasket=paint(0x12161a,.147,.58)
const ember=paint(0xa53217,.237,.448)
const sapphire=glow(0x42c0ca,1.53)
const glass=(u,t,r=0)=>{
  const a=(u-.5)*2.493
  const x=sin(a),c=cos(a),k=x*x
  const rim=.0151*sin(PI*(t+.015))
  const y=.019+.121*t+(.052-.034*t)*k-.009*(1.-t)*cos(x*6.4)
  return v(x*(.143+rim*.54+r),y,-.033-c*(.169+rim+r))
}
const line=(g,count,point,r,p,n=7)=>{
  const points=[]
  for(let i=0;i<=count;i++)points.push(point(i/count).toArray())
  g.cable(points,r,p,n,false)
}
function visor(g){
  // A continuous polarised face shield under a weather seal. Its lit
  // markings sit in the glass and turn with the curvature of the lens.
  cut(g,58,14,(u,t)=>glass(u,t),lens,19)
  line(g,46,u=>glass(u,1),.0116,voided,10)
  line(g,46,u=>glass(u,1.054,.007),.0062,brass,8)
  line(g,54,u=>glass(u,-.01),.0077,gasket,10)
  line(g,54,u=>glass(u,-.013,.0052),.0036,bevel)
  line(g,46,u=>glass(u,.967,.008),.0021,steel)
  for(const s of [-1,1]){
    const u=(1+s)*.5
    line(g,12,t=>glass(u,t,.002),.0113,raven)
    line(g,12,t=>glass(.5+.491*s,t,.008),.0037,copper)
    // The opaque bell protects the rim over each cheek.
    g.fin([[-.132,.054],[-.085,.077],[-.041,.062],[-.018,-.008],[-.044,-.019],[-.074,-.004]],s*.119,.042,ceramic,.008)
    g.fin([[-.124,.049],[-.081,.064],[-.061,.046],[-.074,.018],[-.091,.025]],s*.141,.006,iron,.002)
    for(let i=0;i<3;i++)
      g.rod([s*.145,.046-i*.008,-.107+i*.008],[s*.145,.044-i*.008,-.079+i*.004],.0021,gasket,6)
    g.rod([s*.136,.007,-.056],[s*.142,.019,-.043],.0038,steel,7)
  }
}
function transducer(g,s){
  g.at([s*.143,.07,-.015],[0,s*HALF,0],()=>{
    g.turn([[-.029,.051],[-.022,.059],[-.003,.066],[.011,.063],[.016,.057]],gasket,32)
    g.turn([[.003,.065],[.011,.065],[.018,.061],[.022,.05]],slate,40)
    g.ring(0,0,.009,.066,.061,.0034,brass,44)
    g.ring(0,0,.019,.056,.045,.0072,bone,46)
    g.turn([[.019,.051],[.022,.048],[.023,.044]],voided,36)
    g.ring(0,0,.024,.044,.033,.0063,brass,46)
    g.ring(0,0,.026,.033,.031,.005,steel,42)
    g.ring(0,0,.026,.029,.024,.005,sapphire,42)
    g.turn([[.02,.023],[.03,.023],[.031,.018]],iron,32)
    g.turn([[.029,.017],[.033,.015]],raven,21)
    g.orb(0,0,.032,.011,.011,.004,cyan,22,7)
    for(let i=0;i<10;i++){
      const a=i*TAU/10
      g.at([0,0,0],[0,0,a],()=>{
        g.rod([.05,0,.022],[.05,0,.024],.0034,voided,7)
        g.rod([.05,0,.023],[.05,0,.0245],.0018,chrome,6)
        g.box(.037,0,.028,.0044,.003,.0012,i===0?gold:umber)
      })
    }
    g.ring(0,0,.029,.049,.041,.0034,copper,27,[-.86,.563])
    g.ring(0,0,.03,.047,.044,.0035,gold,27,[-.7,.21])
  })
}

function dome(u,t,pad=0){
  const a=TAU*(u-.5),s=sin(a),c=cos(a)
  const rise=.998*t*HALF,h=cos(rise)
  const nose=smooth(-.023,.957,c)
  const opening=.113+.02*nose-.043*smooth(.44,.946,-c)
  const r=h*(.152+.0053*cos(a*2.)+.012*sin(PI*t)+pad)
  return v(s*r,opening+(.263+pad-opening)*sin(rise)+.017*s*s*h*h*h,
    .006-(.169+.048*nose+pad)*c*h+.011*t)
}
function canopy(g){
  cut(g,80,16,dome,ceramic)
  // Two enamelled temple plates and a copper hairline under the ridge.
  for(const s of [-1,1]){
    const p=(u,t,pad=.0032)=>dome(.5+s*(.029+(.296+.041*t)*u+.016*t),.061+t*(.742-.423*u)+.034*u,pad)
    cut(g,29,9,p,(u,t)=>tint(slate,ceramic,t),0,s>0)
    line(g,18,u=>p(u,.01,.0041),.0028,brass)
    line(g,24,u=>p(u,.991,.0034),.0024,gasket)
    for(const low of [.04,.23,.48,.73]){
      const loc=p(low,.119,.0052)
      const axis=dome(.5+s*(.03+.295*low),.11,.023).sub(loc).normalize()
      g.rod(loc,loc.clone().addScaledVector(axis,.0031),.00383,iron,8)
    }
    line(g,22,t=>dome(.5+.027*s,t*.863,.0036),.00229,bevel)
    line(g,21,t=>dome(.5+.018*s,t*.831,.0031),.00182,wire)
    line(g,10,t=>dome(.5+s*.384,.227+t*.4,.004),.0032,brass)
    line(g,13,t=>dome(.5+s*.403,.13+t*.48,.0021),.0029,iron)
  }
  // Narrow multi-piece spine sitting proud of the crown.
  g.loft([[-.224,0,.145,.018,.008],[-.164,0,.209,.034,.018],[-.036,0,.256,.031,.016],
    [.057,0,.255,.031,.016],[.124,0,.218,.035,.019],[.183,0,.139,.043,.018]],raven)
  g.loft([[-.22,0,.151,.005,.009],[-.155,0,.224,.019,.01],[-.067,0,.257,.014,.011],
    [.024,0,.265,.009,.007],[.118,0,.23,.017,.012],[.184,0,.144,.012,.009]],bevel)
  for(const s of [-1,1]){
    g.fin([[-.107,.143],[-.053,.172],[.044,.179],[.106,.151],[.182,.089],[.153,.031],[.079,.004],[-.024,.008],[-.051,.051],[-.041,.113]],s*.117,.059,slate,.011)
    g.fin([[-.103,.145],[-.046,.159],[.035,.166],[.119,.125],[.045,.123],[-.023,.135],[-.061,.117]],s*.148,.012,aged,.0036)
    g.fin([[-.094,.14],[-.052,.151],[.017,.157],[-.016,.147],[-.066,.133]],s*.155,.004,ember)
    g.fin([[.031,.122],[.108,.122],[.166,.089],[.132,.066],[.037,.078]],s*.145,.014,gasket,.005)
    for(let i=0;i<6;i++){
      const z=.042+.016*i
      g.rod([s*.151,.082-i*.002,z],[s*.15,.114-i*i*.001,z+.014],.0043,iron,7)
      g.rod([s*.153,.082-i*.002,z],[s*.154,.087-i*.002,z+.002],.0031,i===2?sapphire:gold,6)
    }
    g.at([s*.139,.112,.116],[.282,-s*.426,-.05*s],()=>{
      g.fin([[-.104,-.066],[.009,-.08],[.055,-.017],[.018,-.016],[.002,-.046],[-.074,-.037]],0,.016,raven,.004)
    })
    pin(g,s*.154,.13,.054,s,.0048,iron)
  }
}
export function helmet(g){
  // A recessed liner leaves the forward aperture clear for the visor.
  g.orb(0,.072,.015,.13,.135,.136,midnight,32,18)
  g.loft([[-.132,0,.093,.086,.068,.63],[-.079,0,.061,.124,.127,.52],[.023,0,.069,.139,.132,.55],[.116,0,.076,.103,.107,.52],[.161,0,.066,.067,.059,.57]],gasket)
  visor(g)
  canopy(g)
  for(const s of [-1,1]){
    transducer(g,s)
    g.rod([s*.084,.099,.126],[s*.058,.057,.156],.008,brass,8)
    g.fin([[.096,.064],[.151,.085],[.186,.053],[.164,.024],[.082,.011]],s*.067,.049,iron,.006)
  }
  g.loft([[.125,0,.081,.114,.097],[.161,0,.077,.085,.078],[.181,0,.086,.056,.047]],raven)
  g.panel([[-.086,.143],[-.051,.099],[0,.067],[.051,.099],[.086,.143],[.036,.113],[0,.093],[-.038,.111]],.181,.008,brass,.003)
  g.box(0,.128,.179,.074,.022,.018,voided,.005)
  g.box(0,.128,.191,.043,.007,.006,cyan,.002)
  for(let i=0;i<3;i++)g.box(0,.062-i*.01,.181-i*.003,.062-i*.014,.004,.005,iron)
  veil(g)
}
