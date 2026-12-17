import {PI,HALF,TAU,v,cos,sin,rng,floor,clamp,mix,max,hypot,noise} from './math.js'
import {Forge,paint,shade,metal} from './forge.js'
import {grow,spray,leafPaint} from './arbor.js'
import {stone,grit,basalt,limestone,bronze,iron,jade,brass,rust,batch,goldTrace,stripeRing,stained} from './masonry.js'

const sides=[-1,1]
const glass=[0x445d53,0x588482,0x405f62,0x225456,0x295154,0x516b60,0x527473].map(c=>metal(c,.206,.536))
const verdigris=metal(0x39645d,.459,.586), patina=metal(0x694530,.489,.675)
const soil=paint(0x4c412b), honey=paint(0xb89561), cold=paint(0x78908d)
const radius=24.8,segments=20,da=TAU/segments
const point=(a,r,y)=>v(r*sin(a),y,r*cos(a))
const archBase=4.95
const level=10.52
const crown=25.15

function paving(g,ward){
  const {r,land,env,origin:p}=ward
  const slab=land.addCylinder(p.x,p.z,27.4,p.y,p.y-18.211,'Sunhouse')
  // The marble floor is laid out in concentric courses. Each one meets
  // twenty radial lines which carry the etched tide marks below the eaves.
  const courses=[],inc=1.118
  for(let j=0;j<20;j++){
    const inner=5.021+j*inc,outer=inner+inc-.031
    const count=(1+Math.round(inner*.131))*segments
    const pitch=TAU/count,splay=pitch*(j%2)*.5
    const edge=j===2||j===12||j===17
    const row=new Float32Array(count).fill(-.064)
    courses.push(row)
    for(let k=0;k<count;k++){
      const a=k*pitch+splay,b=a+pitch,loss=noise(sin(a)*inner*.317,cos(a)*inner*.317)
      if(!edge&&r()<.071-.21*loss)continue
      const y=r.range(-.008,.031),side=j<3||j===13||j===16
      row[k]=y
      const tint=shade(edge?r.choice([cold,basalt,grit,grit]):side?honey:r.choice([stone,stone,limestone,grit]),r.range(.815,1.127)+.15*loss)
      const gap=.0175/inner
      const loop=[point(a+gap,inner,y),point(a+gap,outer,y),point(b-gap,outer,y),point(b-gap,inner,y)]
      g.quad(...loop,tint)
      for(let i=0;i<4;i++){
        const m=loop[i],n=loop[(i+1)%4]
        const s=m.clone(),t=n.clone()
        s.y=t.y=-.1
        g.quad(n,m,s,t,shade(tint,.831))
      }
      if(edge&&r()<.94){
        const outer=inner+.935,inner2=inner+.762
        g.quad(point(a+.001,inner2,.033),point(a+.001,outer,.033),point(b-.001,outer,.033),point(b-.001,inner2,.033),
          r()>.081?bronze:goldTrace)
      }
    }
  }
  land.terrace(slab,(x,z)=>{
    const j=floor((hypot(x,z)-5.021)/inc),row=courses[j]
    if(!row)return .0
    return row[floor((Math.atan2(x,z)/TAU+2)*row.length-(j%2)*.5)%row.length]
  })
  g.rod([0,-18.213,0],[0,-.066,0],26.438,grit,88)
  stripeRing(g,0,-.51,0,27.425,25.396,.886,stone,120)
  stripeRing(g,0,-.931,0,27.037,25.726,.29,bronze,108)
  stripeRing(g,0,-1.71,0,26.76,25.517,1.388,basalt,108)
  for(let j=0;j<segments;j++){
    const a=da*(j+.5)
    g.at(point(a,26.459,0),[0,a,0],()=>{
      g.box(0,-7.864,0,1.454,14.486,1.584,grit)
      g.box(0,-1.37,.178,2.249,.939,1.577,limestone)
      g.box(0,-1.933,.834,1.723,.208,.533,verdigris)
      if(j%5!==0&&j%5!==4){
        const at=v(.1,0,1.041).applyMatrix4(g.frame)
        env.vine(...at.toArray(),r.range(2.469,7.61),r.range(2.221,4.612),a)
        for(let k=0;k<3;k++){
          const p=v(r.range(-1.4,1.4),-.114,1.).applyMatrix4(g.frame)
          env.plants.push([p,v(sin(a),.613,cos(a)),r.range(.71,1.426),1])
        }
      }
    })
  }
  g.rod([0,-.453,0],[0,.079,0],5.103,soil,58)
  for(let i=0;i<32;i++){
    const a=i*PI/16,b=a+PI/16
    if(i===1||i===7||i===8||i===17||i===24)continue
    const h=r.range(.35,.553)
    stripeRing(g,0,h*.5,0,5.36,4.464,h,stone,4,[a,b-.011])
    stripeRing(g,0,h,0,5.439,4.379,.157,limestone,4,[a,b-.003])
    stripeRing(g,0,h-.147,0,5.409,5.29,.089,brass,5,[a,b])
    const m=HALF-.5*(a+b)
    const p=point(m,4.943,0).add(ward.origin)
    if(i%5===0){
      g.at(point(m,4.586,h),[0,m,0],()=>{
        g.rod([0,.07,0],[0,.224,0],.291,bronze,11,.241,.036)
        g.rod([0,.195,0],[0,.302,-.066],.202,goldTrace,11,.149)
        g.rod([0,.285,-.067],[0,.362,-.089],.197,brass,11,.216)
      })
      env.lamps.push({p:point(m,4.012,h+.713).add(ward.origin),light:.761})
    }
    const stoneBlock=land.addBox(p.x,p.z,.489,.522,p.y+h+.077,p.y-.097,'Coping',m)
    stoneBlock.step=true
  }
  for(let i=0;i<69;i++){
    const t=r()*TAU,a=point(t,r.range(1.81,4.611),.062)
    env.plants.push([a.add(ward.origin),point(t,.52,1).normalize(),r.range(.755,2.021),i%3===1?1:0])
  }
  env.garden(p.x,p.y+.176,p.z,3.31,2.413)
  return slab
}

