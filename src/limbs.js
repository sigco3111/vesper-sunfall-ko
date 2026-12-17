import { v, PI,TAU,HALF,cos,sin,abs,clamp,mix,min,max,sqrt,UP,EAST,SOUTH,quat,basis,smooth } from './math.js'
import { shade } from './forge.js'
import {shell,white,aged,slate,raven,voided,iron,steel,chrome,brass,gold,copper,umber,teal,enamel,ember,aqua,core,cyan,wire,bearing,rotor,vent,hose,arrows,pin} from './alloy.js'

export const sides=[-1,1]

function shoulder(g,s,front){
  const f=front?1:-1
  g.orb(0,-.037,0,.248,.335,.353,raven,14,9)
  g.rod([-s*.325,0,0],[s*.277,0,0],.233,iron,14)
  g.rod([-s*.16,0,0],[s*.098,0,0],.332,brass,14)
  g.rod([s*.103,0,0],[s*.215,0,0],.33,slate,16)
  g.rod([s*.161,0,0],[s*.182,0,0],.342,aqua,18)
  bearing(g,s*.241,0,0,.254,s)
  g.fin([[-.427,-.055],[-.331,.219],[-.15,.31],[.29,.254],[.417,-.024],[.334,-.319],[.121,-.449],[-.214,-.414]],s*.048,.376,iron,.042)
  // A segmented ceramic cowl clears the rotating hub.
  g.loft([[-.492,s*.033,.001,.104,.143],[-.289,s*.05,.144,.233,.23],[-.097,s*.041,.278,.249,.168],[.235,s*.075,.303,.218,.115],[.536,s*.091,.24,.126,.046]],front?shell:aged)
  g.fin([[-.488,-.099],[-.444,.142],[-.272,.309],[.03,.395],[.484,.263],[.273,.188],[.012,.267],[-.218,.163],[-.292,-.046],[-.388,-.213]],s*.25,.088,shell,.019)
  g.fin([[-.457,.054],[-.274,.311],[-.024,.346],[-.197,.273],[-.366,.046]],s*.297,.012,brass)
  g.fin([[-.403,-.179],[-.304,-.105],[-.161,-.248],[.17,-.305],[.351,-.121],[.296,-.341],[.049,-.487],[-.24,-.445]],s*.233,.119,shell,.026)
  arrows(g,s*.296,-.365,-.076,s,.78,front?enamel:slate)
  for(let i=0;i<4;i++){
    const a=i*HALF+.427
    pin(g,s*.307,sin(a)*.323,cos(a)*.35,s,.023,chrome)
  }
  g.fin([[.223,-.18],[.252,.149],[.497,.142],[.489,-.046],[.338,-.267]],s*.185,.19,slate,.021)
  vent(g,s*.283,.021,.346,s,4,.66,-.16)
  for(let i=0;i<3;i++){
    g.rod([-s*.08,.408-i*.05,.051],[s*.211,.408-i*.05,.034+i*.1],.026,brass,6)
  }
  g.rod([0,-.19,-.148*f],[s*.049,-.405,-.151*f],.076,copper,11)
  g.rod([s*.039,-.376,-.15*f],[s*.051,-.418,-.151*f],.084,slate,14,.074,.009)
  // A return line, split manifold and a raised seam on the flywheel housing.
  for(let i=0;i<3;i++){
    const x=s*(.047+i*.058)
    g.rod([x,.289,-.271],[x,.341,-.102],.014,iron,7)
    g.rod([x,.344,-.121],[x,.416,.112],.016,i===1?gold:slate,7)
  }
  g.beam([s*.304,-.345,.127],[s*.306,-.392,-.173],.015,.021,brass)
  g.beam([s*.298,.321,-.198],[s*.298,.299,.213],.022,.017,teal)
  for(let k=0;k<3;k++)g.rod([s*.302,.333-k*.018,-.176+k*.109],[s*.321,.342-k*.018,-.176+k*.109],.018,steel,6)
  if(!front){
    g.loft([[.203,0,-.063,.203,.263],[.323,0,-.047,.213,.227],[.393,0,-.013,.172,.177]],slate)
    g.ring(0,0,.386,.181,.126,.077,brass,18)
    g.ring(0,0,.416,.172,.137,.04,raven,24)
    g.ring(0,0,.44,.146,.112,.019,steel,24)
    g.turn([[.386,.124],[.436,.12]],voided,18)
    g.ring(0,0,.44,.102,.075,.013,cyan,24)
    g.turn([[.414,.07],[.457,.046]],chrome,12)
    g.turn([[.452,.037],[.471,.017]],ember,8)
    for(let j=0;j<7;j++)g.at([0,0,.437],[0,0,j*TAU/7],()=>{
      g.panel([[.041,-.026],[.116,-.019],[.139,.013],[.093,.029],[.047,.007]],0,.016,iron)
    })
    for(let k of sides){
      g.rod([k*.141,-.145,.351],[k*.141,-.145,.406],.025,gold,6)
      g.rod([k*.168,-.07,.34],[k*.142,-.267,.218],.02,copper,6)
    }
  }else{
    g.loft([[-.479,0,.071,.113,.081],[-.346,0,.095,.209,.175],[-.233,0,.132,.184,.228]],slate)
    for(let i=0;i<3;i++){
      g.box(s*.043,i*.057+.017,-.457+i*.009,.172-i*.028,.037,.056,i?iron:gold,.009)
    }
  }
}

