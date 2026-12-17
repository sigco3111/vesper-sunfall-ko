import {v,TAU,HALF,PI,rng,cos,sin,min,abs} from './math.js'
import {Forge,metal,paint,glow,shade} from './forge.js'
import {goldTrace,brass,zinc,iron,bronze,gold,jade,stained} from './masonry.js'

const teal=metal(0x1b444b,.381,.658),wood=paint(0x73321c,.224,.462)
const leather=paint(0x8b4229,.061,.732)
const ink=metal(0x142328,.493,.431),walnut=paint(0x59391f,.161,.489)
const ivory=paint(0xddd5b9,.224,.547),wool=paint(0x695539,.089,.762)
const canopy=paint(0xb69567,.246,.682)
const windowpane=[0x43645d,0x417170,0x4a5853,0x416761,0x627d68].map(c=>metal(c,.227,.438))
const opal=glow(0xffda80,2.215),aqua=glow(0x8edbce,.904)
const sides=[-1,1]

function divan(g,shade){
  g.box(0,.266,0,1.872,.496,.616,teal,.059)
  g.box(0,.451,-.021,2.167,.156,.734,wood,.043)
  g.box(0,.437,.361,2.179,.071,.039,bronze)
  g.at([0,.823,-.303],[-.189,0,0],()=>{
    g.box(0,.113,0,2.073,.942,.137,wood,.056)
    g.box(0,.552,.041,2.128,.071,.193,bronze,.024)
    g.box(0,.187,-.053,1.781,.429,.101,ivory,.053)
    for(const s of sides)g.box(.629*s,.147,-.111,.081,.447,.083,bronze)
  })
  for(let j=0;j<3;j++){
    const x=(j-1)*.683
    g.box(x,.563,.047,.664,.126,.56,shade,.047)
    g.at([x,.925,-.196],[-.189,0,0],()=>{
      g.box(0,0,0,.673,.594,.137,shade,.052)
      g.box(0,.259,.078,.447,.226,.062,canopy,.031)
      g.rod([0,-.031,.046],[0,-.031,.087],.022,gold,7)
    })
  }
  for(let s of sides){
    g.rod([1.014*s,.322,.214],[1.014*s,.838,.213],.042,bronze,6)
    g.box(1.014*s,.817,.032,.126,.087,.587,walnut,.037)
  }
}

function dial(g,r,tone,angle=.57){
  g.rod([0,0,-.047],[0,0,.052],r,ink,16,r,.015)
  g.ring(0,0,.042,r*1.06,r*.872,.066,brass,20)
  g.ring(0,0,.061,r*.762,r*.631,.013,tone,21,[.176,PI*1.368])
  g.rod([0,0,.07],[r*.679*cos(angle),r*.679*sin(angle),.07],r*.053,ivory,5,r*.017)
  if(r>.126)for(let k=0;k<9;k++){
    let a=k*.506+.191
    g.rod([.611*r*cos(a),.611*r*sin(a),.07],[.491*r*cos(a),.491*r*sin(a),.07],r*.017,gold,3)
  }
  g.rod([0,0,.043],[0,0,.086],.117*r,bronze,7)
}

