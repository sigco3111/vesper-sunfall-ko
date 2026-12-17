import {PI,TAU,cos,sin} from './math.js'
import {paint,glow,metal} from './forge.js'
import {aged,iron,raven,slate,voided,steel,chrome,brass,copper,gold,wire,hose,lens} from './alloy.js'

export const eye=glow(0xff6430,4.297),heat=glow(0xffae42,3.89)
export const patina=metal(0x385053,.468,.541),red=paint(0x992511,.439,.338),black=metal(0x222a2e,.353,.686)
const solar=paint(0xd9953c,.641,.363),bone=paint(0xe3d5b8,.39,.389)

export function stud(g,x,y,z,r=.026,d=-1){
  g.rod([x,y,z],[x,y,z+.021*d],r,steel,6)
  g.rod([x,y,z+.021*d],[x,y,z+.022*d],r*.46,voided,6)
}

// Deep front casting with access points around the fixed collar. Three
// concentric races carry the inner optic, the shutters and the drive drum.
function shell(g,boss){
  const enamel=boss?solar:patina
  g.turn([[-.619,.513],[-.536,.663],[-.287,.773],[.021,.782],[.31,.694],[.516,.539]],black)
  g.turn([[-.417,.674],[-.251,.786],[-.109,.803],[.109,.786],[.306,.672]],raven)
  g.ring(0,0,-.224,.804,.776,.033,brass,72)
  g.ring(0,0,-.116,.812,.778,.062,iron,72)
  g.ring(0,0,-.279,.797,.729,.041,voided,64)
  g.turn([[-.606,.552],[-.549,.637],[-.506,.704],[-.413,.741],[-.272,.773]],slate,80)
  g.ring(0,0,-.498,.697,.581,.121,brass,72)
  g.ring(0,0,-.539,.627,.564,.112,black,64)
  g.ring(0,0,-.577,.557,.448,.098,voided,64)
  g.ring(0,0,-.612,.578,.542,.023,eye,80)
  for(let i=0;i<12;i++){
    const q=i*TAU/12
    g.at([0,0,0],[0,0,q],()=>{
      const p=i%3?enamel:red
      g.panel([[.573,-.053],[.612,-.123],[.683,-.125],[.718,-.047],
        [.712,.061],[.662,.104],[.595,.088]],-.524,.217,p,.023)
      g.panel([[.577,-.028],[.633,-.088],[.691,-.051],[.674,.053],[.608,.058]],-.631,.027,iron,.006)
      stud(g,.628,-.005,-.644,.027)
      g.ring(0,0,-.441,.761,.717,.135,p,6,[-.187,.245])
      g.ring(0,0,-.343,.783,.752,.121,i%2?iron:copper,5,[-.201,.232])
      g.box(.781,.043,-.338,.018,.081,.076,voided)
      g.box(.795,.041,-.348,.012,.043,.016,heat)
      g.rod([.799,0,.061],[.804,0,.112],.018,chrome,6)
      g.ring(0,0,-.551,.664,.609,.053,brass,4,[.193,.291])
      for(let k=0;k<4;k++){
        g.at([0,0,0],[0,0,.086*k-.111],()=>g.box(.766,0,.154,.052,.024,.272,iron))
      }
    })
  }
  const horn=boss?1.714:1.347
  for(let s of [-1,1]){
    g.rod([s*.477,.39,-.149],[s*.613,.621,-.055],.164,brass,9,.111)
    g.rod([s*.625,.55,-.191],[s*.625,.55,.074],.135,raven,10)
    g.rod([s*.625,.55,-.182],[s*.625,.55,-.229],.089,copper,10)
    stud(g,s*.625,.55,-.231,.028)
    g.loft([[-.231,s*.526,.628,.057,.097],[-.074,s*.619,.846,.127,.277],
      [.091,s*.677,1.027,.109,.239],[.286,s*.799,horn,.008,.012]],boss?gold:bone)
    g.loft([[-.211,s*.528,.646,.069,.056],[-.071,s*.64,.778,.146,.144],
      [.161,s*.718,1.226,.058,.092],[.251,s*.789,horn-.016,.011,.016]],boss?red:brass)
    g.rod([s*.517,.681,-.216],[s*.598,.938,-.102],.021,eye,7,.012)
    // Two conduits are retained by the lower race. They stay with the
    // casing when the surrounding drive ring breaks away.
    g.rod([s*.448,-.438,.218],[s*.497,-.581,.309],.081,copper,10,.064)
    hose(g,[s*.487,-.558,.297],[s*.446,-.761,.488],
      [s*.237,-.944,.777],[s*.148,-.263,.931],.033,wire)
    hose(g,[s*.458,-.569,.309],[s*.398,-.687,.419],
      [s*.261,-.843,.711],[s*.173,-.301,.908],.012,copper)
  }
}