function greave(g,s,front){
  // The three nested shells travel on the same rails in all four stances.
  const z=front?-1:1
  g.at([0,0,0],[0,front?PI:0,0],()=>{
    g.loft([[-.084,0,.024,.137,.059],[.084,0,.047,.196,.086],[.328,0,.009,.208,.09],
      [.476,0,-.079,.164,.074],[.618,0,-.173,.053,.034]],raven)
    for(let j=0;j<3;j++){
      const a=j*.147,y=.102-j*j*.023
      g.loft([[a-.04,0,y,.147,.029],[a+.041,0,y+.031,.203,.054],[a+.187,0,y-.014-j*.026,.181,.044],
        [a+.241,0,y-.054-j*.031,.056,.02]],j===1?aged:shell)
      g.rod([s*z*.194,y+.053,a+.037],[s*z*.169,y-.004-j*.024,a+.162],.019,j===1?cyan:gold,6,.009)
      g.rod([-s*z*.143,y+.08,a+.054],[s*z*.144,y+.082,a+.054],.012,steel,6)
      g.box(0,y+.079,a+.041,.102,.013,.031,j===1?aqua:teal)
    }
    g.loft([[.396,0,-.042,.097,.059],[.562,0,-.124,.117,.051],[.687,0,-.214,.025,.016]],brass)
    g.loft([[.487,0,-.043,.041,.016],[.667,0,-.177,.013,.021]],enamel)
    g.rod([-.172,-.02,-.043],[.172,-.02,-.043],.064,iron,10)
  })
}

