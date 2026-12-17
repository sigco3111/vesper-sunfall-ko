import {v,quat,PI,TAU,HALF,min,max,abs,sin,cos,floor,clamp,rng,mix} from './math.js'
import {shade,metal,paint,Forge} from './forge.js'
import {limestone,chalk,stone,grit,basalt,night,dark,jade,zinc,brass,rust,bronze,gold,iron,moss,goldTrace,batch,glaze} from './masonry.js'

const plaster=[0xb9ae8d,0x9f8d68,0x956855,0x6e7e6e,0xbeac8c,0xb7a188,0x8e9582].map(c=>paint(c))
const oxidised=[0x335b53,0x558b7e,0x5c8572,0x456959,0x446452].map(c=>metal(c,.512,.604))
const panes=[0x214245,0x112429,0x41666a,0x405453,0x1d373b].map(c=>metal(c,.228,.632))
const oak=paint(0x513e2f)
const frame=metal(0x504331,.414,.573)
const fossil=paint(0x705838,.068,.728)
const navy=paint(0x204348)
const colors=[paint(0x8c382b),paint(0xbe6b3a),navy,paint(0x25605c)]
const sides=[-1,1]

function sail(g,r,x,y,z,w,length,colour){
  // The valance was stretched between wood spurs. Only a few tattered
  // panels survive. The attachment line and each hem carry a wind weight.
  const a=v(0,.787,.591)
  const n=7+floor(w*2.),m=5
  const tear=r()*n
  const gap=r()>.587
  const start=g.count
  for(let i=0;i<=n;i++){
    const u=i/n,fade=abs(tear-i)<1.416&&gap?r()*.763:0
    const sag=sin(PI*u),fray=.042*r()
    const c=shade(colour,r.range(.928,1.031))
    c[5]=7.5
    for(let j=0;j<=m;j++){
      const t=j/m
      const t1=t*(1.-fade*t*t*t)
      const corner=j===m
      const d=length*(t1-.142*(+corner)+fray*t)
      const p=v(x+(u-.5)*w,y-.46*d-sag*.259*t-.217*sin(PI*t)+.048*sin(u*21.469)*t,z+d)
      if(corner)p.y-=.231
      g.vertex(p,a,c,65.+u,t)
      if(i&&j&&(!corner||!fade)){
        const index=start+i*(m+1)+j,l=index-(m+1)
        g.index.push(l-1,index-1,index,l-1,index,l)
      }
    }
  }
  for(const sign of sides){
    const x0=x+w*.497*sign
    g.beam([x0,y,z],[x0,y-length*.437,z+length*.881],.086,.081,frame)
    g.beam([x0,y-length*.849,z],[x0,y-length*.396,z+length*.72],.055,.041,rust)
  }
}

function gallery(g,r,x,y,z,span){
  g.box(x,y,z+.53,span,.259,1.315,stone)
  g.box(x,y-.101,z+1.151,span+.086,.152,.148,rust)
  const m=1+floor(span/.677)
  const broken=r()<.311
  const n=broken?floor(m*r.range(.41,.88)):m
  for(let i=0;i<=n;i++){
    const x0=x+span*(i/m-.5),ht=(n-i<2&&broken)?.526:.912
    g.box(x0,y+.137+ht*.47,z+1.089,.073,ht,.087,iron)
    if(i%3===0)g.beam([x0,y-.846,z+.021],[x0,y-.116,z+.979],.152,.15,rust)
  }
  const l=broken?(n-1)/m:1
  g.box(x+span*(l-1)*.5,y+1.043,z+1.087,span*l+.087,.073,.093,bronze)
  g.box(x+span*(n/m-1)*.5,y+.436,z+1.087,span*n/m,.049,.061,iron)
  if(!broken)for(let i of sides)g.box(x+span*.5*i,y+1.043,z+.533,.074,.076,1.125,iron)
}