// Each bay has a pointed keystone with rain channels in the flutes and a
// fanlight above the impost. The west wall fell away from the copper ribs.
const gap=i=>[14,15,16,17,7].includes((i+segments)%segments)
const scar=i=>gap(i)||gap(i+1)||gap(i-1)
function arcade(g,ward){
  const {origin,r,land,env}=ward
  const rr=radius*cos(da*.5),half=radius*sin(da*.5)
  for(let i=0;i<segments;i++){
    const a=i*da,b=a+.5*da
    const at=point(b,radius,0)
    const p=at.clone().add(origin)
    const broken=gap(i)&&gap(i+1)
    const height=broken?i===15?.432:i===14?3.478:6.592:level+.368
    const footing=land.addBox(p.x,p.z,.874,1.114,p.y+height,p.y-1.86,'Buttress',b)
    footing.step=height<.85
    g.at(at,[0,b,0],()=>{
      g.box(0,.216,0,2.256,.445,2.654,grit,.076)
      if(height<=.47)return
      g.box(0,.616,0,1.908,.428,2.319,stone)
      g.box(0,.872,0,1.741,.127,2.149,brass)
      g.box(0,(height+.855)*.5,0,1.234,height-.855,1.635,grit,.145)
      if(!broken){
        g.box(0,archBase-.431,0,1.724,.437,2.646,stone)
        g.box(0,archBase-.184,0,1.917,.127,2.858,bronze)
        g.box(0,level-.573,0,2.006,1.617,2.718,stone)
        g.box(0,level-.116,0,2.363,.237,3.054,jade)
        g.box(0,level+.213,0,2.269,.349,2.829,grit)
      }
      for(let side of sides){
        const z=side*.849
        g.rod([0,.843,z],[0,height,z],.421,limestone,9,.299)
        g.box(0,(height+.81)*.5,1.21*side,.149,height-.991,.068,jade)
        for(let j of sides)g.rod([j*.628,.894,z*.77],[j*.628,height-.402,z*.77],.139,bronze,6,.109)
        if(broken){
          g.rod([.383,height-.176,z*.561],[.561,height+.688,z*.6],.057,rust,6)
          continue
        }
        g.box(0,level-.726,1.411*side,.816,1.411,.358,bronze)
        g.ring(0,level-.68,1.592*side,.474,.349,.17,limestone,11)
        g.rod([0,level-.68,1.467*side],[0,level-.68,1.683*side],.219,i%3===1?goldTrace:brass,8)
        g.box(0,archBase-.903,side*1.217,.626,.213,.927,iron)
        g.rod([0,archBase-1.741,side*1.521],[0,archBase-.987,side*1.521],.149,goldTrace,6)
        g.rod([0,archBase-1.858,side*1.521],[0,archBase-1.704,side*1.521],.233,bronze,6)
        env.lamps.push({p:v(0,archBase-1.217,side*1.849).applyMatrix4(g.frame),
          light:side<0?(i%3===0?.902:.563):.525})
      }
      if(r()<.889||broken){
        const h=broken?height:level+.332,sign=i%2?1:-1
        const p=v(0,h,sign*(broken?.87:1.582)).applyMatrix4(g.frame)
        env.vine(...p.toArray(),h*r.range(.381,1.031),r.range(1.279,2.141),b+(sign>0?0:PI))
        env.plants.push([p,point(b,sign*.5,.764),r.range(1.437,2.17),1])
      }
    })
    if(gap(i))continue
    const width=2*half
    const center=point(a,rr,0)
    g.at(center,[0,a,0],()=>{
      const span=half-.723
      g.ring(0,archBase,0,span+.622,span,1.43,stone,18,[0,PI])
      g.ring(0,archBase,0,span+.161,span-.039,1.63,verdigris,18,[0,PI])
      for(let n=0;n<13;n++){
        const a=n*PI/13,b=a+PI/13
        const keystone=n===6
        g.ring(0,archBase,0,span+(keystone?.911:.766),span+(keystone?-.131:.212),1.673,keystone?bronze:n%3===0?stone:limestone,2,[a+.005,b-.005])
        if(n%2){
          const c=(a+b)*.5,h=archBase+sin(c)*(span+.524),x=cos(c)*(span+.524)
          g.rod([x,h,-.882],[x,h,.882],.118,bronze,5)
        }
      }
      g.box(0,level-.117,0,width+.288,.614,1.914,grit)
      g.box(0,level+.201,0,width+.45,.193,2.121,verdigris)
      for(let side of sides)g.box(0,level-.312,side*.94,width+.12,.136,.131,brass)
      for(let j=-5;j<=5;j++){
        const x=j*.552
        const rise=archBase+Math.sqrt((span+.442)**2-x*x)
        g.box(x,(rise+level)*.5,0,.087,level-rise,.361,bronze)
        const edge=x+.542
        if(j===5||r()<.372)continue
        const y=archBase+Math.sqrt((span+.442)**2-edge*edge)
        g.quad([x,rise,0],[edge,y,0],[edge,level,0],[x,level,0],r.choice(glass))
      }
      if(i%5!==0&&r()>.518){
        for(let k=-1;k<=1;k++){
          const p=v(k*1.032,level+.39,-1.014).applyMatrix4(g.frame)
          env.plants.push([p,point(a,-.42,.878),r.range(1.016,2.117),k?0:1])
        }
        const p=v(.317,level+.173,-1.13).applyMatrix4(g.frame)
        env.vine(...p.toArray(),r.range(3.822,9.441),r.range(3.,6.165),a+PI)
      }
      const c=center.clone().add(origin)
      land.addBox(c.x,c.z,half,.876,c.y+level+.342,c.y+archBase+span-.137,'Acanthus',a)
      for(let sign of sides){
        const x=half*.69*sign
        const q=point(a+HALF,x,0).add(c)
        land.addBox(q.x,q.z,.531,.77,q.y+archBase+span,q.y+archBase+1.152,'Archivolt',a)
      }
    })
  }
}

