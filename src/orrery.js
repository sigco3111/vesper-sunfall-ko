import {Sphere} from 'three'
import {paint,metal,glow,Rig} from './forge.js'
import {carrier} from './clearance.js'
import {v,mix,smooth,sin,cos,HALF,TAU,PI,hypot} from './math.js'
import {iron,bronze,jade,brass,dark,gold,light,stripeRing} from './masonry.js'

const socket=metal(0x273638,.297,.813),bezel=metal(0x987445,.331,.754)
const copper=metal(0x986033,.289,.81),enamel=paint(0xe2d8b5,.391,.268)
const blade=metal(0x405e5a,.328,.682)
const amber=glow(0xffb748,1.784),white=glow(0xffe9a7,4.53)
const axis=(g,x,y,z,r,w,c)=>g.rod([x-w,y,z],[x+w,y,z],r,c,18,r,.012)

// Eight hinged catches. Each has an inward-facing crown that rolls out
// ahead of the lower arm, leaving a flat, load-bearing star in the floor.
function catchArm(g,i){
  axis(g,0,0,0,.091,.209,iron)
  g.loft([[.031,0,0,.131,.055],[.162,0,0,.21,.074],[.453,0,0,.186,.063],
    [.761,0,0,.16,.046],[.971,0,0,.127,.04]],socket)
  const face=i%2?blade:enamel
  for(const sign of [-1,1]){
    g.at([0,0,0],null,()=>{
      const outline=[[.068,.089],[.174,.239],[.472,.218],[.749,.164],[.889,.09],
        [.54,.098],[.216,.074]]
      g.vane(outline.map(([z,x])=>[sign*x,z]),.054,.069,face,.013)
      g.beam([.175*sign,.096,.209],[.138*sign,.089,.607],.024,.012,brass)
      g.beam([.124*sign,.084,.621],[.089*sign,.078,.732],.016,.009,bezel)
      g.rod([.182*sign,-.011,.266],[.171*sign,-.003,.564],.044,copper,9,.042,.008)
      g.rod([.171*sign,-.003,.562],[.141*sign,0,.836],.025,gold,8)
      g.box(.169*sign,.013,.897,.101,.121,.192,bezel,.016)
      axis(g,.231*sign,0,0,.099,.029,brass)
      axis(g,.262*sign,0,0,.069,.016,jade)
      axis(g,.281*sign,0,0,.031,.008,amber)
    })
  }
  g.box(0,.065,.49,.119,.038,.703,brass,.017)
  g.box(0,.086,.461,.073,.011,.498,dark,.005)
  g.box(0,.097,.452,.029,.008,.42,amber)
  g.box(0,-.053,.469,.084,.051,.71,bezel,.013)
  for(let j=0;j<4;j++)g.box(0,.095,.733+j*.037,.074,.018,.022,iron)
  axis(g,0,0,.934,.073,.179,gold)
}
function claw(g,i){
  const face=i%2?enamel:blade
  g.loft([[.013,0,0,.069,.049],[.133,0,0,.143,.067],[.262,0,0,.143,.067],
    [.477,0,0,.097,.052],[.752,0,0,.024,.013]],gold)
  g.vane([[-.136,.154],[-.083,.089],[.084,.089],[.137,.154],[0,.677]],.061,.044,face,.01)
  g.vane([[0,.126],[.074,.247],[0,.538],[-.074,.247]],.089,.019,socket,.006)
  g.vane([[0,.161],[.048,.247],[0,.451],[-.048,.247]],.102,.014,amber,.004)
  g.vane([[0,.148],[.095,.24],[0,.564],[-.095,.24]],-.051,.041,blade,.01)
  for(const x of [-.119,.119])g.box(x,.003,.011,.073,.115,.198,iron,.019)
}

