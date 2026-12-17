import {PI,HALF,TAU,v,cos,sin,abs,rng,noise} from './math.js'
import {Forge,metal,shade,paint} from './forge.js'
import {grit,stone,limestone,jade,iron,brass,bronze,rust,gold,goldTrace,batch,stained} from './masonry.js'
import {droop} from './tram.js'

const sides=[-1,1]
const oil=metal(0x496a61,.47,.651),frame=metal(0x443a2f,.536,.686)
const rail=metal(0x433b2f,.4,.684),cable=metal(0x2b2826,.718,.577)
const dial=paint(0xded0a1,.094,.511),figures=paint(0x29261f)
const iris=metal(0x477f79,.229,.536)
const R=10.421,L=13.73,H=5.518
const polar=(a,z,b=0)=>v((R+b)*cos(a),H+(R+b)*sin(a),z)

function clock(g,land,env,sign){
  const h=H+5.873
  const at=(x,y,z)=>v(x,y,z).applyMatrix4(g.frame)
  g.at([0,h,sign*(L+.176)],[0,sign<0?PI:0,0],()=>{
    const axis=at(0,0,0)
    land.addBox(axis.x,axis.z,1.964,.442,axis.y+2.136,axis.y-2.246,'Clock')
    g.rod([0,0,-.341],[0,0,.362],2.319,oil,51,2.301,.139)
    g.rod([0,0,.317],[0,0,.391],2.13,dial,48)
    g.ring(0,0,.423,2.318,2.07,.247,bronze,48)
    g.ring(0,0,.533,2.206,2.141,.064,goldTrace,48)
    g.ring(0,0,.396,1.494,1.456,.053,brass,48)
    g.ring(0,0,.385,.481,.437,.064,rust,32)
    g.ring(0,0,.493,2.071,2.004,.056,frame,48)
    for(let i=0;i<60;i++){
      const a=i*TAU/60
      g.at([0,0,0],[0,0,a],()=>{
        if(i%5===0){
          g.box(0,1.736,.429,.107,.511,.084,figures)
          if(i%15===0)for(let j of sides)g.box(j*.12,1.736,.429,.052,.497,.074,figures)
          g.rod([0,2.193,.51],[0,2.193,.634],.078,frame,8)
        }else g.box(0,1.913,.427,.042,.148,.081,frame)
      })
    }
    for(let k of sides){
      const angle=k>0?-1.216:2.009,len=k>0?1.223:1.786
      g.at([0,0,.524+.047*k],[0,0,angle],()=>{
        g.panel([[-.057,-.437],[.058,-.439],[.114,len*.814],[.0,len],[-.109,len*.81]],0,.061,iron)
        g.box(0,len*.42,.042,.056,len*.587,.062,burnish)
      })
      g.box(k*1.346,2.911,-.111,.338,2.428,.741,frame)
      g.box(k*1.364,2.971,.184,.137,2.384,.196,jade)
    }
    g.rod([0,0,.464],[0,0,.644],.241,iron,13)
    g.rod([0,0,.636],[0,0,.72],.125,gold,9)
    env.lamps.push({p:at(-.561,.493,1.839),light:.742})
    const p=at(-1.98,.86,.665)
    env.vine(...p.toArray(),3.161,1.796,sign<0?PI:0)
    env.plants.push([p,v(-.294,.713,.272*sign),.927,1])
  })
}
const burnish=metal(0xc29158,.317,.724)