// The rib follows a quarter ellipse. Purlins split every meridian into
// twelve independently glazed bays. Dropping a few whole runs lets the
// broken edge read from the other side of the reservoir.
function winterGlass(g,ward,panes){
  const {origin,r,env,land}=ward
  const span=radius-8.6,dy=crown-level
  const curve=(a,t,d=0)=>point(a,8.6+(span+d)*cos(HALF*t),level+(dy+d)*sin(HALF*t))
  const count=12
  for(let i=0;i<segments;i++){
    const a=da*i,b=a-da*.5,c=a+da*.5
    const short=gap(i)&&gap(i+1)
    const broken=i===6||i===7||i===17||i===13
    const cut=broken?r.range(.231,.76):1.
    if(!short){
      for(let j=0;j<count;j++){
        const lo=j/count,hi=(j+1)/count
        if(lo>cut)break
        const p=curve(c,lo),q=curve(c,hi)
        g.beam(p,q,.452,.453,verdigris)
        const s=curve(c,lo,-.753),t=curve(c,hi,-.753)
        g.beam(s,t,.246,.221,bronze)
        g.beam(p,s,.153,.204,iron)
        g.beam(j%2?p:q,j%2?t:s,.119,.107,i%2===0?bronze:iron)
        if(broken||i%2===0)g.rod(curve(c,lo,.238),curve(c,hi,.238),.117,brass,6)
        if(broken||gap(i)||gap(i+1))land.addRail(p.add(origin),q.add(origin),.391)
      }
      g.at(point(c,radius,level),[0,c,0],()=>{
        g.rod([0,-.46,1.086],[0,3.191,1.086],.291,bronze,7,.171)
        g.rod([0,3.161,1.086],[0,4.936,1.086],.258,brass,7,.021)
        g.orb(0,3.08,1.086,.358,.554,.358,verdigris,8,6)
        g.rod([0,1.023,.054],[0,2.828,1.086],.132,bronze,6)
      })
    }
    if(gap(i))continue
    const top=scar(i)?max(3,floor(cut*count)):count
    const end=r.range(.176,.538)+(scar(i)?.239:0)
    const subdivisions=4
    for(let j=0;j<top;j++){
      const lo=j/count,hi=(j+1)/count
      const inner=8.6+span*cos(HALF*hi),outer=8.6+span*cos(HALF*lo)
      const high=level+dy*sin(HALF*hi),low=level+dy*sin(HALF*lo)
      const mid=(inner+outer)*.5
      const support=point(a,mid*.993,0).add(origin)
      const panel=land.addBox(support.x,support.z,mid*.158,(outer-inner)*.5+.097,origin.y+high+.218,
        origin.y+low-.382,'Glass',a)
      panel.flight={drop:high-low,steps:128}
      if(j%3===0)g.beam(curve(b,lo,-.53),curve(c,lo,-.53),.27,.246,patina)
      for(let k=0;k<subdivisions;k++){
        const t=mix(b,c,k/subdivisions),t1=t+da/subdivisions
        const p=curve(t,lo),q=curve(t,hi),m=curve(t1,hi),n=curve(t1,lo)
        const keep=j===0||j%4===1||r()>end*.488
        if(keep)g.beam(p,n,.128,.121,j%3===0?bronze:iron)
        if(!k||r()>.112)g.beam(p,q,.137,.126,k===2?jade:iron)
        if(keep&&r()+.171*noise(t*7.,j*.617)>end){
          const tone=r.choice(glass)
          const c=shade(tone,r.range(.731,1.224))
          if(r()<.248){
            const v=q.clone().lerp(m,r.range(.217,.829))
            panes.tri(p,q,v,c)
            if(r()<.782)panes.tri(m,n,m.clone().lerp(p,r.range(.12,.761)),c)
          }else{
            panes.quad(p,q,m,n,c)
            if((k+j)%5===1)g.beam(p,m,.06,.059,brass)
          }
        }
      }
    }
    if(top<count)continue
    const p=point(a,8.6*cos(da*.5),0)
    g.at(p,[0,a,0],()=>{
      const w=8.6*sin(da*.5)*2
      g.box(0,crown,0,w+.191,1.092,1.218,iron)
      g.box(0,crown+.518,0,w+.343,.212,1.434,bronze)
      g.box(0,crown-.586,0,w+.327,.299,1.407,jade)
      g.box(0,crown-.678,0,w*.735,.181,1.558,goldTrace)
      if(i%2===0)env.lamps.push({p:v(0,crown-1.183,-1.326).applyMatrix4(g.frame),light:.861})
      if(i%4===0){
        const p=v(.214,crown-.461,-.811).applyMatrix4(g.frame)
        env.vine(...p.toArray(),r.range(5.517,13.768),3.31,a+PI)
        env.plants.push([p,point(a,-1,.348),2.,1])
      }
      const p=v(0,0,0).applyMatrix4(g.frame)
      land.addBox(p.x,p.z,w*.5,.67,origin.y+crown+.601,origin.y+crown-.701,'Rim',a)
    })
  }
}