// The boat was stranded between crossings. The ticket gates are still
// shut, with one turnstile bent round to face the empty aisle.
function bridge(g){
  g.at([0,0,-6.843],null,()=>{
    g.box(0,.464,0,3.632,.926,.88,teal,.067)
    g.box(0,.739,.408,3.679,.14,.164,bronze,.033)
    g.box(0,.409,.441,2.766,.44,.111,ink,.042)
    g.at([0,1.041,-.011],[-.793,0,0],()=>{
      g.box(0,0,0,3.911,.873,.197,walnut,.056)
      g.box(0,0,.093,3.773,.703,.137,bronze,.042)
      for(let k=-3;k<=3;k++){
        g.at([k*.512,0,.166],null,()=>dial(g,k?.198:.296,k%3?aqua:opal,[3.9,.83,1.2,2.1,3.93,3.07,.413][k+3]))
      }
      for(let s of sides)for(let j=0;j<7;j++){
        g.box(s*(.85+.122*j),-.286,.174,.071,.061,.093,j%4?iron:opal)
      }
    })
    g.rod([0,1.01,.136],[0,1.086,.758],.157,bronze,9,.076)
    g.at([0,1.092,.691],[-.164,0,0],()=>{
      g.ring(0,0,0,.558,.503,.071,bronze,36)
      g.ring(0,0,0,.48,.452,.042,zinc)
      g.rod([0,0,-.054],[0,0,.155],.167,wood,14,.129)
      g.rod([0,0,.118],[0,0,.169],.083,gold,9)
      for(let k=0;k<9;k++)g.at([0,0,0],[0,0,TAU*k/9],()=>{
        g.rod([0,0,0],[.719,0,0],.036,brass,7,.017)
        g.rod([.565,0,0],[.718,0,0],.041,walnut,7,.038,.012)
      })
    })
    for(let s of sides)g.at([s*2.587,0,1.478],[0,s*.419,0],()=>divan(g,s===1?teal:wool))
  })
  g.at([0,0,5.454],null,()=>{
    for(let s of sides){
      g.box(1.572*s,.387,0,.224,.769,.386,ink,.042)
      g.box(1.572*s,1.017,0,.357,.677,.44,teal,.065)
      g.at([1.572*s,1.121,-.237],[0,PI,0],()=>dial(g,.109,s>0?opal:aqua))
      g.at([1.61*s,.794,0],[s>0?.54:-.132,0,s*.122],()=>{
        g.rod([0,0,0],[-s*1.12,0,0],.062,brass,9,.041)
        g.rod([0,0,0],[-s*.842,-.68,-.246],.044,zinc,8,.031)
      })
    }
    g.box(0,2.641,0,4.713,.35,.283,wood,.046)
    g.box(0,2.672,0,4.771,.073,.318,goldTrace)
  })
}

function parlor(g,env){
  g.box(0,.035,0,9.026,.084,15.671,walnut)
  g.box(0,3.416,0,9.026,.194,15.671,canopy)
  g.box(0,.089,.24,2.333,.019,14.246,leather)
  for(let i=0;i<5;i++){
    const z=(i-2)*3.179
    g.box(0,3.287,z,9.018,.246,.217,wood)
    g.box(0,3.169,z,8.957,.061,.149,bronze)
    for(const s of sides){
      g.rod([s*1.531,.094,z],[s*1.531,3.334,z],.043,brass,7)
      g.rod([s*1.531,.107,z],[s*1.531,.388,z],.119,ink,7,.073)
      const p=[s*2.681,3.061,z]
      g.box(...p,1.077,.146,.351,ink,.052)
      g.box(p[0],p[1]-.086,z,.976,.073,.289,i===1&&s>0?ivory:opal,.027)
      if((i%2===0||s<0)&&env.lamps)env.lamps.push({p:v(s*2.681,2.779,z).applyMatrix4(g.frame),light:.482})
    }
  }
  for(const s of sides){
    g.box(s*1.119,.093,0,.034,.021,14.159,bronze)
    for(let i=0;i<4;i++){
      const z=-3.486+i*2.342
      const angled=i===2&&s===1
      g.at([s*2.947,0,z],[0,i%2===1?PI:angled?.544:0,angled?-.163:0],()=>divan(g,angled?wool:leather))
      if(i%2===0){
        g.box(s*3.042,.823,z+1.138,1.472,.086,.623,walnut,.041)
        g.rod([s*3.042,0,z+1.138],[s*3.042,.827,z+1.138],.124,bronze,9)
      }
    }
    g.box(s*3.768,2.741,0,1.426,.123,15.491,wood)
    g.rod([s*3.086,2.847,-7.76],[s*3.086,2.847,7.731],.053,brass,7)
    // Lost luggage on the high racks.
    for(let j=0;j<4;j++){
      let x=3.748*s,z=(j-1.73)*3.924+s*.314
      g.box(x,2.998,z,.686,.386,.922,(j+s)%3?wool:leather,.035)
      for(let d of sides)g.box(x,3.,z+d*.277,.696,.412,.061,bronze)
    }
  }
  bridge(g)
}

