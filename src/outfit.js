import {v,PI,HALF,TAU,abs,min,max,sin,cos,sqrt,clamp,mix,smooth} from './math.js'
import {shade,tint,paint,metal} from './forge.js'
import {cut,collar} from './tailor.js'
import {boot,leather,leatherEdge,suede,midnight,dusk,grey,red,verm,wine,woven} from './textiles.js'
import {shell,aged,slate,iron,raven,steel,copper,chrome,teal,gold,brass,umber,wire,cyan,aqua,voided,enamel,hose,pin} from './alloy.js'

const cotton=paint(0x343942,.087,.66)
const enamelDark=paint(0x22323b,.391,.331)
const warmSteel=metal(0x978977,.37,.68)
const square=x=>x*x
const fall=x=>Math.exp(-x*x)
const wrinkle=x=>.0068*sin(TAU*x)-.0072*fall(sin(PI*x+.23)/.513)
const both=[-1,1]
function trim(g,point,w,color,n=20){
  const line=[]
  for(let j=0;j<=n;j++)line.push(point(j/n))
  g.cable(line,w,color,6,false)
}

// Tapered sleeve with pressure creases where the cloth is restrained by the
// armband and the crook of the elbow. Positive z runs down the arm.
function cloth(u,t,extra=0){
  const a=TAU*u
  const z=-.021+.38*t
  const sling=.15*sin(2.*a+2.42*t)+.227*cos(a-2.31*t)
  const stretch=sin(t*PI)*(.72+.28*cos(a))+.38
  const folds=wrinkle(t*6.3+sling)*stretch
  const waist=fall((t-.536)*12.4)
  const r=mix(.105,.076,t)+.0127*sin(t*PI)+folds-.012*waist+extra
  return v(sin(a)*(r+.002),-cos(a)*r,z)
}
function pauldron(g,s){
  const plate=(u,t,pad=0)=>{
    const a=3.23*(u-.5)
    const r=.119+.025*sin(PI*(.19+.764*t))-.054*square(max(0,1.-t*2.47))+pad
    const z=-.093+.235*t+.028*sin(a*1.451)*t-.023*abs(sin(a))*t
    return v(-s*r*cos(a),r*sin(a)*.996,z)
  }
  g.orb(-s*.005,0,.018,.12,.126,.121,midnight,20,14)
  cut(g,36,13,plate,(u,t)=>t<.13?iron:t>.919?slate:aged,0,s>0)
  for(const t of [.044,.962])trim(g,u=>plate(u,t),.0072,t<.1?slate:brass,28)
  for(const u of [0,1]){
    trim(g,t=>plate(u,t),.0084,iron,15)
    trim(g,t=>plate(u,t,.005),.0027,gold,17)
  }
  // Recessed dark enamel carries the same split chevron as the saddle.
  cut(g,29,7,(u,t)=>plate(.101+.798*u,.213+.591*t+.101*abs(u-.5),.0048),enamelDark,0,s>0)
  for(const side of both){
    cut(g,11,4,(u,t)=>plate(.5+side*(u*.317+.018),.511+.088*t-.212*u+.059*sin(PI*u),.0067),brass,0,(side*s)>0)
    cut(g,11,3,(u,t)=>plate(.5+side*(u*.24+.018),.669+.051*t-.133*u,.007),side===s?steel:enamel,0,(side*s)>0)
    for(const t of [.34,.731]){
      const loc=plate(.5+side*.354,t,.005)
      g.rod(loc,plate(.5+side*.354,t,.009),.0091,warmSteel,7)
      g.rod(plate(.5+side*.354,t,.009),plate(.5+side*.354,t,.0093),.0046,wire,6)
    }
  }
}
export function sleeve(g,s){
  cut(g,39,51,cloth,(u,t)=>tint(midnight,dusk,.578+.236*cos(TAU*u-5.*t)),15,false)
  trim(g,t=>cloth(.25,t,.002),.0021,boot,36)
  trim(g,t=>cloth(.75,t,.002),.0021,boot,36)
  g.orb(0,0,.33,.087,.084,.083,midnight,17,10)
  g.rod([0,0,.163],[0,0,.207],.11,leather,26,.103)
  g.ring(0,0,.168,.111,.105,.006,boot,28)
  g.ring(0,0,.203,.105,.099,.006,suede,28)
  g.rod([0,0,.248],[0,0,.267],.101,raven,25,.097)
  for(let j=-1;j<2;j++){
    const a=j*.238
    g.rod([-s*.105*cos(a),.105*sin(a),.187],[-s*.109*cos(a),.109*sin(a),.187],.0072,j===0?brass:copper,6)
  }
  pauldron(g,s)
}