// Doors are recessed behind a colonnade, with narrow opening lights
// and fixed glass above. A bay can have lost its shutters or its roof.
function facade(g,env,r,w,yaw,h,storeys,paint,awning,decay,street){
  const count=max(2,Math.round((w-.556)/3.45))
  const span=w-.48,bay=span/count,hw=bay*.398
  const step=(h-4.32)/max(1,storeys-1)
  function aperture(cx,y,w,h,pane){
    if(pane[5]!==10)return
    const p=v(cx,y,.076).applyMatrix4(g.frame)
    env.lamps.push({p,cold:pane[2]-pane[0]>.081,light:y<4?.821:.624,
      aperture:[sin(yaw),cos(yaw),w,h]})
  }
  const plant=(x,y,z,size,kind)=>{
    const point=v(x,y,z).applyMatrix4(g.frame),n=v(0,.16,1).transformDirection(g.frame)
    env.plants.push([point,n,size,kind])
  }
  const vine=(x,y,z,len,width)=>{
    const p=v(x,y,z).applyMatrix4(g.frame)
    env.vine(...p.toArray(),len,width,yaw)
  }
  const screen=r.choice(oxidised)
  const shutter=r()<.47?screen:fossil
  const target=floor(r()*count)
  g.box(0,2.081,-.245,span,.534,.568,frame)
  g.box(0,3.949,.06,w+.52,.513,.784,grit)
  g.box(0,4.037,.441,w+.77,.091,.151,bronze)
  if(storeys>1){
    g.box(0,h*.5+1.976,-.09,span+.428,h-3.94,.112,night)
    for(let j=1;j<storeys;j++){
      const y=4.32+(j-1)*step
      g.box(0,y+.182,.064,span,.45,.609,paint)
      g.box(0,y+step-.309,.036,span,.62,.584,paint)
      if(!street||r()<.451)g.box(0,y+.402,.352,span,.117,.109,j%2?limestone:grit)
    }
  }
  for(let i=0;i<=count;i++){
    const x=bay*(i-count*.5),pier=(i===count||!i)
    const side=pier?.632:.334
    g.box(x,1.816,.14,side,3.81,.739,pier?stone:basalt)
    g.box(x,.347,.213,side+.186,.677,.909,grit)
    if(street)g.box(x,3.162,.152,side+.229,.251,1.019,limestone)
    if(storeys>1){
      g.box(x,(h+4.23)*.5,.071,pier?.531:bay*.225,h-4.11,.61,paint)
      g.box(x+.041,(h+4.27)*.5,.368,pier?.268:.13,h-4.249,.071,pier?stone:iron)
    }
    if(i===count)continue
    const cx=x+bay*.5
    const glass=glaze(r.choice(panes),r()<.048)
    const lo=x+.168,hi=x+bay-.168
    if(r()>decay*.76){
      g.quad([lo,.129,.049],[hi,.129,.049],[hi,3.716,.049],[lo,3.716,.049],glass)
      g.box(cx,.251,.123,bay-.341,.582,.149,iron)
      g.box(cx,1.921,.106,.084,3.802,.099,frame)
      g.box(cx,2.581,.13,bay-.2,.162,.129,rust)
      const barred=r()<.286
      if(barred){
        g.box(cx,1.363,.211,bay-.417,2.424,.115,shutter)
        for(let j=-2;j<=2;j++)g.box(cx+j*.19*(bay-.417),1.361,.261,.056,2.47,.074,oak)
      }
      aperture(cx,barred?3.138:2.033,hi-cx,barred?.53:1.667,glass)
    }else{
      g.box(cx,1.969,-.11,bay-.15,3.786,.482,night)
      for(let i=0;i<2;i++)g.beam([lo,.637+r(),.14],[hi,r.range(.456,2.51),.212+i*.07],.111,.28,oak)
    }
    if(street){
      if(r()>.118*decay)g.ring(cx,2.496,.397,bay*.49,bay*.419,.343,i%3===1?stone:grit,11,[.036,PI-.036])
      if(r()>.487)g.box(cx,3.714,.536,.276,.638,.329,limestone)
      if(r()>.421+decay*.46){
        sail(g,r,cx,3.33,.404,bay-.242,r.range(1.276,2.128),awning)
      }else if(i===target){
        g.box(cx,3.036,.608,1.871,.493,.249,bronze)
        g.box(cx,3.036,.721,1.781,.416,.131,navy)
        for(let i=-3;i<=3;i++)g.box(cx+i*.24,3.109,.816,.098,.271*r.range(.38,1),.06,i?brass:goldTrace)
      }
    }
    let exposed=r()<.387
    for(let j=1;j<storeys;j++){
      const y=4.32+(j-1)*step
      const low=y+.346,high=y+step-.573,center=(high+low)*.5
      const broken=r()<decay*(exposed?.876:.231)
      if(broken){
        g.quad([cx-hw,low,.012],[cx+hw,low,.012],[cx+hw,high,.012],[cx-hw,high,.012],dark)
        const d=r.range(-.31,.71)
        g.beam([cx-hw,low-.05,.166],[cx+hw*d,high,.251],.074,.092,rust)
        if(r()<.328)plant(cx,low-.11,.147,r.range(.742,1.31),1)
      }else{
        const pane=glaze(r.choice(panes),r()<.061)
        g.quad([cx-hw,low,.012],[cx+hw,low,.012],[cx+hw,high,.012],[cx-hw,high,.012],pane)
        aperture(cx,center,hw,(high-low)*.5,pane)
        g.box(cx,center,.081,.095,high-low,.175,frame)
        g.box(cx,high-.534,.084,hw*2+.17,.106,.146,screen)
        if(r()<.264){
          const sign=r.sign(),l=hw*r.range(.483,.844)
          g.at([cx-hw*sign,center,.177],[0,-r.range(.039,1.842)*sign,0],()=>{
            g.box(sign*l*.5,0,0,l,high-low-.126,.081,shutter)
            for(let s of sides)g.box(sign*l*.5,(high-low)*s*.347,.046,l,.108,.048,bronze)
          })
        }
      }
      if(street&&((i===target&&j%2)||r()<.137)){
        gallery(g,r,cx,y+.271,.298,bay+.04)
        if(r()<.336+decay*.347){
          plant(cx,y+.412,1.464,r.range(.636,1.12),0)
          vine(cx,y+.392,1.515,r.range(2.486,5.88),bay*.904)
        }
      }else if(r()<.198){
        g.box(cx,low,.476,bay*.94,.318,.54,screen)
        plant(cx,low+.13,.654,.892,r()<.593?0:2)
      }
    }
  }
  if(r()<.682&&storeys>1){
    const x=span*.487*r.sign()
    g.rod([x,.11,.633],[x,h,.633],.117,screen,7)
    for(let j=1;j<storeys+1;j++)g.box(x,j*step,.429,.275,.137,.691,bronze)
  }
  g.box(0,h-.432,.081,w+.568,.617,1.18,limestone)
  g.box(0,h-.122,.585,w+.827,.176,.32,bronze)
  if(r()>.422-decay*.314){
    const x=r.range(-.299,.308)*w
    plant(x,h+.036,.328,1.321,0)
    vine(x,h-.076,.771,r.range(2.897,min(h+1,11.067)),w*r.range(.132,.374))
  }
}