function socketBed(g){
  g.rod([0,.019,0],[0,.054,0],2.309,iron,80,2.261)
  stripeRing(g,0,.061,0,2.263,2.21,.043,bronze,80)
  stripeRing(g,0,.054,0,2.183,2.146,.024,gold,80)
  stripeRing(g,0,.067,0,.78,.516,.043,jade,80)
  for(let i=0;i<8;i++){
    g.at([0,0,0],[0,i*PI/4,0],()=>{
      g.vane([[-.231,.769],[.231,.769],[.289,1.329],[.226,1.946],[0,2.174],[-.228,1.946],[-.289,1.329]],.057,.017,dark)
      g.at([0,0,0],[0,PI/8,0],()=>{
        g.vane([[-.079,1.03],[.071,1.03],[.318,1.887],[.13,2.112],[-.129,2.112],[-.313,1.887]],.069,.055,jade,.011)
        g.vane([[-.043,1.317],[.039,1.317],[.179,1.936],[0,2.127],[-.172,1.936]],.093,.032,copper,.007)
        g.box(0,.114,1.662,.042,.027,.666,gold)
        stripeRing(g,0,.116,1.96,.099,.069,.022,iron,13)
        g.rod([0,.102,1.96],[0,.131,1.96],.067,amber,11)
      })
    })
  }
}

// A field of paired marks is etched on both sides of each instrument.
// Axles pass through the parent band into the next, orthogonal bearing.
function band(g,i,index){
  const r=[1.562,1.266,.992][i],w=i? .084:.097
  const inlay=index===2?light:amber
  const blue=i===1||index===1
  g.ring(0,0,0,r,r-w,.136,blue?blade:bezel,72)
  g.ring(0,0,0,r+.013,r-.023,.067,brass,72)
  g.ring(0,0,0,r-w+.017,r-w-.012,.045,i===1?copper:inlay,72)
  for(const side of [-1,1]){
    g.ring(0,0,side*.068,r-.009,r-.021,.012,gold,72)
    g.ring(0,0,side*.067,r-w+.023,r-w+.009,.009,iron,72)
  }
  const n=64-8*i
  for(let j=0;j<n;j++){
    const major=j%(n/4)===0,mark=j%4===0
    const a=TAU*j/n
    g.at([r*cos(a),r*sin(a),0],[0,0,a],()=>{
      if(mark){
        g.box(-.031,0,0,.131,.061,.178,major?iron:gold,.011)
        if(major)g.box(.013,0,0,.174,.121,.192,bezel,.021)
      }else g.box(-.051,0,0,.044,.019,.152,j%2?gold:inlay)
    })
  }
  if(i<2){
    for(let sign of [-1,1]){
      g.at([0,0,0],[0,0,(i?HALF:0)+(sign<0?PI:0)],()=>{
        axis(g,r-.135,0,0,.048,.158,iron)
        axis(g,r-.159,0,0,.081,.054,copper)
        axis(g,r-.159,0,0,.084,.018,amber)
        axis(g,r-.246,0,0,.064,.029,gold)
        axis(g,r+.081,0,0,.094,.037,brass)
        axis(g,r+.122,0,0,.067,.029,socket)
        axis(g,r+.145,0,0,.037,.019,white)
      })
    }
  }
}
function diamond(g,index){
  const n=6+index
  // A radiant inner spindle in a cage of split, polished facets.
  g.at([0,0,0],[-HALF,0,0],()=>{
    const offset=g.count
    g.turn([[-.844,.018],[0,.427],[.844,.018]],white,n)
    for(let j=offset;j<g.count;j++)g.uv[j*2]=160+n
    g.ring(0,0,0,.491,.406,.086,iron,2*n)
    g.ring(0,0,0,.496,.477,.033,amber,2*n)
  })
  for(let s of [-1,1])for(let k=0;k<n;k++){
    g.at([0,0,0],[s<0?PI:0,k*TAU/n,0],()=>{
      g.beam([0,0,.435],[0,.836,.053],.051,.051,bezel,.009)
      g.beam([0,.182,.402],[0,.702,.157],.019,.019,gold,.004)
      g.vane([[0,.389],[.126,.459],[0,.547],[-.126,.459]],.007,.057,brass,.007)
      g.rod([0,0,.512],[0,0,.554],.041,amber,8,.024)
    })
  }
}