const trunk=(u,t,pad=0)=>{
  const a=TAU*(u-.5),s=sin(a),c=cos(a)
  const y=.069+.583*t
  const fold=wrinkle((t+.113)*6.34+.294*sin(a*2.04+4.11*t)+.264*sin(a*3.-2.61*t))
  const compression=fold*(.391+.418*abs(s)+.185*sin(5.*t))
  const taper=smooth(.831,1,t)
  const width=.162+.096*smooth(.088,.842,t)-.137*taper
  const depth=.134+.039*sin(.917*PI*t)-.049*taper
  return v(s*(width+compression+pad),y,-.023*t-c*(depth+pad+compression))
}

function belt(g){
  // Underbelt, detachable closures and the small stitched field cases.
  const band=(u,t,pad=0)=>{
    const a=(u-.5)*TAU
    return v((.216-.026*t+pad)*sin(a),.043+.131*t+.013*sin(a*2.097+.834),.018-(.173-.017*t+pad)*cos(a))
  }
  cut(g,51,7,band,boot)
  cut(g,51,5,(u,t)=>band(u,.178+.612*t,.011),leather)
  for(const h of [.04,.206,.78,.95])trim(g,u=>band(u,h,h>.1&&h<.8?.01:0),.0031,h<.3?boot:suede,42)
  for(let i=0;i<9;i++){
    const u=(i+.5)/9
    trim(g,t=>band(u,t,.012),.0097,leatherEdge,7)
    g.rod(band(u,.46,.018),band(u,.46,.023),.007,brass,7)
  }
  g.box(0,.108,.194,.098,.07,.029,warmSteel,.009)
  g.box(0,.108,.212,.068,.052,.016,brass,.005)
  g.box(0,.109,.219,.054,.028,.008,voided)
  g.rod([0,.115,.222],[0,.075,.231],.006,leatherEdge,7)
  for(const side of both){
    g.at([side*.129,.099,.159],[.028,side*.433,-.06*side],()=>{
      g.box(0,0,0,.097,.134,.052,boot,.018)
      g.box(0,.001,.019,.092,.118,.045,side>0?boot:leatherEdge,.013)
      g.loft([[.013,0,.052,.048,.021],[.036,0,.048,.049,.024],[.053,0,.032,.046,.032]],leather)
      g.box(0,.016,.053,.031,.078,.013,suede,.003)
      g.box(0,.01,.061,.024,.07,.013,leatherEdge,.003)
      for(const j of both){
        g.beam([j*.041,.012,.042],[j*.041,-.045,.04],.003,.004,leather)
        g.rod([j*.036,.036,.051],[j*.036,.036,.055],.0043,warmSteel,7)
        g.rod([j*.017,-.001,.055],[j*.017,-.023,.057],.0037,brass,6)
      }
      g.rod([-.019,-.021,.057],[.019,-.021,.057],.004,gold,6)
      g.rod([-.019,-.005,.064],[.019,-.005,.064],.004,brass,6)
      g.rod([0,.043,.068],[0,.043,.071],.0081,brass,8)
      g.rod([0,.043,.071],[0,.043,.072],.0041,wire,6)
    })
  }
}

