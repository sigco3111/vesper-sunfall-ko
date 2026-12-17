import { v,PI,sin,cos,mix,clamp,max,basis,damp } from './math.js'
import { shell,white,aged,slate,raven,voided,iron,steel,chrome,brass,gold,copper,umber,teal,enamel,ember,aqua,core,cyan,wire,bearing,hose,pin } from './alloy.js'

import {boot,leather,leatherEdge,suede,midnight,dusk,grey,red,verm,wine,woven} from './textiles.js'
import {saddle,breeches,tunic,sleeve} from './outfit.js'
import {helmet} from './casque.js'

// Each glove stays on its own handlebar. The wrist is the end constraint
// for the two rigid links of the arm, so there is no slip on hard turns.
function glove(g,s){
  g.at([s*.301,.699,-.612],[-.019,s*.159,s*.207],()=>{
    g.rod([-.078,0,0],[.078,0,0],.024,wire,12)
    g.rod([s*.069,0,0],[s*.084,0,0],.032,copper,12)
    g.rod([s*.083,0,0],[s*.092,0,0],.024,iron,8,.018)
    g.rod([s*.092,0,0],[s*.094,0,0],.009,aqua,8)
    g.loft([[-.024,0,.029,.058,.027],[.014,0,.035,.066,.034],[.051,s*.004,.026,.053,.037],[.079,s*.006,.019,.038,.032]],boot)
    g.loft([[-.018,0,.052,.052,.012],[.009,0,.062,.061,.013],[.049,s*.004,.056,.042,.013]],leather)
    for(let i=0;i<4;i++){
      const x=s*(-.0435+i*.029)
      const u=i===3?.88:1.
      g.rod([x,.043,.012],[x,.024,-.033*u],.0178,boot,8,.0154)
      g.rod([x,.026,-.031*u],[x,-.013,-.043*u],.0157,midnight,8,.0144)
      g.rod([x,-.009,-.043*u],[x,-.035,-.016],.0144,boot,8,.012)
      g.rod([x,-.035,-.016],[x,-.031,.006],.0116,leather,7)
      g.rod([x,.047,.006],[x,.036,-.023],.0152,i===0?brass:iron,7,.012)
      g.rod([x,.051,.014],[x,.063,.011],.0091,copper,7)
    }
    g.rod([-s*.041,.029,.039],[-s*.061,-.009,.013],.023,leather,9,.02)
    g.rod([-s*.061,-.009,.013],[-s*.051,-.033,-.013],.02,boot,9,.016)
    g.rod([-s*.051,-.033,-.013],[-s*.04,-.028,-.028],.016,midnight,8,.013)
    g.beam([s*.045,.068,.021],[-s*.043,.068,.023],.012,.007,brass)
    g.rod([0,.068,.027],[0,.078,.029],.011,slate,8)
    g.rod([0,.078,.029],[0,.079,.029],.006,cyan,8)
  })
}
function bootstraps(g,a,b,s){
  g.rod(a,b,.085,boot,10,.074)
  g.orb(...a,.102,.103,.106,midnight,10,7)
  g.orb(...b,.082,.085,.099,boot,9,6)
  g.rod(a,[s*.497,-.121,-.17],.097,leatherEdge,14,.081)
  for(let i=0;i<5;i++){
    const t=(i+.62)/5.31
    let x=mix(a[0],b[0],t),y=mix(a[1],b[1],t),z=mix(a[2],b[2],t)
    g.rod([x,y,z],[x+s*.009,y-.029,z+.013],.102-i*.0032,i===1?copper:boot,16)
    g.rod([x,y-.004,z],[x+s*.002,y-.012,z+.006],.105-i*.0032,i===3?gold:suede,18)
    g.rod([x+s*.086,y-.012,z],[x+s*(.111-i*.0033),y-.012,z],.016,steel,8)
  }
  g.fin([[-.39,.217],[-.322,.219],[-.162,-.134],[-.27,-.053]],s*.469,.068,iron,.014)
}
function harness(r,trunk){
  r.bind(trunk,g=>{
    saddle(g)
    g.loft([[-.546,0,.396,.221,.083],[-.401,0,.416,.269,.126],[-.24,0,.405,.241,.061],[.123,0,.4,.293,.095],[.425,0,.444,.315,.129],[.522,0,.47,.251,.125]],boot)
    g.loft([[-.456,0,.486,.219,.061],[-.171,0,.447,.221,.055],[.216,0,.461,.265,.067],[.501,0,.523,.28,.076]],leather)
    for(let s of [-1,1]){
      // Saddle, stirrups and the rider's legs
      g.orb(s*.447,.221,-.319,.094,.113,.101,iron,12,7)
      g.fin([[-.39,.27],[-.338,.326],[-.226,.232],[-.28,.121],[-.371,.152]],s*.527,.037,brass,.011)
      bootstraps(g,[s*.426,.19,-.286],[s*.538,-.223,-.124],s)
      g.loft([[-.368,s*.545,-.268,.069,.041],[-.268,s*.54,-.253,.083,.063],[-.089,s*.533,-.231,.078,.086],[-.018,s*.53,-.231,.063,.068]],boot)
      g.loft([[-.387,s*.548,-.292,.044,.024],[-.298,s*.546,-.302,.094,.028],[-.14,s*.539,-.294,.089,.026],[-.026,s*.531,-.303,.073,.026]],leatherEdge)
      g.loft([[-.374,s*.551,-.251,.047,.031],[-.319,s*.549,-.251,.083,.041],[-.282,s*.541,-.258,.086,.043]],iron)
      g.fin([[-.289,-.243],[-.219,-.186],[-.12,-.149],[-.037,-.216],[-.046,-.269],[-.263,-.289]],s*.609,.028,leather,.007)
      g.beam([s*.427,-.343,-.217],[s*.656,-.343,-.217],.04,.103,iron)
      g.rod([s*.448,-.328,-.254],[s*.658,-.328,-.254],.012,brass,8)
      g.beam([s*.65,-.335,-.224],[s*.658,-.114,-.129],.037,.039,copper)
      g.rod([s*.651,-.309,-.211],[s*.65,-.14,-.14],.014,brass,8)
      g.rod([s*.647,-.132,-.14],[s*.69,-.132,-.14],.032,iron,12)
      pin(g,s*.682,-.132,-.14,s,.019)
      g.beam([s*.667,-.129,-.141],[s*.44,.317,.185],.036,.042,leatherEdge)
      g.rod([s*.678,-.129,-.123],[s*.451,.311,.199],.0046,brass,7)
      g.rod([s*.23,.42,-.397],[s*.291,.649,-.615],.035,brass,8)
      g.rod([s*.209,.679,-.596],[s*.373,.713,-.625],.031,wire,8)
      glove(g,s)
      hose(g,[s*.304,.66,-.614],[s*.379,.477,-.926],[s*.25,.43,-1.084],[s*.235,.483,-1.47],.021,leather)
    }
  })
}