// A hole in float glass leaves sheets clamped inside the putty. Construct
// the cut from each edge in pane space to preserve the glass coordinates.
function broken(g,panes,r,h,tone){
  const a=v(0,0,.023),b=v(1,0,.023),c=v(1,h,.023),d=v(0,h,.023)
  const center=v(r.range(.371,.731),r.range(.688,1.186),.023)
  const z=v(0,0,1)
  let last
  const tip=r.range(.27,.62)
  for(const [from,to,count] of [[d,a,5],[a,b,4],[b,c,6],[c,d,5]]){
    if(!last)last=d.clone().lerp(center,tip)
    for(let j=0;j<count;j++){
      const p=from.clone().lerp(to,j/count)
      const q=from.clone().lerp(to,(j+1)/count)
      const cut=q.clone().lerp(center,q.equals(d)?tip:r.range(.017,.483))
      const i=panes.count
      for(let k of [p,q,cut,last])panes.vertex(k,z,tone,k.x,k.y/h)
      panes.index.push(i,i+1,i+2,i,i+2,i+3)
      const edge=j%2?zinc:jade
      g.rod(cut,last,.006,edge,4)
      if(r()<.42)g.rod(cut,p.clone().lerp(q,r.range(.114,.813)),.003,zinc,3)
      last=cut
    }
  }
}
const leaf=[0x815831,0x653f1c,0x8c381d,0xada347,0x514d21,0x958253,0x305334].map(x=>paint(x))
function loss(g,r,center,width,env){
  const p=v(center,.642,.01).applyMatrix4(g.frame)
  const n=v(0,0,-1).transformDirection(g.frame)
  env.plants?.push([p,n,r.range(.483,.972),r.choice([0,1])])
  const t=v(center+.343,.113,-.344).applyMatrix4(g.frame)
  env.plants?.push([t,n,.763,0])
  for(let j=0;j<34;j++){
    const x=center+width*r.range(-.61,.69),z=-.117-r()**1.92*2.654
    const size=r.range(.038,.16)
    g.at([x,r.range(.081,.092),z],[0,r()*TAU,0],()=>{
      if(j%4===1){
        g.tri([.041,.005,0],[0,.002,-.035],[-size,.001,.094],r.choice([jade,iron,zinc]),v(0,1,0))
        return
      }
      const tone=r.choice(leaf)
      const A=v(0,.011,-size),B=v(size*.453,.001,.006),C=v(0,.012,.869*size),D=v(-size*.421,0,0)
      g.tri(A,C,B,tone)
      g.tri(A,D,C,shade(tone,.816))
    })
  }
}
function facade(g,panes,s,n,width,r,env){
  const d=width/n
  const base=n===11?.637:.586
  g.box(0,base*.494,-.036,width,base,.234,teal,.061)
  g.box(0,base-.044,.068,width+.016,.114,.201,brass,.027)
  g.box(0,.189,.046,width+.041,.103,.154,bronze,.027)
  g.box(0,3.211,-.012,width,.549,.242,wood,.046)
  g.box(0,2.948,.087,width,.122,.222,brass,.021)
  g.box(0,2.531,.029,width,.084,.19,iron,.026)
  g.box(0,3.271,.141,width,.059,.103,bronze)
  g.box(0,3.047,.143,width,.043,.118,teal)
  for(let j=0;j<=n;j++){
    const x=(j-.5*n)*d
    g.box(x,1.741,.037,.121,3.226,.191,bronze,.039)
    g.box(x,1.817,.139,.074,2.612,.06,s>.5?iron:jade,.015)
    g.box(x,.753,.084,.171,.441,.229,ink,.022)
    g.box(x,2.609,.083,.159,.217,.224,teal,.031)
    if(j===n)continue
    const door=n===11&&(j===1||j===8)||n===7&&s>0&&j===3
    const a=x+.029,b=x+d-.029,m=(a+b)*.5
    if(door){
      g.box(m,1.356,.193,d-.041,2.704,.144,wood,.053)
      g.box(m,1.736,.269,d-.212,1.646,.094,bronze,.037)
      g.box(m,1.736,.284,d-.283,1.529,.134,ink,.037)
      g.box(m,.459,.286,d-.214,.463,.069,teal,.062)
      g.box(m,.452,.321,d-.271,.033,.035,copper)
      g.box(m,1.79,.367,d-.361,1.342,.032,metal(0x204f51,.143,.412))
      g.box(m,1.601,.387,d-.214,.046,.021,bronze)
      g.rod([m-.434,.997,.461],[m-.434,1.433,.461],.038,brass,10)
      for(let h of [1.046,1.414])g.rod([m-.434,h,.227],[m-.434,h,.459],.043,bronze,7)
    }else{
      const breakage=n===11?(s>0?j===3||j===7:j===2||j===5):(s<0?j===3||j===4:j===1)
      const tone=r.choice(windowpane)
      const point=(x,h)=>v(x,h,.023)
      const p=point(a,base-.029),q=point(b,base-.029)
      const u=point(a,2.553),t=point(b,2.553)
      if(breakage){
        g.at([a,base-.029,0],null,()=>panes.at([a,base-.029,0],null,()=>
          broken(g,panes,r,2.582-base,tone),[b-a,1,1]),[b-a,1,1])
        loss(g,r,m,d,env)
      }else panes.quad(p,q,t,u,tone)
      if(j%3===1)g.box(m,1.349,.063,d-.084,.043,.094,brass)
      if(j%4===1){
        for(let k=0;k<6;k++)g.box(m,.318+.05*k,.134,d-.521,.032,.137,j%2?ink:bronze)
      }
    }
    if(j%4===0){
      g.box(m,2.775,.099,d-.092,.317,.163,ink)
      g.box(m,2.78,.197,d-.308,.138,.072,j===0?opal:s>0?aqua:goldTrace,.027)
      for(let k=0;k<5;k++)g.box(m+(k-2)*.154,2.803,.23,.027,.171,.037,bronze)
    }else{
      panes.quad([a,2.533,0],[b,2.533,0],[b,2.984,0],[a,2.984,0],r.choice(windowpane))
      for(let i=0;i<3;i++){
        const c=a+d*(i+.15)/3
        g.beam([c,2.551,.038],[c+.314,2.912,.038],.043,.058,bronze)
      }
    }
  }
}
const copper=metal(0xad7042,.398,.682)