function upper(g,s,f,L){
  const front=f>0
  g.box(0,-.446,-.02,.271,.629,.27,raven,.051)
  g.rod([0,-.158,.104],[0,-L,.067],.106,iron,10)
  for(const side of sides){
    g.rod([s*side*.103,-.239,-.104*f],[s*side*.102,-L+.032,-.088*f],.048,chrome,9)
    g.rod([s*side*.103,-.214,-.104*f],[s*side*.102,-.472,-.099*f],.067,copper,9)
    hose(g,[s*side*.087,-.157,.184*f],[s*side*.189,-.54,.24*f],[s*side*.132,-L+.143,.115*f],[s*side*.09,-L-.103,.043*f],.034,wire)
  }
  g.fin([[-.256,-.213],[-.003,-.136],[.216,-.213],[.164,-.541],[.035,-L-.06],[-.136,-L+.173]],s*.139,.083,slate,.019)
  g.fin([[-.237,-.292],[-.067,-.256],[.032,-.381],[.011,-L+.061],[-.086,-L+.15],[-.213,-.51]],s*.184,.072,front?aged:shell,.021)
  g.fin([[.069,-.34],[.136,-.273],[.16,-.431],[.081,-.692],[.026,-.661]],s*.173,.051,brass,.011)
  g.rod([s*.224,-.442,-.072],[s*.224,-.645,-.035],.017,cyan,6)
  for(let i=0;i<3;i++)pin(g,s*.218,-.391-i*.083,-.125+i*.022,s,.017,steel)
  g.rod([-s*.148,-L,0],[s*.172,-L,0],.151,iron,12)
  bearing(g,s*.174,-L,0,.14,s,0)
}
function lower(g,s,f,L){
  g.rod([0,0,0],[0,-L,-.006],.093,steel,10,.071)
  g.rod([0,-.136,0],[0,-.512,-.006],.116,voided,11,.109,.017)
  g.rod([0,-L+.278,-.006],[0,-L,-.007],.094,chrome,10,.077)
  g.rod([0,-L+.139,-.006],[0,-L+.086,-.006],.1,brass,10,.102)
  g.rod([0,-L+.182,-.006],[0,-L+.159,-.006],.098,aqua,10)
  for(let k of sides){
    const r=k*.108
    let d=-.145*f
    g.rod([r,-.075,d*.82],[r,-.472,d*.612],.04,copper,13)
    g.rod([r,-.406,d*.658],[r,-.481,d*.61],.044,iron,13)
    g.rod([r,-.416,d*.641],[r,-.433,d*.634],.046,brass,13)
    g.rod([r,-.452,d*.631],[r,-L+.061,d*.46],.033,chrome,13)
    g.rod([r,-L+.141,d*.507],[r,-L+.047,d*.403],.047,raven,11,.038,.007)
    g.rod([r,-.059,-d*.727],[r,-L+.052,-d*.43],.038,iron,7)
    hose(g,[r,-.076,-d*.91],[r*1.37,-.192,-d*2.],[r*1.219,-L*.72,-d*1.346],[r*.81,-L+.023,-d*.37],.025,wire)
  }
  const armor=[[-.142,.031],[.071,.064],[.191,-.094],[.146,-.43],[.05,-L+.143],[-.117,-.45],[-.204,-.153]]
  g.fin(armor,s*.109,.123,shell,.028)
  g.fin([[-.071,.003],[.066,.031],[.135,-.157],[.063,-.416],[-.043,-.229]],s*.169,.033,raven,.012)
  g.rod([s*.189,-.073,.044],[s*.202,-.286,.076],.017,aqua,6)
  g.fin([[-.209,-.171],[-.142,-.068],[-.116,-.359],[.025,-.601],[-.088,-.473]],s*.129,.088,gold,.015)
  for(let i=0;i<2;i++)pin(g,s*.177,-.172-i*.082,-.113+i*.024,s,.018)
  g.rod([-s*.134,-L,0],[s*.135,-L,0],.118,slate,12)
  bearing(g,s*.131,-L,0,.109,s,0)
}