function arm(r,trunk,s){
  const upper=r.bone(trunk,[0,0,0],g=>sleeve(g,s))
  const lower=r.bone(trunk,[0,0,0],g=>{
    g.rod([0,0,0],[0,0,.322],.076,leather,12,.047)
    g.rod([0,0,.053],[0,0,.239],.087,raven,11,.057,.007)
    g.rod([0,0,.096],[0,0,.122],.084,copper,11)
    g.rod([0,0,.217],[0,0,.245],.069,brass,11)
    g.loft([[.053,0,.042,.048,.03],[.139,0,.059,.061,.037],[.276,0,.041,.034,.027]],aged)
    g.rod([0,.093,.113],[0,.081,.2],.011,brass,6)
    g.rod([0,0,.239],[0,0,.271],.063,boot,11,.055)
    g.rod([0,0,.267],[0,0,.278],.058,copper,11)
    g.rod([0,0,.274],[0,0,.303],.053,midnight,11,.046)
    for(let i=0;i<3;i++)g.rod([-.017,.094-i*.003,.127+i*.024],[.017,.094-i*.003,.127+i*.024],.0056,slate,5)
  })
  const leg=r.bone(trunk,[s*.426,.199,-.298],g=>breeches(g,s))
  return {s,upper,lower,leg}
}
function scarf(r,body,index){
  const nodes=[]
  const end=index?21:25
  const g=r.g,old=g.joint
  // The two woven ribbons are attached vertex rows, so there are no cracks at a fold.
  for(let i=0;i<=end;i++){
    const b=r.bone(body)
    nodes.push(b)
    g.joint=b.idInRig
    const u=i/end, width=(index?.079:.131)*(1.-u*.24)*(.38+.62*Math.min(1,u*5.71))
    let first=g.count
    for(let j=0;j<=8;j++){
      let x=(j-4)/4,dy=.021*cos(j*1.55+u*5.)
      const c=((j===1||j===7)&&(i>end-8||i%6===3))||i===end-3&&j%2===1?woven:(j===0||j===8?wine:j%3===0?verm:red)
      g.vertex(v(width*x,dy,i===end?(.123*absNum(x)-.042):0),v(.48*sin(j*1.57+u*5.),1,0).normalize(),c,32+j/8,u)
      if(i&&j){
        let p=first+j
        g.index.push(p-10,p-1,p,p-10,p,p-9)
      }
    }
  }
  g.joint=old
  return {nodes,index}
}
const absNum=Math.abs
export function rider(r,trunk){
  harness(r,trunk)
  const body=r.bone(trunk,[0,.575,.071],tunic)
  const face=r.bone(body,[0,.719,-.055],helmet)
  const arms=[arm(r,trunk,-1),arm(r,trunk,1)]
  const tails=[scarf(r,body,0),scarf(r,body,1)]
  return {body,face,arms,tails}
}
export function poseRider({body,face,arms,tails},time,run,turn,fly,climb,fight,cycle,attack,impact,boost,flutterPhase,dt,wind,ride,pitch,drive){
  const fold=run*.134+fly*.179+climb*.154+fight*.103+impact*.218+attack*.187+boost*.139
  const crouch=body.fold=damp(body.fold??fold,fold,10.29,dt)
  const turnIn=body.follow=damp(body.follow??turn,turn,6.81,dt)
  body.rotation.set(-.192-crouch+.014*cos(time*1.642)-.586*pitch-.052*ride+.046*drive,turnIn*-.141+.033*sin(cycle-.22)*run,-turnIn*.186)
  body.position.x=turnIn*.059-.021*run*sin(cycle-.374)
  body.position.y=.591+.008*sin(time*1.729)-.049*ride+.021*run
  body.position.z=.069+.026*run*cos(cycle-.88)+.016*drive
  face.rotation.set(.176+.58*crouch-.039*sin(time*1.471)-.294*pitch+.029*ride,-.346*turn-.106*sin(time*.809),turn*.089)
  for(const {s,upper,lower,leg} of arms){
    const thigh=v(s*.148,.012,.019).applyQuaternion(body.quaternion).add(body.position).sub(leg.position).normalize()
    const outside=v(1,0,0).addScaledVector(thigh,-thigh.x).normalize()
    leg.quaternion.setFromRotationMatrix(basis(outside,v().crossVectors(thigh,outside),thigh))
    const pivot=v(s*.231,.483,-.021).applyQuaternion(body.quaternion).add(body.position)
    const goal=v(s*.31,.715,-.596)
    const reach=goal.clone().sub(pivot)
    let len=reach.length()
    reach.normalize()
    const humerus=.338,forearm=.33
    // Solve the elbow on the intersection circle with both hands locked to the grips.
    if(len>.666){pivot.addScaledVector(reach,len-.666);len=.666}
    const pole=v(s*(.584+.36*crouch),-.81,.874)
    pole.addScaledVector(reach,-pole.dot(reach)).normalize()
    const along=(len*len+humerus*humerus-forearm*forearm)/(2*len)
    const mid=pivot.clone().addScaledVector(reach,along).addScaledVector(pole,Math.sqrt(max(0,humerus*humerus-along*along)))
    for(let [part,a,b] of [[upper,pivot,mid],[lower,mid,goal]]){
      part.position.copy(a)
      const z=b.clone().sub(a).normalize(),x=v(-1,0,0).addScaledVector(z,z.x).normalize()
      part.quaternion.setFromRotationMatrix(basis(x,v().crossVectors(z,x),z))
    }
  }
  // Simulate air in the saddle frame. When the rider bends forward the
  // knot follows the neck, but the loose cloth keeps its previous heading.
  const back=body.quaternion.clone().invert()
  const draft=clamp(wind.length()*.046)*.67
  wind.z=max(4.,wind.z)
  wind.normalize()
  wind.y=clamp(wind.y,-.361,.692)
  wind.normalize()
  for(const {nodes,index:k} of tails){
    const L=k?1.471:1.994
    const last=v(),direction=v()
    for(let i=0;i<nodes.length;i++){
      const b=nodes[i],u=i/(nodes.length-1)
      const flutter=flutterPhase-u*6.8+k*.517
      const x=-.078+.023*k+u*(-.322-.28*k+.099*sin(flutter*.81)+turn*.588)
      const y=.631+u*(-.014-.182*k+crouch*.145+.124*sin(flutter))
        +sin(u*PI)*(.151+.087*sin(flutter*.636))
      const z=.117+u*L
      if(i===0)b.position.set(x,y,z)
      else{
        // Normalize each link after drag and gravity so a sudden bank or dive
        // bends the tail of the scarf without stretching its embroidered hem.
        direction.set(x,y,z).sub(last).normalize()
        direction.lerp(wind,draft*(.174+.769*u))
        direction.x+=.043*u*sin(flutter*2.37+k)*run
        direction.y+=.115*u*sin(flutter*1.93)*draft
        b.flow??=direction.clone().normalize()
        b.flow.lerp(direction,1.-Math.exp(-dt*(27.-17.1*u))).normalize()
        direction.copy(b.flow).applyQuaternion(back)
        b.position.copy(nodes[i-1].position).addScaledVector(direction,(k?1.776:2.113)/(nodes.length-1))
        b.rotation.set(-Math.asin(clamp(direction.y,-1,1)),Math.atan2(direction.x,direction.z),1.04+.351*cos(flutter*1.45)+k*.448,'YXZ')
        if(i===1)nodes[0].quaternion.copy(b.quaternion)
      }
      last.set(x,y,z)
    }
  }
}