export function orangery(ward){
  const {e,land,env,origin}=ward
  let g=new Forge(),first=land.solids.length
  const start=env.vines.length
  let rotunda
  g.at(origin,null,()=>{
    rotunda=paving(g,ward)
    arcade(g,ward)
  })
  const wall=batch(e,g,'Orangery · portico')
  land.cladding(first,wall)
  env.support(start,wall)
  first=land.solids.length
  const high=env.vines.length
  g=new Forge()
  const panes=new Forge()
  g.at(origin,null,()=>panes.at(origin,null,()=>winterGlass(g,ward,panes)))
  stained(e,panes,'Orangery · green glazing')
  const glazing=batch(e,g,'Orangery · radial glazing')
  land.cladding(first,glazing)
  env.support(high,glazing)
  copperBeech(ward)
  return rotunda
}

// A wind-scoured copper beech. The western limb grew sideways through a
// collapsed section. The others turn upwards to reach the crown opening.
function copperBeech({e,land,origin,env}){
  const r=rng(163383),twigs=rng(62464)
  const g=new Forge(),leaves=new Forge()
  const palette=[0xb53314,0xb54114,0x823513,0xcd4c12,0x973225,0xcb6b22,0xc86216]
  const bark=paint(0x594838), fork=paint(0x674d3d)
  const spine=t=>v(.798*sin(6.447*t)+.621*sin(t*17.71)*t,34.8*t,1.361*sin(t*8.616))
  const nodes=[]
  for(let i=-1;i<=32;i++){
    const t=i/32
    nodes.push([spine(t),.241+1.42*(1-t)+.886*max(0,1-t*8.)**3])
  }
  grow(g,nodes,bark,31,0)
  for(let j=0;j<7;j++){
    const p=spine(j/7).add(origin),next=spine((j+1)/7).add(origin)
    land.addTree(p.x,p.y,p.z,1.556-j*.181,39.-j*4.971,next.sub(p),2)
  }
  for(let i=0;i<19;i++){
    const a=r.range(-.11,.099)+i*2.399962
    const h=r.range(2.816,8.165),d=r.range(.457,.87)
    const nodes=[[spine(h/34.8),d*.42],[point(a+.223,1.34,h*.831),d*.615],
      [point(a,1.671,2.201),d*.967],[point(a-.182,2.273,.717),d*.897],
      [point(a,3.718,.107),d*.457],[point(a-.136,4.676,.017),d*.069]]
    grow(g,nodes,shade(bark,r.range(.883,1.196)),13,a)
    const p=point(a,2.215,.461).add(origin)
    env.plants.push([p,point(a,.834,.557),r.range(.721,1.478),1])
  }
  function scatter(root,start,tint,a,open){
    const dir=root.clone().sub(start).normalize()
    const random=twigs
    for(let i=0;i<10;i++){
      const angle=a+i*2.39996+random.range(-.38,.36)
      const side=point(angle,1,random.range(-.55,.774))
      const reach=random.range(.94,2.27)*open
      const q=root.clone().addScaledVector(side,reach).addScaledVector(dir,reach*.446)
      const h=root.clone().lerp(q,.39)
      h.y+=random.range(.04,.382)
      if(i%2===1)grow(g,[[root,.021],[h,.018],[q,.005]],fork,3,angle)
      const base=shade(tint,random.range(.878,1.073))
      spray(leaves,root,q,point(angle+HALF,reach*.62,random.range(-.43,.515)),side,base,angle,2)
      for(let j=0;j<4;j++){
        const t=(1.+j)*.2413
        const p=root.clone().lerp(q,t)
        const d=angle+(j%2?1:-1)*random.range(.462,1.133)
        const width=random.range(.668,1.271)
        const n=point(d,1,random.range(-.924,.916)).addScaledVector(dir,.378)
        const b=shade(base,random.range(.863,1.232))
        b[5]=10
        spray(leaves,p,p.clone().addScaledVector(n,width),point(d+HALF,width*.45,random.range(-.36,.37)),n,b,angle+d,1)
      }
    }
  }
  for(let i=0;i<16;i++){
    const t=i/16
    const out=i===0||i===3
    const a=out?-1.29-.147*i:i*2.399966+.574+r.range(-.294,.297)
    const start=spine(.298+t*.673)
    const span=r.range(11.601,18.447)*(1.-.463*t)
    const top=out?22.53+i*2.714:r.range(32.74,38.47)+t*3.688
    const reach=out?16.134:span*.869
    const nodes=[[start,.932-.374*t]]
    for(let j=1;j<=9;j++){
      const u=j/9
      const progress=out?u**.92:.372*u+.628*u**2.74
      const x=reach*progress
      const y=mix(start.y,top,1.-(1.-u)**1.627)+sin(u*16.15+a)*.361
      const p=point(a+.228*sin(u*5+a),x,y)
      p.x+=start.x*(1.-u);p.z+=start.z*(1.-u)
      nodes.push([p,(.918-.31*t)*(1-u*.911)])
    }
    grow(g,nodes,shade(bark,r.range(.823,1.136)),15,a)
    for(let j=5;j<=9;j++){
      const p=nodes[j][0],turn=j%2?1:-1
      const az=a+turn*r.range(.612,1.442)
      const height=r.range(1.46,4.739)
      const q=p.clone().add(point(az,r.range(1.52,3.061),height*.371))
      const b=q.clone().add(point(az+.37,r.range(1.163,3.159),height*.606))
      const m=q.clone().lerp(b,.517).add(v(.376,-.328,.431))
      grow(g,[[p,.201],[q,.144],[m,.087],[b,.053]],fork,7,az)
      for(let k=0;k<=4;k++){
        const n=q.clone().lerp(b,k*.25)
        const d=az+(k%2?1:-1)*r.range(.613,1.821)
        const tip=n.clone().add(point(d,r.range(1.246,2.883),r.range(.41,2.643)))
        const joint=n.clone().lerp(tip,.629).add(v(.234,-.209,.14))
        grow(g,[[n,.086],[joint,.057],[tip,.021]],fork,5,d)
        const pigment=leafPaint(r.choice(palette),5,clamp(.937+(tip.y-35.)*.029,.57,1.))
        scatter(tip,n,pigment,d,r.range(.737,1.477))
      }
    }
  }
  const trunk=batch(e,g,'Copper beech · heartwood',3,'BARK TWOSIDE')
  const canopy=batch(e,leaves,'Copper beech · October',3,'FOLIAGE TWOSIDE')
  trunk.position.copy(origin)
  canopy.position.copy(origin)
}