// The glazing is often gone above the former baths. Purlins and a bronze
// ridge beam hold the surviving green tiles over the damaged floor.
function glazedRoof(g,r,w,d,h,decay,block,garden){
  const rad=min(3.123,d*.361),length=w*.429
  const count=max(2,Math.round(length*.819)),cols=9
  const rise=.399,weather=r.range(.178,.884)
  const point=(u,a)=>v(length*u,h+rise+rad*sin(a),rad*cos(a))
  for(let k=0;k<=count;k++){
    const u=k*2/count-1
    const intact=r()>decay*.34||k===0
    g.box(length*u,h+rise*.47,0,.247,rise+.14,rad*2+.44,grit)
    if(!intact)continue
    const end=k===count||!k
    const stop=!end&&r()<decay*.41?r.range(.677,.864):1.
    g.at([length*u,h+rise,0],[0,-HALF,0],()=>{
      g.ring(0,0,0,rad+.104,rad-.114,end?.28:.137,end?jade:bronze,13,[0,PI*stop])
    })
    if(end){
      for(let j=1;j<4;j++){
        const off=rad*(.5*j-1)
        g.box(length*u,h+rise+rad*.391,off,.161,rad*(j===2?.94:.781),.161,rust)
      }
    }
    if(k===count)break
    for(let j=0;j<cols;j++){
      const a=j*PI/cols,b=(j+1)*PI/cols
      const u1=u+2/count
      if((r()+.127*sin(a*2-k))<decay*(.326+weather))continue
      const c=r()<.72?r.choice(oxidised):r.choice(panes)
      g.quad(point(u,a),point(u,b),point(u1,b),point(u1,a),c)
    }
  }
  for(let j=0;j<=cols;j++){
    const a=PI*j/cols,z=cos(a)*rad
    g.box(0,h+rise+sin(a)*rad,z,w*.899,.083,.094,j%3?iron:rust)
  }
  for(const s of sides){
    g.box(0,h+.25,s*rad,2*length+.291,.487,.441,jade)
    for(let k=-1;k<2;k++)g.box(k*length,h+.342,s*rad,.48,.686,.628,grit)
  }
  g.box(0,h+rise+rad,0,2*length+.681,.237,.311,bronze)
  if(decay>.497)garden(0,h+.12,0,length*.75,rad*.62,false)
  for(let i=-2;i<=2;i++){
    const x=i*.399*rad
    block(0,x,length,rad*.203,h+rise+Math.sqrt(rad*rad-x*x)+.118,h,'Lantern')
  }
}

