import {smooth,mix,max} from './math.js'
import {shell,aged,slate,raven,voided,iron,steel,chrome,brass,gold,teal,aqua,cyan,pin} from './alloy.js'

// Five nested lamellae on each cheek, behind the round jaw motor. Each has
// its own pivot and a sliding outer plate with two rails in a recessed track.
export function makeMane(rig,skull){
  const plates=[]
  for(const s of [-1,1]){
    rig.bind(skull,g=>{
      g.rod([s*.332,.288,-.1],[s*.522,-.211,-.068],.079,raven,10)
      g.rod([s*.321,.234,-.168],[s*.497,-.196,-.117],.053,brass,9)
    })
    for(let i=0;i<5;i++){
      const y=.236-i*.103,x=.379+i*.034,z=-.146+.006*i
      const finish=[shell,slate,gold,aged,shell][i]
      const pivot=rig.bone(skull,[s*x,y,z],g=>{
        // Bearing, overlapping cheek guard and two guide shoes.
        g.rod([-s*.063,0,0],[s*.046,0,0],.071,iron,10)
        g.rod([s*.046,0,0],[s*.068,0,0],.056,brass,10)
        pin(g,s*.069,0,0,s,.031)
        g.fin([[-.028,.05],[.172,.121],[.482,.127],[.636,.065],[.537,-.078],[.213,-.096],[.026,-.061]],0,.056,slate,.009)
        g.fin([[.019,.047],[.182,.107],[.493,.116],[.603,.071],[.481,.013],[.126,-.034]],s*.038,.041,finish,.009)
        g.fin([[.075,-.044],[.37,-.009],[.558,-.023],[.466,-.078],[.164,-.086]],s*.031,.021,voided)
        g.fin([[.155,-.053],[.281,-.029],[.451,-.034],[.392,-.054]],s*.047,.014,cyan)
        g.rod([s*.049,.092,.156],[s*.048,.104,.451],.012,i%2?steel:brass,6)
        for(const a of [-1,1]){
          g.rod([-s*.041,.023+a*.041,.169],[-s*.041,.023+a*.041,.529],.016,iron,6)
          g.rod([-s*.041,.023+a*.041,.386],[-s*.041,.023+a*.041,.533],.022,brass,6)
        }
        pin(g,s*.062,.042,.163,s,.014,iron)
      })
      const plate=rig.bone(pivot,[0,0,.206],g=>{
        g.fin([[-.028,.074],[.179,.115],[.429,.1],[.624,.076],[.516,-.069],[.23,-.113],[.027,-.076]],-s*.066,.048,raven,.009)
        g.fin([[.069,.064],[.249,.097],[.457,.087],[.651,.069],[.479,-.029],[.274,-.067],[.15,-.034]],-s*.033,.037,i===1||i===3?brass:shell,.008)
        g.fin([[.243,.016],[.653,.071],[.41,-.013],[.292,-.026]],-s*.011,.009,i===1||i===3?teal:gold)
        g.fin([[.113,-.071],[.214,-.068],[.437,-.04],[.276,-.079]],-s*.028,.013,aqua)
        g.fin([[.252,.079],[.337,.069],[.521,.073],[.358,.093]],-s*.006,.009,chrome)
        for(const a of [-1,1]){
          g.rod([-s*.042,.023+a*.041,-.193],[-s*.042,.023+a*.041,.076],.011,chrome,6)
        }
        pin(g,-s*.014,.036,.239,s,.016,iron)
      })
      plates.push({s,i,pivot,plate})
    }
  }
  return plates
}
const reach=[.607,.538,.654,.559,.482]
export function poseMane(plates,fly,climb,fight,hit,turn){
  for(const {pivot,plate,i,s} of plates){
    // Release the bottom pivots first. Only extend after clearing the jaw.
    const lift=smooth(.035+.042*(4-i),.802+.033*(4-i),fight)
    const spread=smooth(.241+.051*i,.861+.032*i,fight)
    // The inside bank clears the leading shoulder on a tight turn.
    const inside=max(0,s*turn)
    const tilt=mix(-.341+i*.077+.054*fly,(-.874+.437*i)*(1.-.14*hit),lift)
    const open=mix(.419+.014*i+.117*climb+.447*inside,1.319-.018*i+hit*.181,lift)
    pivot.rotation.set(tilt,s*open,0,'YXZ')
    plate.position.z=mix(.256-.011*i,reach[i]+.005*hit,spread)
  }
}