export function solarLens(e,g,site,index){
  const {x,y,z}=site
  g.at([x,y,z],null,()=>socketBed(g))
  const rig=new Rig()
  const lower=[],crown=[]
  for(let i=0;i<8;i++){
    const t=i*PI/4
    const b=rig.bone(rig.root,[x+.614*sin(t),y+.119,z+.614*cos(t)],m=>catchArm(m,i))
    b.rotation.order='YXZ'
    b.rotation.y=t
    const c=rig.bone(b,[0,0,.934],m=>claw(m,i))
    lower.push(b)
    crown.push(c)
  }
  const hub=rig.bone(rig.root,[x,y,z],m=>{
    m.rod([0,.031,0],[0,.172,0],.516,socket,48,.441,.017)
    stripeRing(m,0,.123,0,.494,.466,.035,gold,48)
    stripeRing(m,0,.191,0,.441,.354,.044,bezel,48)
    stripeRing(m,0,.167,0,.325,.281,.02,white,48)
    m.orb(0,.159,0,.243,.036,.243,amber,24,9)
    for(let j=0;j<24;j++){
      m.at([0,0,0],[0,j*TAU/24,0],()=>m.box(0,.11,.459,.041,.094,.069,j%3?jade:brass,.009))
    }
  })
  const eye=rig.bone(rig.root,[x,y+3.371,z],m=>band(m,0,index))
  const equator=rig.bone(eye,[0,0,0],m=>band(m,1,index))
  const clock=rig.bone(equator,[0,0,0],m=>band(m,2,index))
  const prism=rig.bone(clock,[0,0,0],m=>diamond(m,index))
  rig.seal(e.scene,tex=>e.material('RIG HARD TWOSIDE PRISM',tex),site.name+' · solar lens')
  const assembly=rig.mesh
  assembly.frustumCulled=true
  assembly.geometry.boundingSphere=new Sphere(v(x,y+4.443,z),13.816)
  e.cast(assembly,2)
  const {offset,advance}=carrier(site)
  const result={base:site,eye,energy:0,index,lower,crown,hub,rig,advance,offset}
  result.update=(time,p)=>{
    const dx=x-p.x,dz=z-p.z
    const distance=hypot(dx,dz,Math.max(0.,Math.abs(p.y-y)-2.63))
    const shift=smooth(.301,3.754,offset.length())
    const near=1.-smooth(5.45,15.2,distance)*(1.-shift*.834)
    const charge=smooth(.046,.975,result.energy)
    const f=near+(1.-near)*charge
    const run=time*.639+index*2.02
    // First release the tips, then lower the clamps in opposed pairs.
    for(let i=0;i<8;i++){
      const hold=i%4*.046
      const link=1.-smooth(.146+hold,.851+hold,f)
      const tip=1.-smooth(.01+hold,.626+hold,f)
      lower[i].rotation.x=-link*(1.025+.024*sin(run+i*.785))
      crown[i].rotation.x=-tip*.987
    }
    hub.rotation.y=-.139*time-1.37*charge-1.139*f
    // An unloaded gimbal precesses gently. As the light returns to the
    // canal it tilts forward, exposing the second needle to the sky.
    const b=time*.317+index*.74
    eye.position.set(x,y+3.426+.109*sin(run)+3.346*near+2.347*charge,z).add(offset)
    eye.rotation.set(-.26+.088*sin(run)+.856*charge,.417*sin(b)+.38*index+.742*charge,.173*cos(.715*b),'YXZ')
    equator.rotation.x=.659+.248*sin(run*.576)+1.438*charge
    clock.rotation.y=.674+.506*cos(run*.8)+1.143*charge
    prism.quaternion.copy(eye.quaternion).multiply(equator.quaternion).multiply(clock.quaternion).invert()
    prism.rotateY(time*.41+charge*2.45)
    rig.flush()
  }
  result.update(0,v())
  return result
}

export function lensDeck(x,z){
  const d=hypot(x,z)
  if(d<.503)return .194
  if(d<2.214){
    const lane=d*Math.abs(sin(Math.atan2(x,z)*4))*.25
    return mix(.199,.086,smooth(.088,.233,lane))
  }
  return d<4.144?.074:.031
}