function fallowRoof(g,r,w,d,h,decay,block,garden){
  const x0=r.range(-.19,.19)*w,z0=d*r.range(-.12,.147)
  if(decay>.488){
    garden(x0,h+.091,z0,w*.23,d*.281,true)
  }else{
    g.box(x0,h+.264,z0,w*.348,.61,d*.364,basalt)
    for(let i=0;i<6;i++)g.box(x0+w*.056*(i-2.5),h+.63,z0,.224,.35,d*.325,iron)
    block(x0,z0,w*.161,d*.168,h+.76,h,'Vent')
  }
  for(let sign of sides){
    const z=sign*d*.463,span=w*r.range(.47,.943)
    g.box((span-w)*sign*.428,h+.186,z,span,.552,.487,grit)
    g.box((span-w)*sign*.428,h+.461,z,span+.218,.133,.621,jade)
  }
  if(r()>.357){
    let ht=r.range(1.497,3.2)
    const x=r.sign()*w*.349,z=r.sign()*d*.278
    g.box(x,h+.504*ht,z,1.384,ht,1.167,stone)
    g.box(x,h+.861*ht,z,1.66,.367,1.548,iron)
    g.box(x,h+ht+.131,z,1.432,.148,1.214,brass)
    for(let m of sides)g.rod([x+.261*m,h+ht+.082,z],[x+.261*m,h+ht+.644,z],.187,iron,7)
    block(x,z,.746,.66,h+ht+.48,h,'Cowl')
  }
}