function ankle(g,s,L){
  g.box(0,-L*.5,0,.17,L,.123,slate,.035)
  for(let i of sides){
    g.rod([i*.085,-.032,-.048],[i*.084,-L+.022,-.047],.037,chrome,7)
    g.rod([i*.084,-L*.34,.044],[i*.085,-L,.049],.046,brass,8)
    g.rod([i*.084,-L*.81,.044],[i*.085,-L*.87,.046],.05,aqua,8)
    g.rod([i*.084,-.053,.044],[i*.084,-L*.397,.044],.033,chrome,11)
    g.rod([i*.084,-L*.306,.044],[i*.084,-L*.389,.044],.052,iron,10,.054,.008)
    g.rod([i*.084,-L*.401,.043],[i*.084,-L*.442,.045],.048,copper,10)
    g.rod([i*.085,-L*.669,-.047],[i*.085,-L*.809,-.047],.044,slate,10)
  }
  g.fin([[-.143,-.043],[-.055,.034],[.073,-.119],[.065,-L*.8],[-.092,-L-.049],[-.156,-L+.012]],s*.057,.117,aged,.015)
  g.fin([[-.147,-.081],[-.101,-.059],[-.082,-L*.31],[-.105,-L*.728],[-.159,-L*.87]],s*.116,.028,teal,.007)
  g.fin([[-.132,-.088],[-.11,-.131],[-.133,-L*.688]],s*.13,.011,brass,.001)
  g.box(0,-L*.68,.078,.197,.069,.061,raven,.012)
  g.box(0,-L*.656,.112,.099,.027,.013,steel,.006)
  for(let i=-1;i<=1;i++)g.box(i*.026,-L*.661,.118,.015,.017,.009,i===0?cyan:raven)
  g.rod([-s*.132,-L*.296,-.119],[s*.133,-L*.296,-.119],.03,wire,9)
  pin(g,s*.13,-L*.296,-.119,s,.024,chrome)
  g.rod([-.159,-L,0],[.159,-L,0],.109,iron,12)
  bearing(g,s*.149,-L,0,.082,s,0,false)
}
function foot(g,s){
  g.loft([[-.243,0,-.046,.126,.068],[-.126,0,-.007,.183,.128],[.068,0,-.026,.155,.114],[.187,0,-.068,.095,.059]],raven)
  // A split elastomer tread and segmented heel around the ankle bearing.
  g.loft([[-.179,0,-.122,.114,.028],[-.125,0,-.112,.154,.033],[.087,0,-.106,.155,.038],[.177,0,-.084,.121,.036]],wire)
  for(let j=0;j<5;j++){
    const t=j*.068-.138
    const w=j===4?.131:j===0?.134:.152
    g.box(0,-.145,t,w*2,.056,.053,j%2?wire:voided,.009)
  }
  g.loft([[.026,0,-.046,.152,.076],[.098,0,-.03,.174,.089],[.163,0,-.035,.131,.073],[.188,0,-.028,.078,.031]],slate)
  g.loft([[.088,0,-.067,.154,.018],[.167,0,-.065,.146,.021],[.204,0,-.051,.09,.015]],iron)
  g.box(0,-.024,.177,.196,.079,.036,raven,.019)
  g.box(0,-.02,.198,.133,.019,.009,brass,.004)
  g.loft([[-.257,0,.022,.127,.053],[-.136,0,.075,.178,.074],[.117,0,.038,.126,.043]],shell)
  for(let i of sides){
    g.fin([[-.221,-.077],[-.11,.044],[-.01,.066],[.113,.034],[.148,-.042],[.067,-.109],[-.121,-.104]],i*.143,.067,iron,.012)
    g.fin([[-.188,-.071],[-.134,-.016],[.128,-.039],[.111,-.08],[.014,-.092]],i*.177,.013,brass,.003)
    g.rod([i*.14,.001,0],[i*.182,.001,0],.085,slate,19,.081,.009)
    g.rod([i*.181,.001,0],[i*.193,.001,0],.062,copper,19)
    g.rod([i*.192,.001,0],[i*.197,.001,0],.042,raven,14)
    pin(g,i*.195,.001,0,i,.026,steel)
    pin(g,i*.184,-.046,.096,i,.016,chrome)
    pin(g,i*.18,-.05,-.13,i,.017,slate)
    g.loft([[.09,i*.112,.023,.039,.061],[.143,i*.106,.029,.053,.056],[.20,i*.091,-.011,.033,.029]],aged)
    g.rod([i*.096,-.046,.195],[i*.104,-.019,.21],.012,steel,6)
  }
  g.loft([[-.213,0,.059,.049,.028],[-.144,0,.13,.092,.028],[-.066,0,.137,.07,.026],[-.033,0,.099,.033,.014]],slate)
  g.box(0,.155,-.116,.091,.011,.05,brass,.004)
  g.box(0,.161,-.111,.057,.008,.024,cyan)
}
function makeLeg(rig,s,front){
  const f=front?1:-1
  const hip=rig.bone(rig.root,[0,0,0],g=>shoulder(g,s,front))
  const cowling=rig.bone(hip,[s*.031,.328,front?-.14:.11],g=>greave(g,s,front))
  const drive=rig.bone(hip,[s*.319,0,0],g=>rotor(g,0,0,0,.218,s))
  const a=front?.844:.877, b=front?.827:.872, c=front?.341:.553
  const upperArm=rig.bone(rig.root,[0,0,0],g=>upper(g,s,f,a))
  const foreArm=rig.bone(rig.root,[0,0,0],g=>lower(g,s,f,b))
  const ankleArm=rig.bone(rig.root,[0,0,0],g=>ankle(g,s,c))
  const paw=rig.bone(rig.root,[0,0,0],g=>foot(g,s))
  const pistons=[]
  for(let k of sides){
    const tube=rig.bone(rig.root,[0,0,0],g=>{
      g.turn([[0,.053],[.052,.069],[.081,.069],[.098,.059],[.266,.059],[.284,.064],[.319,.064],[.328,.057]],k==1?iron:slate,9)
      g.turn([[.104,.063],[.134,.063]],brass,9)
      g.turn([[.253,.063],[.272,.063]],gold,9)
    })
    const sleeve=rig.bone(rig.root,[0,0,0],g=>{
      g.turn([[0,.048],[.279,.048],[.301,.052],[.314,.052],[.324,.047]],steel,9)
      g.turn([[.292,.054],[.308,.054]],brass,9)
    })
    const ram=rig.bone(rig.root,[0,0,0],g=>{
      g.turn([[0,.036],[.317,.036]],chrome,9)
      g.turn([[-.012,.066],[.062,.066]],copper,9)
    })
    pistons.push({k,tube,sleeve,ram})
  }
  const claws=[]
  for(let i=-1;i<=1;i++){
    const toe=rig.bone(paw,[i*.128,-.063,i?-.157:-.194],g=>{
      g.loft([[-.213,0,-.018,.061,.076],[-.151,0,.005,.076,.094],[.018,0,.021,.066,.064]],i?iron:teal)
      g.loft([[-.201,0,.027,.049,.051],[-.139,0,.073,.067,.067],[-.041,0,.082,.071,.041],[.058,0,.047,.042,.018]],aged)
      g.rod([0,.086,-.169],[0,.128,-.107],.017,brass,7)
      const x=i<0?-.074:-.058,y=i>0?.074:.058
      g.rod([x,0,-.158],[y,0,-.158],.044,raven,14)
      g.rod([x-.002,0,-.158],[y+.002,0,-.158],.035,brass,11)
      g.rod([x-.004,0,-.158],[y+.004,0,-.158],.021,slate,6)
      g.rod([-.069,.018,-.047],[.069,.018,-.047],.036,iron,10)
      g.rod([0,.108,-.067],[0,.122,-.067],.021,chrome,6)
      g.box(0,-.067,-.084,.108,.053,.116,wire,.017)
    })
    const talon=rig.bone(toe,[0,-.007,-.157],g=>{
      g.loft([[-.253,0,-.081,.004,.007],[-.158,0,-.009,.027,.041],[-.101,0,.012,.036,.053],[.015,0,.002,.044,.045]],chrome)
      g.fin([[-.192,-.026],[-.132,.031],[.009,.058],[.031,-.005]],0,.036,brass)
    })
    claws.push({i,toe,talon})
  }
  const spur=rig.bone(foreArm,[0,-b*.081,.082*f],g=>{
    g.loft([[-.071,0,.012,.098,.086],[.043,0,0,.089,.134],[.346,0,.035,.045,.049],[.499,0,.112,.006,.007]],shell)
    g.rod([s*.092,.028,.026],[s*.054,.099,.302],.018,gold,7)
  })
  return {s,f,hip,drive,cowling,a,b,c,upperArm,foreArm,ankleArm,paw,pistons,claws,spur,footNormal:v(0,1,0),toeSpring:0,
    anchor:v(s*(front?.568:.53),front?.023:-.048,front?-1.036:1.046),planted:false,contact:v(),localFoot:v(),ready:false}
}

