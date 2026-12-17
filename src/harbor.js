import {PI,HALF,TAU,quat,v,cos,sin,abs,rng} from './math.js'
import {Forge,paint,metal,shade} from './forge.js'
import {basalt,dark,night,grit,stone,limestone,jade,iron,brass,bronze,rust,goldTrace,coolTrace,batch,stripeRing,glaze} from './masonry.js'
import {droop} from './tram.js'

const sides=[-1,1]
const rail=metal(0x44342a,.486,.71),core=metal(0x424747,.399,.814),burnish=metal(0xbd8c5c,.318,.786)
const cable=metal(0x373531,.637,.687),seat=paint(0x504531),weather=paint(0x949177)
const oxide=metal(0x417064,.724,.531),verdigris=metal(0x729782,.619,.481)
const enamel=paint(0x11424a),paintwork=paint(0x913727)

function pinion(g,r,R,n,depth,primary){
  const spoke=primary?10:7
  g.rod([0,0,-depth*1.56],[0,0,depth*1.411],R*.288,rail,24,R*.277,.112)
  g.ring(0,0,0,R,R*.809,depth,primary?oxide:bronze,n*2)
  g.ring(0,0,depth*.51,R*.956,R*.881,.108,primary?brass:verdigris,n*2)
  g.ring(0,0,.066,R*.804,R*.771,depth*.682,bronze,n*2)
  g.ring(0,0,depth*.393,R*.28,R*.211,depth*1.197,burnish,28)
  g.rod([0,0,depth*1.41],[0,0,depth*1.637],R*.192,iron,9,R*.186,.054)
  g.ring(0,0,depth*1.551,R*.117,R*.071,depth*.32,primary?goldTrace:brass,24)
  for(let j=0;j<spoke;j++){
    const a=j*TAU/spoke
    g.at([0,0,0],[0,0,a],()=>{
      const w=.146*R
      g.beam([0,.183*R,0],[.106*R,.862*R,0],w,.638*depth,primary?jade:rail)
      g.beam([.093*R,.501*R,.011],[.291*R,.876*R,.014],.069*R,.466*depth,primary?jade:iron)
      g.beam([.011*R,.294*R,depth*.318],[.094*R,.752*R,depth*.318],.034*R,.091,bronze)
      g.rod([0,R*.247,depth*.958],[0,R*.247,depth*1.181],R*.028,iron,6)
    })
  }
  for(let i=0;i<n;i++){
    if(r()>.939)continue
    const a=i*TAU/n,w=R*3.086/n
    g.at([0,0,0],[0,0,a],()=>{
      g.box(0,R+.23*w,0,w*.956,w*.814,depth*.839,i%4===1?rust:rail)
      g.rod([0,R*.921,depth*.5],[0,R*.921,depth*.651],w*.191,iron,6)
    })
  }
}

function channel(g,r,width,height){
  g.box(0,height*.492,-.373,width,height*.988,.842,core)
  const n=9,step=height/n
  for(let i=0;i<n;i++){
    const y=step*(i+.5)
    g.box(0,y,.037,width-.291,step-.067,.22,shade(i%3===0?iron:basalt,r.range(.857,1.143)))
    g.box(0,y+step*.483,.14,width-.36,.107,.129,rail)
    for(let s of sides){
      g.box(2.16*s,y,.168,.521,step-.298,.118,r()<.56?oxide:jade)
      g.box(2.693*s,y,.231,.157,step-.271,.173,rust)
      g.beam([0,y+.358,.201],[s*1.325,y-.331,.201],.109,.103,bronze)
      g.beam([0,y+.549,.204],[s*.972,y+.037,.204],.086,.082,i%2===1?goldTrace:brass)
      for(let j of sides){
        g.rod([s*1.737,y+j*step*.402,.136],[s*1.737,y+j*step*.402,.242],.111,rail,6)
        g.box(s*2.193,y+j*1.123,.24,.71,.265,.173,bronze)
      }
    }
  }
  for(let sign of sides){
    const x=sign*3.345
    g.box(x,height*.5,.349,.562,height-.013,.917,basalt)
    g.box(x+sign*.296,height*.473,.791,.157,height*.942,.291,oxide)
    g.box(x-sign*.121,height*.477,.784,.181,height*.949,.309,burnish)
    g.rod([x,.348,.971],[x,height-.158,.971],.094,cable,7)
    const n=85
    for(let k=0;k<n;k++){
      const y=(k+.5)*(height-.233)/n
      g.box(x-sign*.387,y,.501,.427,.141,.481,r()<.381?core:rail)
      if(k%8===0){
        g.box(x,y,.679,.829,.361,.707,iron)
        g.box(x,y,1.023,.519,.184,.111,bronze)
        g.box(x,y,1.079,.271,.063,.06,goldTrace)
      }
    }
  }
}