function compass(g){
  g.at([0,.371,.199],[-.07,0,0],()=>{
    g.turn([[-.039,.077],[-.029,.107],[.013,.102],[.02,.089]],leatherEdge,31)
    g.ring(0,0,.013,.101,.081,.018,warmSteel,39)
    g.ring(0,0,.019,.091,.081,.014,brass,36)
    g.turn([[.008,.083],[.026,.077]],voided,30)
    g.ring(0,0,.027,.067,.059,.011,iron,36)
    g.ring(0,0,.023,.077,.074,.004,wire,37)
    g.ring(0,0,.03,.051,.038,.011,slate,35)
    g.orb(0,0,.026,.037,.037,.017,teal,26,14)
    g.orb(0,0,.039,.023,.023,.008,aqua,26,13)
    g.ring(0,0,.034,.045,.039,.007,copper,29)
    for(let i=0;i<16;i++)g.at([0,0,0],[0,0,i*TAU/16],()=>{
      g.box(.065,0,.034,i%4?.011:.021,.0031,.006,i%4?brass:gold)
      if(i%2===0){
        g.rod([.096,0,.018],[.096,0,.024],.0056,iron,7)
        g.rod([.096,0,.024],[.096,0,.0245],.003,voided,6)
      }
      if(i%4===0){
        g.panel([[.049,0],[.071,-.009],[.087,0],[.071,.009]],.035,.006,i===4?enamel:steel)
      }
    })
  })
}
function jerkin(g){
  // Back pad with two tool rails and split webbing feeding into the belt.
  g.loft([[.034,0,.368,.176,.161,.34],[.147,0,.366,.157,.164,.323],
    [.175,0,.362,.141,.151,.42],[.179,0,.371,.124,.132,.38]],boot)
  g.panel([[-.126,.492],[-.087,.542],[.087,.542],[.126,.492],[.136,.353],[.091,.241],[0,.207],[-.091,.241],[-.136,.353]],.176,.018,enamelDark,.012)
  g.panel([[-.094,.449],[-.095,.516],[.095,.516],[.094,.449],[.065,.315],[0,.251],[-.065,.315]],.188,.011,leatherEdge,.009)
  for(const s of both){
    // Broad straps run over the padded shoulders and into the front clips.
    const loop=(u,t,offset=0)=>{
      const a=t*PI, A=sin(a)
      return v(s*(.074+.106*A+.056*(u-.5)),.194+.382*A+.044*t,-.023+(.205-.092*A+offset)*cos(a))
    }
    cut(g,5,21,loop,leather,0,s<0)
    for(const u of [.084,.916])trim(g,t=>loop(u,t,.003),.0041,boot,24)
    for(const u of [.172,.828])trim(g,t=>loop(u,t,.0041),.0016,suede,24)
    g.rod([s*.152,.546,.107],[s*.083,.414,.212],.0169,raven,11)
    g.rod([s*.135,.52,.137],[s*.117,.49,.158],.0192,warmSteel,10)
    g.rod([s*.115,.456,.18],[s*.083,.414,.212],.0121,brass,11)
    g.rod([s*.118,.493,.16],[s*.068,.432,.211],.0041,gold,7)
    g.panel([[s*.041,.277],[s*.146,.344],[s*.149,.374],[s*.077,.334]],.187,.02,iron,.007)
    g.panel([[s*.04,.274],[s*.121,.33],[s*.079,.291],[s*.051,.268]],.201,.007,brass)
    g.panel([[s*.007,.219],[s*.011,.238],[s*.111,.285],[s*.088,.255]],.194,.014,brass,.006)
    g.rod([s*.138,.314,.14],[s*.138,.461,.131],.0289,iron,13,.0244)
    g.rod([s*.14,.336,.145],[s*.14,.424,.135],.0284,leather,12)
    g.rod([s*.14,.411,.136],[s*.14,.423,.134],.0293,copper,12)
    g.rod([s*.14,.441,.131],[s*.14,.459,.13],.0283,steel,14)
    hose(g,[s*.14,.314,.149],[s*.145,.189,.16],[s*.028,.241,.212],[s*.048,.167,.178],.0096,wire,9)
    g.rod([s*.057,.191,.187],[s*.048,.165,.178],.0162,brass,11)
    for(const sign of both){
      // Front ribbing. Several cuts catch the light as the chest turns.
      g.beam([s*.16,.506,-.151+sign*.01],[s*.045,.347,-.218+sign*.01],.036,.018,leatherEdge)
    }
    g.beam([s*.111,.437,-.182],[s*.051,.36,-.223],.047,.019,brass)
    g.beam([s*.132,.43,-.19],[s*.091,.456,-.187],.026,.017,warmSteel)
    g.rod([s*.163,.519,-.143],[s*.046,.34,-.223],.0074,brass,8)
    g.rod([s*.038,.358,-.226],[s*.116,.426,-.186],.005,steel,8)
  }
  compass(g)
  g.loft([[-.208,0,.347,.062,.068],[-.184,0,.36,.134,.143],[-.104,0,.382,.18,.147,.46]],enamelDark)
  g.ring(0,.355,-.225,.055,.042,.019,warmSteel,28)
  g.rod([0,.355,-.233],[0,.355,-.197],.043,raven,29)
  g.ring(0,.355,-.237,.04,.031,.012,brass,31)
  g.rod([0,.355,-.242],[0,.355,-.229],.023,cyan,21)
  for(let i=0;i<3;i++){
    const y=.264+i*.017
    g.rod([-.041,y,-.194],[.041,y,-.194],.0052,i===1?copper:slate,7)
  }
}
export function tunic(g){
  g.orb(0,.019,.027,.199,.146,.181,midnight,26,14)
  cut(g,52,42,trunk,(u,t)=>tint(dusk,midnight,.264+.175*cos(3.*TAU*u)),15)
  for(const s of both){
    const seam=(t,k)=>trunk(.5+s*(.232+.031*sin(t*PI)+k),t,.0021)
    for(const b of [-1,1])trim(g,t=>seam(t,b*.006),.0039,b===1?boot:midnight,33)
    for(let j=0;j<3;j++){
      const y=.231+j*.032
      g.rod([s*.129,y,.108],[s*.119,y+.021,.162],.012,copper,7)
    }
  }
  belt(g)
  jerkin(g)
  collar(g)
}