export function legs(rig){
  return [makeLeg(rig,-1,true),makeLeg(rig,1,true),makeLeg(rig,-1,false),makeLeg(rig,1,false)]
}

// Each structural link is oriented from pivot to pivot. Mechanical knees bend in opposite directions.
function alignLink(b,a,end,nominal) {
  const y=a.clone().sub(end),d=y.length()
  y.divideScalar(max(.00001,d))
  let z=v().crossVectors(EAST,y).normalize()
  if(z.lengthSq()<.01)z.copy(SOUTH)
  const x=v().crossVectors(y,z)
  b.position.copy(a)
  b.quaternion.setFromRotationMatrix(basis(x,y,z))
  b.scale.y=d/nominal
}
export function solveLeg(leg,pivot,ankleAt,fly,climb,fight,toeTilt,cycle,dt,tuck=fly,bite=0){
  const {s,f,hip,a,b,c}=leg
  hip.position.copy(pivot)
  hip.rotation.x=f*.09+cycle*.089+fly*.19-climb*.35
  hip.rotation.z=-s*(fight*.14+climb*.23+fly*.08)
  const guard=smoothCover(fight)
  leg.cowling.rotation.set(f*(.147-guard*.927+fly*.421-climb*.341),-f*s*(.042+guard*.647+climb*.27),-s*(.066+guard*.36))
  leg.cowling.position.x=s*(.026+.207*guard+.094*climb)
  leg.cowling.position.y=.326+fight*.168-.041*climb+.082*fly
  leg.cowling.position.z=-f*(.019+.158*guard-.09*fly)
  if(f>0){
    leg.cowling.position.z+=.219+.069*climb
    leg.cowling.position.y-=.011
    leg.cowling.position.x-=.039*s
    leg.cowling.rotation.x-=.213
    leg.cowling.rotation.y+=.13*s
  }
  leg.drive.rotation.x+=dt*s*(1.3+abs(cycle)*3.+fly*9.+fight*4.)
  const angle=(f>0?.38:.79)+climb*.192+tuck*.55+fight*.14
  // A three-link chain. Keep a rigid metatarsal, flexing it toward the
  // shoulder if the intended foot plant would overextend the knee.
  const ray=pivot.clone().sub(ankleAt)
  const length=ray.length(),reach=min(a+b+c-.017,length)
  ray.normalize()
  if(length>reach)ankleAt=ankleAt.clone().addScaledVector(ray,length-reach)
  const shin=v((pivot.x-ankleAt.x)*.22,c*cos(angle),c*sin(angle)).normalize()
  // Uncurl the ankle progressively near full extension so a small change in
  // stride cannot drive it abruptly across the reach limit.
  shin.lerp(ray,.916*smooth(.687,.993,reach/(a+b+c))).normalize()
  const limit=a+b-.012
  const dot=shin.dot(ray)
  const least=clamp((reach*reach+c*c-limit*limit)/(2*max(.001,reach)*c),-1.,1.)
  if(dot<least){
    shin.addScaledVector(ray,-dot).normalize().multiplyScalar(sqrt(max(0,1.-least*least))).addScaledVector(ray,least)
  }
  // Leave space for the knee on the return stroke of a fast gallop.
  const headroom=pivot.y-ankleAt.y-c*shin.y
  ankleAt.y-=.259*(1.-smooth(.291,.682,headroom))*(1.-tuck)
  const hock=ankleAt.clone().addScaledVector(shin,c)
  const dir=hock.clone().sub(pivot)
  const d=clamp(dir.length(),abs(a-b)+.095,a+b-.004)
  dir.normalize()
  const gathered=smooth(-.32,.813,(ankleAt.z-pivot.z)*f)
  const bend=v(s*(f>0?-.241:.426)*gathered,0,f)
  bend.addScaledVector(dir,-bend.dot(dir)).normalize()
  const along=(a*a-b*b+d*d)/(2*d)
  const knee=pivot.clone().addScaledVector(dir,along).addScaledVector(bend,sqrt(max(0,a*a-along*along)))
  alignLink(leg.upperArm,pivot,knee,a)
  alignLink(leg.foreArm,knee,hock,b)
  alignLink(leg.ankleArm,hock,ankleAt,c)
  leg.paw.position.copy(ankleAt)
  leg.paw.rotation.set(toeTilt-tuck*1.44,-s*(.057+climb*.32+fight*.18),s*tuck*.08)
  leg.paw.quaternion.premultiply(quat().setFromUnitVectors(UP,leg.footNormal))
  leg.spur.rotation.x=f>0?1.13-1.62*climb-.97*fight:.89-1.23*fight-.97*climb
  for(const {i,toe,talon} of leg.claws){
    toe.rotation.y=-i*(.09+.395*climb+.22*fight)
    toe.rotation.x=-.022+(.151-.547*bite)*climb-.13*tuck+leg.toeSpring
    talon.position.z=-.107-.129*climb-.083*fight
    talon.rotation.x=.063-(.409+.148*bite)*climb+.086*fight
  }
  // Sleeves stay anchored to the upper arm. Their rods follow the lower arm pivot.
  for(const {k,tube,sleeve,ram} of leg.pistons){
    const start=v(k*.141,-a*.55,.10*f).applyQuaternion(leg.upperArm.quaternion).add(pivot)
    const end=v(k*.148,-b*.459,.068*f).applyQuaternion(leg.foreArm.quaternion).add(knee)
    tube.position.copy(start)
    // Parallel transport the cylinder's radial basis to avoid an axial snap
    // when the piston crosses vertical.
    const rod=end.clone().sub(start).normalize()
    const correction=quat().setFromUnitVectors(SOUTH.clone().applyQuaternion(tube.quaternion),rod)
    tube.quaternion.premultiply(correction).normalize()
    sleeve.position.copy(start).lerp(end,.5).addScaledVector(rod,-.162)
    sleeve.quaternion.copy(tube.quaternion)
    ram.position.copy(end)
    ram.quaternion.copy(tube.quaternion)
    ram.rotateX(PI)
  }
}
function smoothCover(a){const t=clamp((a-.08)/.78);return t*t*(3.-2.*t)}