export function hoist(upper,dock){
  const {land,env,e}=upper
  const g=new Forge(),r=rng(91971)
  const origin=upper.loc(0,dock.origin.y-upper.origin.y,-35.28)
  const h=upper.origin.y-origin.y,d=17.83,w=25.41
  const first=land.solids.length
  const start=env.vines.length
  const wall=land.addBox(origin.x,origin.z+d*.5,w*.5,d*.5,upper.origin.y,-4.17,'Freight lift')
  land.terrace(wall,(x,z)=>.026)
  g.at(origin,[0,PI,0],()=>{
    const high=h+8.13
    g.box(0,h-high*.5-.354,-d*.5-.368,w-.412,high,d-.752,grit)
    g.box(0,h-.419,-d*.5,w,.703,d,stone)
    g.box(0,h-.08,-d*.5,w-.344,.097,d-.342,basalt)
    const n=12,m=13
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){
      const bay=w/n,pitch=d/m
      if(r()<.073)continue
      g.box((i-n*.5+.5)*bay,h-.024-.027*r(),-(j+.5)*pitch,bay-.041,.119,pitch-.042,
        shade(j%4===2?weather:stone,r.range(.829,1.064)))
    }
    channel(g,r,6.884,h-.139)
    for(let side of sides){
      headstock(g,r,upper,side,h,d)
      g.at([side*w*.5,0,-d*.5],[0,side*HALF,0],()=>{
        g.box(0,h*.436,-.209,d,h*1.128,.283,basalt)
        for(let i=-2;i<=2;i++){
          const x=i*(d-.761)*.25
          g.box(x,h*.386,.073,.791,h*1.126,.683,stone)
          g.box(x,h*.486,.431,.198,h*.971,.279,jade)
          g.box(x,h-.964,.317,.996,1.397,.758,grit)
        }
        for(let j=1;j<5;j++)g.box(0,j*h*.196,.207,d,.571,.47,j%2===1?rust:iron)
        for(let j=0;j<3;j++){
          const p=v((j-1)*5.6,h+.049,.492).applyMatrix4(g.frame)
          env.vine(...p.toArray(),r.range(4.526,11.273),r.range(3.116,6.141),-side*HALF)
        }
      })
    }
  })
  const casing=batch(e,g,'North quay · cargo lift')
  land.cladding(first,casing)
  env.support(start,casing)
}