export function salon(e,g,env){
  const panes=new Forge(),r=rng(27149)
  g.at([0,8.642,.068],null,()=>{
    const start=g.count
    parlor(g,env)
    // Sheltered paint sees little direct sun or runoff.
    const inv=g.frame.clone().invert(),pt=v()
    for(let i=start;i<g.count;i++){
      pt.fromArray(g.pos,i*3).applyMatrix4(inv)
      g.uv[2*i]=185
      g.uv[2*i+1]=min(4.49-abs(pt.x),7.866-abs(pt.z))
    }
    for(let s of sides){
      g.at([4.493*s,0,0],[0,HALF*s,0],()=>panes.using(g.frame,()=>facade(g,panes,s,11,15.756,r,env)))
      g.at([0,0,7.861*s],[0,s<0?PI:0,0],()=>panes.using(g.frame,()=>facade(g,panes,s,7,8.941,r,env)))
      for(let t of sides){
        g.box(s*4.468,1.741,t*7.804,.371,3.566,.393,verdigris,.092)
        g.rod([s*4.648,.561,t*7.973],[s*4.648,2.91,t*7.973],.083,brass,8,.087)
      }
    }
  })
  stained(e,panes,'Tidebearer · passenger cabin')
}
const verdigris=metal(0x49776c,.531,.639)