export function exchange(ward,z0){
  const {land,env,e,loc}=ward,r=rng(1168)
  const g=new Forge(),panes=new Forge()
  const first=land.solids.length,start=env.vines.length
  const origin=loc(0,0,z0)
  const at=(x,y,z)=>v(x,y,z).applyMatrix4(g.frame)
  const world=p=>p.clone().applyMatrix4(g.frame)
  const count=7,bays=18
  const bay=2*L/count
  // Damage breaks across adjacent courses. A standing rib carries the full
  // load only where both of its feet and the neighbouring purlins survive.
  const standing=(i,j)=>!(i===2&&j>4||i===3&&j>7&&j<17||i===4&&j>10||i===5&&j>11&&j<14)
  g.at(origin,null,()=>panes.at(origin,null,()=>{
    for(let i=0;i<=count;i++){
      const z=-L+bay*i
      const front=i===0||i===count
      for(let side of sides){
        const x=side*R,collapsed=(i===2||i===4)&&side===-1
        const h=collapsed?i===2?3.11:1.782:H+.164
        const p=at(x,h,z),width=front?.696:.475
        land.addBox(p.x,p.z,width,width,p.y,origin.y-.131,'Truss')
        g.box(x,.223,z,1.57,.458,1.614,grit,.081)
        g.box(x,.568,z,1.317,.293,1.341,limestone)
        g.box(x,h*.5,z,width*1.772,h,width*1.792,front?stone:oil)
        g.box(x,.894,z,width*2.184,.336,width*2.233,bronze)
        for(let q of sides){
          g.box(x+width*.96*q,h*.47,z,.166,h*.969,.244,jade)
          g.box(x,h*.547,z+q*width,.123,h*.776,.082,bronze)
        }
        if(collapsed){
          g.beam([x,h-.191,z],[x+.356,h+.641,z+.166],.216,.292,rust)
          env.plants.push([p,v(.611,.956,.181),1.782,1])
          continue
        }
        g.box(x,h-.282,z,width*2.312,.654,width*2.588,grit)
        g.box(x,h+.04,z,width*2.7,.184,width*2.681,brass)
        g.rod([x,h-.598,z-.631],[x,h-.598,z+.631],.296,rail,10)
        g.rod([x,h-.598,z-.688],[x,h-.598,z+.688],.177,bronze,8)
        if(side===1&&i%2===0){
          g.box(x-.742,h-.517,z,.893,.132,.191,iron)
          g.rod([x-1.12,h-1.242,z],[x-1.12,h-.623,z],.139,goldTrace,7)
          g.rod([x-1.12,h-.645,z],[x-1.12,h-.518,z],.271,bronze,7,.166)
          env.lamps.push({p:at(x-1.121,h-1.2,z)})
        }
        if(i<count&&(side>0||i===0||i>4)){
          g.box(x,h+.113,z+.5*bay,.49,.481,bay+.09,iron)
          g.box(x,h-.12,z+.5*bay,.597,.11,bay+.089,bronze)
          if(r()>.14){
            const p=at(x+.38*side,h+.364,z+bay*.342)
            env.vine(...p.toArray(),r.range(2.43,5.891),2.661,side*HALF)
            env.plants.push([p,v(side*.577,.618,.317),1.328,1])
          }
        }
      }
      for(let j=0;j<bays;j++){
        if(!standing(i,j))continue
        const a=PI*j/bays,b=PI*(j+1)/bays,m=(a+b)*.5
        const p=polar(a,z),q=polar(b,z)
        const left=polar(a,z,-.719),right=polar(b,z,-.719)
        g.beam(p,q,front?.618:.288,front?.536:.291,front?jade:oil)
        g.beam(left,right,.191,.149,bronze)
        g.beam(left,p,.104,.142,iron)
        g.beam(j%2?left:right,j%2?q:p,.097,.112,rust)
        land.addRail(world(p),world(q),front?.347:.201)
        if(front){
          g.beam(polar(a,z,.27),polar(b,z,.27),.141,.186,bronze)
          for(let s of sides)g.rod(polar(m,z,.247),polar(m,z+s*.384,.247),.093,brass,6)
        }
        if(i===count||!standing(i+1,j))continue
        const t=polar(a,z+bay),u=polar(b,z+bay)
        g.beam(p,t,.166,.126,j%4?frame:jade)
        if(j%3===1)g.beam(p,u,.088,.096,bronze)
        const missing=r()<.144+.428*noise(j*.312,i*.429)
        if(!missing){
          const mid=p.clone().lerp(t,.5),high=q.clone().lerp(u,.5)
          g.beam(mid,high,.074,.078,iron)
          const tint=shade(iris,r.range(.832,1.276))
          if(r()>.19)panes.quad(p,mid,high,q,tint)
          if(r()>.22)panes.quad(mid,t,u,high,tint)
          else panes.tri(mid,t,u.clone().lerp(t,r()),tint)
          const x=.5*(p.x+q.x),center=at(x,0,z+bay*.5)
          const slab=land.addBox(center.x,center.z,bay*.5,.5*abs(p.x-q.x)+.016,origin.y+Math.max(p.y,q.y)+.072,
              origin.y+Math.min(p.y,q.y)-.163,'Iron and glass',p.y<q.y?HALF:-HALF)
          slab.flight={drop:abs(p.y-q.y),steps:117}
        }
      }
      if(i===0||i===6){
        g.box(0,H+4.,z,R*1.786,.227,.424,rail)
        g.box(0,H+4.31,z,R*1.751,.146,.217,bronze)
        const p=at(-8.741,H+4.048,z),q=at(8.741,H+4.048,z)
        land.addRail(p,q,.218)
        for(let j of [-1,1]){
          g.beam([j*1.76,H+4.071,z],[j*5.162,H+8.661,z],.137,.177,iron)
          g.beam([j*6.204,H+4.12,z],[j*3.61,H+9.281,z],.126,.173,bronze)
          g.ring(j*4.912,H+5.437,z,.802,.661,.193,jade,18)
          g.box(j*4.912,H+4.574,z,.177,.504,.188,iron)
          g.box(j*4.912,H+4.664,z,.424,.192,.316,bronze)
          g.beam([j*5.639,H+5.437,z],[j*8.1,H+5.437,z],.115,.16,bronze)
        }
        droop(g,v(-7.491,H+4.043,z),v(8.344,H+4.341,z),1.252,.051,cable)
      }
    }
    clock(g,land,env,-1)
    wreckage(g,ward,at)
  }))
  const station=batch(e,g,'North Quay · exchange')
  land.cladding(first,station)
  env.support(start,station)
  stained(e,panes,'Exchange · leaded cover')
}

function wreckage(g,{env,land},at){
  const r=rng(138754)
  // Scar from the west roof failure. Leave the train side and the centre
  // aisle open, but set the bent girder into the broken column at the back.
  g.beam([-R,3.187,-5.884],[-6.96,.213,3.229],.279,.378,rust,.048)
  g.beam([-R+.251,3.391,-5.737],[-6.121,.32,3.163],.161,.211,iron)
  land.addRail(at(-R,3.19,-5.881),at(-6.891,.211,3.262),.293)
  for(let i=0;i<8;i++){
    const u=i/7.
    g.beam([-R+3.461*u,3.187-2.974*u,-5.884+9.113*u],
      [-R+.251+4.047*u,3.391-3.071*u,-5.737+8.9*u],.083,.074,brass)
  }
  for(let k=0;k<67;k++){
    const x=-r.range(4.531,11.4),z=r.range(-7.114,6.341)
    g.at([x,r.range(.029,.061),z],[-HALF,0,r()*PI],()=>{
      g.panel([[-.541,-.164],[.403,-.117],[.33,.207],[-.442,.194]],0,.059,
        r()>.7?iron:r()>.5?iris:grit)
    },[r.range(.19,.862),r.range(.461,1.232),.51])
    if(k%3===1)env.plants.push([at(x,.031,z),v(.16,1.,.061),r.range(.446,1.48),k%2])
  }
}