// Twin counterweights hung in the tall slots outside the central rack.
// The cable sheaves still move a little with the head of water above.
function headstock(g,r,{land,env,e},side,h,d){
  const x=side*8.189
  const center=v(x,0,0).applyMatrix4(g.frame)
  const top=side===1?9.224:21.39
  const high=center.y+h
  land.addBox(center.x,center.z-.602,4.064,1.45,high+.12,center.y-.733,'Counterweight')
  const rim=v(x,h, -1.041).applyMatrix4(g.frame)
  land.addBox(rim.x,rim.z,3.492,2.113,high+1.419,high-.646,'Drum')
  g.box(x,h*.485,-.193,8.627,h,.573,night)
  g.box(x,h*.46,.226,5.41,h*.91,.337,rail)
  for(let m of sides){
    const off=x+3.211*m
    g.box(off,h*.498,.613,.821,h,1.273,stone)
    g.box(off,h*.496,1.224,.219,h*.963,.411,brass)
    for(let j=0;j<=8;j++){
      const y=h*j*.1237
      g.box(off,y,.553,1.223,.472,1.617,grit)
      g.box(off,y-.171,1.376,1.437,.158,.29,bronze)
      if(j%2===0){
        g.box(off,y+.081,1.431,.491,.336,.172,rail)
        g.box(off,y+.097,1.523,.281,.137,.071,side===1?coolTrace:goldTrace)
        env.lamps.push({p:v(off,y+.081,1.889).applyMatrix4(g.frame),cold:side===1,light:.377})
      }
      if(j===2||j===5||j===8){
        const p=v(off,y,1.679).applyMatrix4(g.frame)
        env.plants.push([p,v(0,.34,-1),r.range(.741,1.827),j===2?0:1])
        env.vine(...p.toArray(),r.range(1.866,4.241),r.range(1.822,2.683),PI)
      }
    }
    g.rod([x+1.87*m,.002,.685],[x+1.87*m,h,.685],.146,core,7)
    g.rod([x+.77*m,top,.81],[x+.77*m,h,.81],.082,cable,6)
  }
  for(let j=0;j<6;j++){
    const y=top-.644-j*.893
    g.box(x,y,.817,4.103,.826,1.131,shade(j%4?grit:iron,r.range(.881,1.07)),.062)
    g.box(x,y-.318,1.374,4.013,.069,.156,j%2?bronze:jade)
    for(let s of sides)g.box(x+1.686*s,y,1.386,.491,.779,.133,bronze)
  }
  g.box(x,top,.904,4.356,.543,1.417,jade,.131)
  for(let j=-1;j<=1;j++){
    g.box(x+j*1.33,top+.28,1.219,.611,.492,.781,bronze)
    g.rod([x+j*1.33,top+.311,1.473],[x+j*1.33,top+.311,1.693],.167,iron,7)
  }
  const mask=v(x,top,1.732).applyMatrix4(g.frame)
  env.vine(...mask.toArray(),r.range(2.611,5.88),r.range(2.474,4.917),PI)
  for(let k=0;k<5;k++){
    const y=1.266+k*7.631
    g.box(x,y,.418,6.79,.456,.516,jade)
    for(let j of sides)g.beam([x+j*3.199,y+1.089,.46],[x+j*2.13,y,.376],.32,.378,bronze)
  }
  // Set the two pitch circles to the same tooth spacing.
  const a=h-5.087
  for(let big of [true,false]){
    const R=big?3.359:1.773
    const Y=big?a:a-5.314
    const n=big?36:19
    const hub=v(x,Y,2.073).applyMatrix4(g.frame)
    if(big)env.lamps.push({p:v(x,Y,3.578).applyMatrix4(g.frame),light:.642})
    const rotor=new Forge()
    pinion(rotor,r,R,n,.707,big)
    const piece=batch(e,rotor,big?'Capstan':'Pinion',2)
    piece.position.copy(hub);piece.rotation.y=PI
    const rate=side*.0793
    env.clocks.push({rotor:piece,phase:big?0:PI/n*.5,rate:big?rate:-rate*36/19})
    for(let sign of sides){
      const q=v(x+sign*3.194,Y-(big?-2.519:1.637),1.117)
      g.beam([x,Y,1.631],q,.541,.538,iron)
    }
    const p=hub.clone().add(v(-R,0,0)),q=hub.clone().add(v(R,0,0))
    land.addRail(p,q,.763)
  }
  g.box(x,h+.227,-1.19,7.49,.887,5.441,grit)
  g.box(x,h+.684,-1.19,7.852,.181,5.531,jade)
  g.rod([x-2.99,h+.944,-.303],[x+2.99,h+.944,-.303],.843,rail,16,.843,.124)
  for(let k=-3;k<=3;k++){
    const u=x+k*.716
    g.rod([u-.088,h+.944,-.303],[u+.088,h+.944,-.303],1.076,k%2?bronze:iron,17)
  }
  for(let sign of sides){
    const p=x+sign*2.713
    g.box(p,h+1.412,-1.118,1.476,1.813,2.54,stone,.179)
    g.box(p,h+2.293,-1.118,1.536,.277,2.662,bronze)
    g.box(p,h+2.51,-1.118,1.193,.249,2.196,basalt)
    g.rod([p,h+2.336,-1.118],[p,h+3.638,-1.118],.167,bronze,8)
    g.orb(p,h+3.718,-1.118,.371,.469,.371,goldTrace,12,7)
    const at=v(p,h+3.719,-1.118).applyMatrix4(g.frame)
    env.lamps.push({p:at})
    const q=v(p,h+2.,-1.119).applyMatrix4(g.frame)
    land.addBox(q.x,q.z,.672,1.136,high+2.761,high+1.151,'Bearing')
    for(let j=0;j<3;j++){
      const d=v(p+sign*r.range(-.785,.627),h+.731,r.range(-3.,-2.1)).applyMatrix4(g.frame)
      env.plants.push([d,v(0,1,.316),r.range(1.,1.89),j===1?2:0])
    }
  }
}