function turbine(g,boss){
  g.turn([[.146,.729],[.353,.666],[.525,.588],[.682,.417],[.698,.252]],iron)
  g.ring(0,0,.361,.68,.598,.072,brass,58)
  g.ring(0,0,.463,.665,.539,.118,boss?red:patina,64)
  g.ring(0,0,.537,.641,.549,.047,aged,64)
  g.ring(0,0,.586,.52,.409,.11,voided,64)
  g.ring(0,0,.637,.499,.466,.057,eye,64)
  g.turn([[.602,.382],[.752,.332],[.876,.322],[.913,.269],[.962,.139]],black)
  g.ring(0,0,.839,.363,.303,.129,brass,40)
  g.ring(0,0,.901,.319,.273,.048,red,48)
  g.ring(0,0,.964,.221,.168,.119,steel,48)
  g.ring(0,0,.991,.148,.124,.06,eye,35)
  lens(g,.963,.121,.049)
  for(let i=0;i<12;i++)g.at([0,0,0],[0,0,i*TAU/12],()=>{
    g.loft([[.524,.551,0,.057,.117],[.653,.513,.011,.051,.089],
      [.808,.38,.029,.029,.049],[.919,.297,.013,.021,.017]],i%3?patina:brass)
    g.rod([.611,0,.592],[.372,0,.832],.014,i%2?raven:copper,8)
    stud(g,.597,0,.581,.021,1)
    g.box(.541,0,.624,.046,.034,.031,heat)
  })
}

function scanner(g,boss){
  // Front is local -Z. The capture glass is convex, with its own normals
  // and an uninterrupted radial chart behind the machined retaining ring.
  g.turn([[-.271,.262],[-.218,.331],[-.076,.36],[.093,.35]],black)
  g.ring(0,0,-.137,.359,.318,.037,brass,54)
  g.ring(0,0,-.219,.34,.293,.074,raven,64)
  g.ring(0,0,-.258,.331,.294,.03,boss?gold:brass,64)
  g.ring(0,0,-.272,.298,.268,.037,voided,64)
  g.ring(0,0,-.284,.273,.263,.018,copper,64)
  g.at([0,0,-.272],[0,PI,0],()=>lens(g,0,.266,.116,true))
  for(let i=0;i<12;i++){
    const a=TAU*i/12
    g.at([0,0,0],[0,0,a],()=>{
      stud(g,.314,0,-.275,.011)
      for(let j=0;j<3;j++)g.box(.314,.046+j*.02,-.273,.019,.006,.003,j===0?voided:chrome)
    })
  }
}

function drum(g){
  g.ring(0,0,.031,.509,.373,.113,iron,80)
  g.ring(0,0,-.034,.488,.416,.061,black,80)
  g.ring(0,0,-.056,.385,.364,.068,brass,72)
  for(let i=0;i<7;i++){
    const a=i*TAU/7
    g.ring(0,0,-.031,.535,.516,.064,brass,12,[a+.027,a+.811])
    g.ring(0,0,-.072,.48,.447,.019,eye,11,[a+.159,a+.724])
    g.ring(0,0,-.069,.445,.411,.029,i%2?red:patina,11,[a+.092,a+.786])
    g.at([0,0,0],[0,0,a],()=>{
      g.box(.481,0,-.048,.136,.08,.073,slate,.009)
      g.box(.512,0,-.086,.028,.053,.017,gold)
      // A fixed offset column attaches each slider to its turning race.
      g.at([0,0,0],[0,0,TAU*.053/7],()=>{
        g.rod([.495,0,-.041],[.495,0,-.217],.069,black,12,.05)
        g.rod([.495,0,-.197],[.495,0,-.338],.041,chrome,12)
        g.rod([.495,0,-.18],[.495,0,-.212],.067,brass,12)
        g.box(.494,0,-.346,.118,.109,.111,slate,.014)
        g.box(.516,0,-.402,.041,.085,.021,copper,.009)
      })
    })
  }
}

function shutter(g,boss){
  // A stepped lamella reaches across the dome. Its root runs in the
  // inner race. Slots in the driving wheel pull each shoe radially.
  g.box(.092,0,.037,.061,.069,.065,copper,.009)
  g.box(.172,0,.061,.194,.051,.037,steel,.007)
  g.box(.232,0,.061,.078,.062,.047,brass,.009)
  g.panel([[-.123,-.041],[-.051,-.11],[.074,-.096],[.136,-.057],
    [.119,.071],[.031,.114],[-.063,.071]],0,.036,boss?gold:slate,.007)
  g.panel([[-.104,-.035],[-.035,-.093],[.077,-.072],[.114,-.027],
    [.023,.057],[-.071,.049]],-.024,.023,boss?red:aged,.003)
  g.panel([[-.081,-.031],[-.031,-.067],[.016,-.052],[-.049,.021]],-.037,.007,raven)
  g.rod([-.061,-.015,-.042],[.011,-.041,-.042],.006,heat,6)
  stud(g,.052,-.032,-.034,.016)
}

export function optics(rig,boss){
  const main=rig.bone(rig.root,[0,0,0],g=>{shell(g,boss);turbine(g,boss)})
  const drumRing=rig.bone(main,[0,0,-.609],drum)
  const look=rig.bone(main,[0,0,-.553],g=>scanner(g,boss))
  const blades=[]
  for(let i=0;i<7;i++){
    const axis=rig.bone(drumRing)
    axis.rotation.z=(i+.053)*TAU/7
    blades.push(rig.bone(axis,[.297,0,-.369],g=>shutter(g,boss)))
  }
  return {main,iris:drumRing,look,blades}
}