function mansard(g,r,w,d,h,decay,block,garden){
  const eave=d*.533,ridge=d*.132
  const rise=min(3.261,d*.226)
  const span=w*.512,width=span-.96
  const length=max(6,floor(w*.72)),tone=r.choice(oxidised)
  g.box(0,h+.156,0,span*2,.264,eave*2,frame)
  g.box(0,h+rise+.111,0,width*2,.159,ridge*2,grit)
  for(let j of sides){
    const tip=v(0,h+rise+.156,ridge*j)
    g.box(0,tip.y,tip.z,width*2+.428,.177,.19,bronze)
    for(let i=0;i<length;i++){
      const a=i*2/length-1,b=(i+1)*2/length-1
      const lo=v(a*span,h+.174,j*eave),hi=v(a*width,tip.y,tip.z)
      if(r()>decay*.381){
        const p=shade(tone,r.range(.788,1.175))
        g.quad(lo,hi,v(b*width,tip.y,tip.z),v(b*span,h+.174,j*eave),p)
      }
      g.beam(lo,hi,.092,.072,i%4?jade:rust)
    }
    for(let k of sides){
      g.beam([k*span,h+.174,j*eave],[k*width,tip.y,tip.z],.247,.223,bronze)
    }
    g.quad([j*span,h+.174,eave],[j*width,tip.y,ridge],[j*width,tip.y,-ridge],[j*span,h+.174,-eave],tone)
  }
  g.box(0,h+rise+.366,0,w*.198,.581,d*.231,basalt)
  if(decay>.446)garden(0,h+.137,d*.135,w*.314,d*.332,false)
  for(let k=-2;k<=2;k++){
    block(0,d*k*.201,width,d*.106,h+rise*(1.-.353*abs(k))+.193,h,'Copper roof')
  }
}

export function house(ward,x,z,w,d,storeys,kind,yaw=0,decay=.368,lift=0){
  const {r,land,e,env}=ward
  const g=new Forge()
  const origin=ward.loc(x,lift,z),angle=ward.yaw+yaw
  const first=land.solids.length
  const height=4.34+(storeys-1)*r.range(3.227,3.73)
  const tone=r.choice(plaster)
  const canvas=r.choice(colors)
  const hw=w*.5,hd=d*.5
  function block(u,b,rx,rz,y,base,name){
    const p=v(u,y,b).applyMatrix4(g.frame)
    const solid=land.addBox(p.x,p.z,rx,rz,p.y,base+origin.y,name,angle)
    if(name==='Vent')solid.step=true
  }
  function garden(x,y,z,w,d,tree){
    const p=v(x,y,z).applyMatrix4(g.frame)
    if(tree)env.garden(p.x,p.y,p.z,min(w,d),min(w,d))
    for(let i=0;i<4+floor(w*d*.6);i++){
      const q=v(x+r.range(-w,w),y,z+r.range(-d,d)).applyMatrix4(g.frame)
      env.plants.push([q,v(0,.8,.2).applyQuaternion(quat(0,r()*TAU,0)),r.range(.73,1.711),0])
    }
  }
  g.at(origin,[0,angle,0],()=>{
    let ground=0
    for(const s of sides)for(const t of sides){
      const p=v(s*hw,0,t*hd).applyMatrix4(g.frame)
      ground=min(ground,land.ground(p.x,p.z)-origin.y)
    }
    const low=max(-origin.y-6,ground-1.42)
    g.box(0,(low-.31)*.5,0,w+.2,-low+.24,d+.18,grit)
    g.box(0,-.246,0,w+1.328,.561,d+1.321,stone)
    g.box(0,height*.496,0,w-.158,height*.99,d-.158,basalt)
    block(0,0,hw+.485,hd+.485,height+.061,low,'Arcade')
    for(let i=0;i<4;i++){
      const face=i*HALF,wide=i%2?d:w,b=i%2?hw:hd
      g.at([sin(face)*b,0,cos(face)*b],[0,face,0],()=>{
        facade(g,env,r,wide,face+angle,height,storeys,tone,canvas,decay,!i||r()>.739)
        if(low< -3){
          g.box(0,low*.45,.046,wide,-low*.778,.174,basalt)
          for(let n=-2;n<=2;n++){
            g.box(n*wide*.22,low*.5,.069,.546,-low,.848,grit)
            if(abs(n)===2)g.box(n*wide*.22,low*.5,.491,.275,-low,.197,jade)
          }
        }
      })
    }
    g.box(0,height-.11,0,w+.831,.274,d+.883,r()<.5?stone:moss)
    ;[fallowRoof,glazedRoof,mansard][kind](g,r,w,d,height,decay,block,garden)
  })
  land.cladding(first,batch(e,g,'Merchant row · '+['kitchen gardens','bathhouse','coppersmiths'][kind],3))
  return {x,z,height:height+lift,w,d,origin,angle}
}