export function landing(dock){
  const {e,land,env,origin}=dock
  let g=new Forge()
  const first=land.solids.length
  const plant=env.vines.length
  g.at(origin,null,()=>{
    crane(g,dock)
    equipment(g,dock)
  })
  const wharf=batch(e,g,'The North Quay · wharf')
  land.cladding(first,wharf)
  env.support(plant,wharf)
  launch(dock)
}

// The steam derrick was left over the hold of the small inshore launch.
// A lattice of brass and enamelled steel carries the two winding cables.
function crane(g,dock){
  const {land,env,r}=dock
  const yaw=2.532
  g.at([-21.42,0,-7.832],[0,yaw,0],()=>{
    const loc=(x,y,z)=>v(x,y,z).applyMatrix4(g.frame)
    const base=loc(0,0,0)
    land.addCylinder(base.x,base.z,2.088,base.y+3.269,base.y-.443,'Crane')
    const p=loc(0,0,-.661)
    land.addBox(p.x,p.z,2.22,2.467,p.y+6.613,p.y+2.856,'Winch',yaw)
    g.rod([0,-.159,0],[0,.311,0],2.406,stone,21,2.308,.068)
    g.rod([0,.304,0],[0,.739,0],2.147,rail,20,2.211,.084)
    g.rod([0,.709,0],[0,2.824,0],1.943,oxide,18,1.388)
    for(let i=0;i<12;i++){
      const a=TAU*i/12
      const x=sin(a),z=cos(a)
      g.beam([x*1.976,.502,z*1.976],[x*1.438,2.857,z*1.438],.111,.336,i%2?rail:bronze)
      g.rod([x*2.017,.293,z*2.017],[x*2.017,.859,z*2.017],.119,core,6)
    }
    for(let j=0;j<4;j++){
      const h=2.357+j*.183
      stripeRing(g,0,h,0,j===2?1.881:1.771,1.11,.164,j%2?iron:brass,24)
    }
    g.box(0,3.057,-.458,4.221,.544,5.673,core,.097)
    g.box(0,3.377,-.473,4.517,.143,5.836,verdigris)
    for(let i=0;i<5;i++)g.box(0,3.694+.421*i,-2.366,3.922,.392,1.674,i===2?rail:iron,.07)
    for(let j of sides)g.rod([j*1.32,3.426,-2.664],[j*1.32,5.636,-2.664],.123,rust,6)
    g.box(0,5.598,-2.387,4.13,.247,1.883,oxide,.035)
    g.box(0,4.773,-.082,2.844,2.668,2.658,night,.108)
    g.box(0,4.197,-.082,3.312,1.428,2.969,paintwork,.114)
    g.box(0,6.227,-.045,3.744,.352,3.448,oxide,.09)
    g.box(0,6.048,-.048,3.512,.099,3.317,burnish)
    for(let i=0;i<4;i++)g.at([0,0,0],[0,i*HALF,0],()=>{
      for(let j=-1;j<2;j++)g.box(j*.938,5.492,1.448,.891,1.074,.059,j===1?enamel:jade)
      for(let j=-2;j<=2;j++)g.box(j*.757,5.449,1.523,j%2===0?.158:.088,1.362,.152,rail)
      g.box(0,5.,1.516,3.393,.114,.199,bronze)
    })
    for(let s of sides){
      const a=v(1.796*s,3.552,1.736),b=v(.511*s,14.098,14.842)
      const c=v(.716*s,15.107,.631)
      land.addRail(a.clone().applyMatrix4(g.frame),b.clone().applyMatrix4(g.frame),.617)
      land.addRail(loc(s*1.918,3.544,-1.213),c.clone().applyMatrix4(g.frame),.364)
      g.beam([s*1.918,3.544,-1.213],c,.261,.378,paintwork)
      g.beam(a,c,.219,.293,oxide)
      g.beam(a,b,.314,.336,paintwork)
      const reach=v(0,1.748,-.538)
      g.beam(a.clone().add(reach),b.clone().add(reach),.196,.269,bronze)
      for(let j=0;j<=10;j++){
        const p=a.clone().lerp(b,j/10)
        const t=p.clone().add(reach)
        g.beam(p,t,.143,.173,rail)
        if(j<10)g.beam(t,a.clone().lerp(b,(j+1)/10),.131,.161,oxide)
        if(s===1){
          g.box(0,p.y,p.z,p.x*2,.175,.183,bronze)
          g.box(0,t.y,t.z,t.x*2,.086,.087,iron)
        }
      }
      droop(g,c,b.clone().add(reach),.636,.051,cable,16)
      droop(g,c,v(s,4.498,-2.766),.473,.062,cable,11)
      g.rod([s*.164,14.856,14.947],[s*.164,4.193,14.947],.06,cable,6)
    }
    for(const [h,z,rad] of [[15.109,.631,.646],[14.918,14.627,.641],[4.192,14.947,.342]]){
      const w=rad*1.567
      g.rod([-w,h,z],[w,h,z],rad,core,12)
      for(let side of sides){
        g.at([side*w,h,z],[0,HALF,0],()=>{
          g.ring(0,0,0,rad*1.173,rad*.768,.166,bronze,16)
          g.rod([0,0,-.199],[0,0,.226],rad*.358,iron,6)
        })
      }
    }
    g.rod([0,4.019,14.947],[0,3.334,14.947],.136,rail,7)
    g.ring(.419,3.334,14.947,.537,.312,.237,burnish,15,[2.814,6.609])
    const eye=loc(0,4.01,14.947)
    land.addRail(eye,loc(0,14.748,14.947),.147)
    env.lamps.push({p:loc(.575,5.312,1.639),hot:true})
    const t=loc(.173,6.397,1.678)
    env.vine(...t.toArray(),3.976,2.56,yaw)
    env.plants.push([t,v(.483,.526,-.541),1.433,0])
  })
}