// Attached to a knee pivot. The curved seam runs from the leather guard to
// the hip. Both ends stay under the neighbouring layer as the pelvis moves.
export function breeches(g,s){
  const point=(u,t,extra=0)=>{
    const a=TAU*u
    const w=sin(PI*t)
    const crease=wrinkle(6.11*t+.31*sin(2*a+5.*t)+.16*cos(3.*a-4.*t))
    const r=.096+.036*smooth(.0,.649,t)-.058*smooth(.863,1,t)+.023*w+crease+extra
    return v(s*(.047*w)+sin(a)*r,-cos(a)*r*.91,.025+.629*t)
  }
  cut(g,37,42,point,(u,t)=>shade(midnight,.939+.12*sin(TAU*u+1.46*t)),15,false)
  for(const u of [.5+s*.212,.5+s*.264]){
    trim(g,t=>point(u,t,.003),.0031,u>.5?leatherEdge:cotton,31)
  }
  for(const h of [.227,.775]){
    cut(g,31,3,(u,t)=>point(u,h+.071*t,.011),leatherEdge,0,false)
    trim(g,u=>point(u,h,.01),.0043,boot,29)
    trim(g,u=>point(u,h+.071,.011),.0031,suede,29)
  }
  const u=.5-s*.237
  const snap=point(u,.812,.0144)
  const end=snap.clone().add(v(s*.01,0,0))
  g.rod(snap,end,.0175,brass,11)
  g.rod(end,end.clone().add(v(s*.002,0,0)),.0091,steel,7)
  g.rod([0,0,.043],[0,0,.097],.116,boot,18,.122)
  g.rod([0,0,.071],[0,0,.082],.123,copper,17)
}

export function saddle(g){
  for(let s of both){
    const rail=t=>v(s*(.228+.058*t),.494+.028*t-.027*sin(PI*t),-.347+.773*t)
    trim(g,rail,.032,leatherEdge,21)
    trim(g,t=>rail(t).add(v(s*.021,.024,0)),.0046,suede,21)
    for(const t of [.057,.372,.864,.946]){
      const at=rail(t).add(v(s*.001,0,-.014))
      g.rod(at,at.clone().add(v(0,0,.024)),.038,t<.12?brass:boot,11)
    }
    g.fin([[.08,.486],[.41,.569],[.56,.497],[.421,.278],[.114,.243],[-.031,.355]],s*.327,.079,leatherEdge,.028)
    g.fin([[.08,.461],[.37,.532],[.515,.477],[.421,.349],[.123,.331]],s*.374,.014,leather,.007)
    g.rod([s*.365,.419,.186],[s*.385,.421,.186],.031,brass,11)
    g.rod([s*.385,.421,.186],[s*.389,.421,.186],.0165,iron,9)
    g.beam([s*.341,.531,.387],[s*.388,.259,.311],.065,.026,boot)
    g.rod([s*.351,.499,.372],[s*.401,.279,.314],.0037,suede,6)
  }
  // The tool roll rides just behind the cantle.
  const y=.553,z=.472
  g.loft([[z-.118,0,y-.032,.196,.064],[z-.061,0,y-.021,.26,.092],[z+.081,0,y-.021,.265,.086],[z+.151,0,y-.042,.231,.036]],boot)
  g.rod([-.274,y,z],[.274,y,z],.086,leather,26)
  g.rod([-.263,y-.001,z],[.263,y-.001,z],.09,leatherEdge,29)
  for(let s of both){
    g.rod([s*.139,y,z],[s*.192,y,z],.098,boot,26)
    g.rod([s*.15,y,z],[s*.157,y,z],.1,suede,23)
    g.rod([s*.255,y,z],[s*.268,y,z],.095,boot,23)
    g.rod([s*.273,y,z],[s*.278,y,z],.063,leatherEdge,18)
    g.rod([s*.278,y,z],[s*.283,y,z],.049,leather,16)
    g.rod([s*.283,y,z],[s*.286,y,z],.037,boot,14)
    g.rod([s*.286,y,z],[s*.296,y,z],.0211,brass,13)
    g.box(s*.164,y+.042,z+.082,.063,.051,.023,brass,.007)
    g.box(s*.164,y+.042,z+.096,.045,.037,.013,leatherEdge,.004)
    g.rod([s*.164,y+.042,z+.101],[s*.164,y+.042,z+.107],.0084,gold,7)
  }
}