function equipment(g,{env,land,r}){
  for(let side of sides){
    const x=31.238*side
    // Soft edges of the mooring fenders sit at the high water mark.
    for(let j=0;j<6;j++){
      const u=x-side*j*4.736
      if(j===2&&side===-1)continue
      g.box(u,.094,-9.115,1.273,.243,1.629,iron,.046)
      g.rod([u,.227,-9.366],[u,1.173,-9.366],.286,rail,10,.213)
      g.rod([u,1.089,-9.366],[u,1.346,-9.366],.449,rust,12,.407,.044)
      g.rod([u-.416,.928,-9.366],[u+.416,.928,-9.366],.137,bronze,7)
      const at=v(u,.662,-9.366).applyMatrix4(g.frame)
      land.addCylinder(at.x,at.z,.318,at.y+.532,at.y-.676,'Bollard')
      const rotor=u+side*.439
      const y=r.range(-3.41,-2.493)
      g.ring(rotor,y,-10.439,.812,.481,.571,rail,16)
      g.ring(rotor,y,-10.739,.651,.599,.104,core,16)
      droop(g,v(u,.813,-9.451),v(rotor,y+.594,-10.437),.061,.094,cable)
      if(j===5)continue
      for(let s of sides){
        const pt=v(u-s*.32,-.146,-10.253)
        g.beam(pt,[u-s*.32,-5.17,-10.253],.339,.345,seat)
      }
      if(j<5&&r()>.473){
        const point=v(u-.041,.062,-10.101).applyMatrix4(g.frame)
        env.vine(...point.toArray(),r.range(1.328,4.011),r.range(1.517,2.849),PI)
      }
    }
    // Enamel posts and hanging work lights.
    for(let x0 of [7.23,28.63]){
      const x=x0*side,z=-7.994
      g.rod([x,.001,z],[x,5.347,z],.116,oxide,8,.078)
      g.rod([x,.014,z],[x,1.037,z],.269,rail,9,.21)
      g.rod([x,.928,z],[x,1.134,z],.257,goldTrace,8)
      g.rod([x,4.606,z],[x,5.269,z-1.252],.076,iron,7)
      g.rod([x,5.291,z],[x,5.291,z-2.062],.112,burnish,8)
      g.rod([x,5.38,z-1.846],[x,4.983,z-1.846],.096,cable,5)
      g.rod([x,4.942,z-1.846],[x,4.501,z-1.846],.256,goldTrace,9,.219)
      g.rod([x,5.211,z-1.846],[x,4.87,z-1.846],.144,oxide,9,.427)
      g.rod([x,4.564,z-1.846],[x,4.484,z-1.846],.293,bronze,9)
      env.lamps.push({p:v(x,4.484,z-1.846).applyMatrix4(g.frame),hot:true})
      land.addRail(v(x,0,z).applyMatrix4(g.frame),v(x,5.291,z).applyMatrix4(g.frame),.13)
    }
    if(side>0){
      droop(g,v(7.23,5.41,-8.035),v(28.63,5.41,-8.035),1.588,.038,cable)
      droop(g,v(7.23,5.13,-8.078),v(28.63,5.13,-8.078),2.031,.044,cable)
    }else{
      droop(g,v(-7.23,5.298,-8.131),v(-5.31,.094,-6.364),.826,.041,cable)
    }
  }
  for(const [x,z,n] of [[13.34,-7.,3],[22.84,-5.43,3],[24.22,-7.15,1],[-11.81,-8.62,1],[-29.486,-6.356,2]]){
    const h=n*1.017,turn=r.range(-.228,.231)
    const at=v(x,0,z).applyMatrix4(g.frame)
    land.addBox(at.x,at.z,.74,.712,at.y+h,at.y-.064,'Cargo',turn)
    g.at([x,0,z],[0,turn,0],()=>{
      for(let i=0;i<n;i++){
        const y=.547+i*1.013
        g.at([0,y,0],[.019,r.range(-.112,.142),.011],()=>{
          g.box(0,0,0,1.352,.911,1.23,r()>.6?paintwork:enamel,.14)
          for(let t of sides){
            g.box(0,.418*t,0,1.418,.144,1.351,iron,.047)
            g.box(0,.368*t,0,1.466,.083,1.376,rust,.023)
            g.box(.537*t,0,-.641,.121,.743,.087,bronze)
            for(let j=-3;j<=3;j++)g.box(j*.118,.017,t*.621,.048,.616,.055,j===1?burnish:rail)
          }
        })
      }
    })
  }
}

function launch(dock){
  const {land,env,e}=dock
  const g=new Forge(),r=rng(81763)
  const origin=v(158.2,-.226,-135.51),yaw=.237
  const first=land.solids.length
  const ribs=18
  const plank=[paint(0x70533b),paint(0x6b5237),paint(0x856a4b),paint(0x614331)]
  const sta=(u,side,row)=>{
    const beam=1.943*(1.-Math.pow(abs(u),3.518)*(.691+.272*u))
    const width=beam*(1.-.56*(1.-row)**2)
    const y=2.851*row-1.297+u*u*.631
    return v(8.191*u,y,side*width)
  }
  const pin=(x,z,rx,rz,h,base,name)=>{
    const p=v(x,h,z).applyMatrix4(g.frame)
    land.addBox(p.x,p.z,rz*cos(.272),rx,p.y,base,name,yaw+HALF,.272,p.y)
  }
  const q=quat(.272,yaw,-.097,'YXZ')
  g.at(origin,q,()=>{
    for(let side of sides){
      for(let i=0;i<=ribs;i++){
        const t=i*2/ribs-1,u=t+2/ribs
        const p=sta(t,side,.978),heel=sta(t,side,.286)
        g.beam(p,heel,.171,.148,rail)
        if(i===ribs)continue
        const q=sta(u,side,.978)
        if(!(i===13&&side<0))g.beam(p,q,.212,.186,bronze)
        if(i%2===1&&side===1){
          const t=p.clone().add(v(0,.678,0))
          g.rod(p,t,.079,bronze,6)
          if(i<ribs-1)g.beam(t,sta(u+2/ribs,side,.978).add(v(0,.678,0)),.073,.071,iron)
        }
        for(let j=0;j<7;j++){
          const d=j/7,a=(j+1)/7
          if(i===13&&side<0&&j>2||j===5&&r()<.128)continue
          const paint=j<3?core:j===5?jade:j===4?weather:r.choice(plank)
          const left=sta(t,side,a-.004),right=sta(u,side,a-.004)
          const color=shade(paint,r.range(.884,1.083))
          g.quad(sta(t,side,d),sta(u,side,d),right,left,color)
          g.quad(left,right,sta(u,side,a),sta(t,side,a),shade(color,.481))
          if(j>3){
            const p=sta(t+.0124,side,d+.069)
            g.rod(p,p.clone().add(v(0,0,.038*side)),.033,bronze,6)
          }
        }
      }
    }
    for(let s of sides){
      for(let j=0;j<7;j++){
        const d=j/7,t=(j+1)/7
        g.quad(sta(s,1,d),sta(s,-1,d),sta(s,-1,t),sta(s,1,t),j===5?jade:j===3?weather:seat)
      }
      g.beam(sta(s,-1,.978),sta(s,1,.978),.172,.195,bronze)
      g.beam([8.191*s,-.563,0],[8.191*s,2.271,0],.239,.212,rust)
    }
    for(let j=0;j<31;j++){
      const t=(j+.5)/31*2-1
      if(t>.194&&t<.681&&r()>.303)continue
      const p=sta(t,-1,.844),q=sta(t,1,.844)
      g.box(p.x,p.y,0,.518,.141,q.z-p.z-.082,r.choice(plank))
    }
    g.box(-1.897,1.907,0,4.73,1.479,2.816,enamel,.168)
    g.box(-2.181,3.092,0,4.195,1.384,2.439,night,.114)
    g.box(-2.114,3.822,0,4.717,.413,2.857,oxide,.126)
    g.box(-2.114,3.691,0,4.833,.108,2.972,bronze)
    for(let sign of sides){
      for(let j=0;j<4;j++){
        const x=-3.683+j*.986
        if(j!==1){
          const z=sign*1.288
          g.quad([x-.462,2.673,z],[x+.462,2.673,z],[x+.462,3.566,z],[x-.462,3.566,z],glaze(j===2?jade:core))
        }
        g.box(x-.47,3.023,sign*1.257,.092,1.237,.192,bronze)
        g.ring(x,1.987,sign*1.423,.243,.177,.164,bronze,11)
        g.rod([x,1.987,sign*1.376],[x,1.987,sign*1.434],.193,dark,11)
      }
      g.box(-2.114,2.536,1.387*sign,4.542,.164,.241,limestone)
    }
    g.rod([-3.16,3.811,0],[-3.16,5.914,0],.441,rail,13,.352)
    stripeRing(g,-3.16,5.583,0,.459,.329,.412,paintwork,14)
    stripeRing(g,-3.16,5.947,0,.489,.238,.232,rail,14)
    g.rod([5.84,1.071,0],[5.84,6.623,0],.119,iron,8,.082)
    g.rod([5.84,5.97,-.883],[5.84,5.97,.883],.074,bronze,6)
    droop(g,v(5.84,5.97,0),v(-2.381,3.99,0),1.699,.043,cable)
    droop(g,v(5.84,5.918,0),v(8.138,1.817,0),.441,.038,rail)
    for(let x of [-3.278,-.961])pin(x,0,1.167,1.416,4.047,origin.y+.872,'Pilot house')
    for(let i=-5;i<=5;i++){
      const u=i*.18
      pin(u*8.191,0,.745,abs(sta(u,1,.84).z),1.181+u*u*.631,-1.661,'Launch')
    }
    land.addRail(v(5.84,1.271,0).applyMatrix4(g.frame),v(5.84,6.628,0).applyMatrix4(g.frame),.136)
    for(const x of [-1.116,-2.146,-3.096]){
      const point=v(x,3.987,.942).applyMatrix4(g.frame)
      env.plants.push([point,v(.381,.649,.311),1.282,1])
    }
  })
  // The fore and aft moorings still reach the worn iron posts on the quay.
  for(let [t,x] of [[-.899,-26.502],[.916,-7.558]]){
    const start=sta(t,1,.978).applyQuaternion(q).add(origin)
    droop(g,start,dock.loc(x,.647,-9.351),1.48,.089,cable,12)
    droop(g,start.add(v(.219,0,0)),dock.loc(x,.857,-9.351),2.227,.073,seat,12)
  }
  land.cladding(first,batch(e,g,'Foundered harbor launch'))
}
