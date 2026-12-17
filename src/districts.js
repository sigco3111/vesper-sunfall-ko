import {v,quat,rng,PI,TAU,HALF,floor,abs,sin,cos,max,min,mix} from './math.js'
import {Forge,shade,paint} from './forge.js'
import {house} from './tenements.js'
import {street} from './tram.js'
import {bazaar} from './bazaar.js'
import {orangery} from './orangery.js'
import {hoist,landing} from './harbor.js'
import {exchange} from './exchange.js'
import {stone,grit,basalt,limestone,bronze,iron,jade,brass,rust,moss,batch,goldTrace,ashlar} from './masonry.js'

function site(e,land,env,x,y,z,yaw,seed){
  const rotation=quat(0,yaw,0),origin=v(x,y,z)
  const r=rng(88131+seed)
  const loc=(u,h,b)=>v(u,h,b).applyQuaternion(rotation).add(origin)
  return {e,land,env,r,origin,rotation,yaw,loc}
}

function terrace(ward,x,z,w,d,h){
  const {e,land,env,r,yaw,loc}=ward
  const first=land.solids.length
  const g=new Forge(),p=loc(x,h,z)
  const hw=w*.5,hd=d*.5
  const slab=land.addBox(p.x,p.z,hw,hd,p.y,p.y-26,'Piazza',yaw)
  g.at(p,[0,yaw,0],()=>{
    g.box(0,-13.16,0,w-.731,25.37,d-.746,grit)
    g.box(0,-.447,0,w,.779,d,stone)
    g.box(0,-.082,0,w-.217,.065,d-.217,basalt)
    land.terrace(slab,flagstones(g,ward,p,w,d))
    for(let i=0;i<4;i++){
      const theta=i*HALF,b=i%2?hw:hd,width=i%2?d:w
      g.at([sin(theta)*b,0,cos(theta)*b],[0,theta,0],()=>{
        const cols=Math.round(width/4.83),bay=width/cols
        g.box(0,-.66,0,width+.17,.18,.162,bronze)
        g.box(0,-4.29,-.18,width-.677,.309,.449,iron)
        for(let j=0;j<=cols;j++){
          const x=(j-cols*.5)*bay
          g.box(x,-12.748,-.143,.73,24.724,.784,basalt)
          g.box(x,-1.014,.065,1.008,.621,.636,grit)
          g.box(x,-2.981,.224,.267,3.269,.194,jade)
          if(j<cols&&r()<.527){
            const pt=v(x+bay*.5,-.093,.045).applyMatrix4(g.frame)
            env.vine(...pt.toArray(),r.range(2.719,8.17),bay*.786,yaw+theta)
          }
        }
      })
    }
  })
  land.cladding(first,batch(e,g,'Seawall · market terrace'))
  return slab
}

export function districts(e,land,env){
  const city=site(e,land,env,-122,31.5,-55,1.392,1)
  const plaza=terrace(city,0,-6,72,37,0)
  const height=plaza.slab
  plaza.slab=(x,z)=>abs(abs(z-1.581)-.964)<.089?.137:height(x,z)
  terrace(city,3,26.5,44,28,-5.64)
  stairs(city,plaza,1,12.5,11.51,14.61,5.64)
  house(city,-25,-15,17,14,3,2)
  house(city,-7,-16,15.8,11.51,2,1,0,.73)
  house(city,9,-16,14,12,4,0)
  house(city,24.7,-14.3,14,14,2,2,0,.662)
  house(city,26.23,5,15,10,2,0,PI,.239)
  house(city,-22.5,4.65,19,11.76,2,1,PI,.374)
  house(city,15,24,13,19,3,2,-HALF,.72,-5.64)
  house(city,-12,24,10,17,1,0,HALF,.654,-5.64)
  street(city)
  bazaar(city)
  const grove=site(e,land,env,154,59.17,-206,0,7)
  const rotunda=orangery(grove)
  terrace(grove,0,35.9,30.48,17.,-3.21)
  stairs(grove,rotunda,0,27.12,8.206,9.763,3.21)
  harbor(e,land,env)
}

function harbor(e,land,env){
  const dock=site(e,land,env,174,3.96,-117,0,44)
  const port=terrace(dock,0,0,64,20,0)
  stairs(dock,port,0,-10,10.624,11.91,4.287,PI)
  house(dock,-22,2.73,16.,11.65,3,2,PI,.61)
  house(dock,21.55,3.,17.6,11.,2,1,PI,.81)
  const upper=site(e,land,env,174,38.714,-72,0,12)
  const yard=terrace(upper,0,0,71,35,0)
  hoist(upper,dock)
  landing(dock)
  house(upper,-23.65,-7.31,20.1,15.76,5,0,0,.663)
  house(upper,23.85,-7.78,18.9,15.33,3,2,0,.617)
  house(upper,-21.,10.844,23.72,10.5,3,1,PI,.533)
  house(upper,24.56,9.264,17.,12.3,4,0,PI,.771)
  const platform=terrace(upper,-7.028,35.117,76.776,35.316,0)
  for(let area of [yard,platform]){
    const height=area.slab
    area.slab=(x,z)=>abs(abs(x+area.x-180.33)-.964)<.083?.137:height(x,z)
  }
  const halt=site(e,land,env,180.33,upper.origin.y,-72,-HALF,46)
  street(halt,true)
  house(upper,21.85,26.22,14.75,12.66,3,0,-HALF,.787)
  house(upper,22.14,43.15,14.62,12.14,6,2,-HALF,.587)
  house(upper,-23.5,27.68,15.46,13.18,4,2,HALF,.7)
  house(upper,-27.41,43.961,12.67,18.471,2,1,HALF,.49)
  house(upper,-39.48,24.721,12.391,18.32,4,0,PI,.776)
  exchange(upper,35.337)
}

const potash=paint(0x978d6f)
const pale=paint(0xaaa189)
const patina=paint(0x526055)
const stairsMetal=paint(0x3c4c4a,.657,.379)
const pair=[-1,1]

function flagstones(g,ward,p,w,d){
  const r=rng(10775+Math.round(p.x*971))
  const pitch=1.342,rows=Math.round(d/pitch),n=Math.round(w/2.193)
  const step=d/rows,bay=w/n
  const bed=new Float32Array((n+1)*rows).fill(-.047)
  for(let j=0;j<rows;j++){
    const even=j%2===0,z=step*(j+.5-rows*.5)
    const border=j===0||j===rows-1
    const strip=border||j%6===2
    for(let i=0;i<(even?n+1:n);i++){
      const start=max(-w*.5,(i-(even?.5:0))*bay-w*.5)
      const end=min(w*.5,start+(even&&!i?.5:1)*bay)
      const width=end-start,x=(start+end)*.5
      const edge=border||abs(x)>w*.5-1.317
      if(!edge&&r()<.084)continue
      const tone=strip?r.choice([grit,stone,patina]):r.choice([pale,potash,stone,stone,stone,limestone])
      const colour=shade(tone,r.range(.896,1.159))
      const height=r.range(.003,.028)
      bed[j*(n+1)+i]=height
      // The edging is built from individual broken blocks, with the
      // central courses bedded into a darker, slightly recessed grout.
      if(edge||r()<.183){
        g.at([x,height-.086,z],[-HALF+r.range(-.033,.031),0,r.range(-.017,.017)],()=>{
          ashlar(g,r,width-.034,step-.024,.172,colour,.052,r()<.39)
        })
      }else{
        const hw=width*.5-.021,hd=step*.5-.014,y=height
        const loop=[v(x-hw,y,z-hd),v(x-hw,y,z+hd),v(x+hw,y,z+hd),v(x+hw,y,z-hd)]
        g.quad(...loop,colour)
        for(let k=0;k<4;k++){
          const m=loop[k],n=loop[(k+1)%4],c=v(x,-4.783,z)
          const a=m.clone().lerp(c,.021),b=n.clone().lerp(c,.021)
          g.quad(n,m,a,b,shade(colour,.618))
        }
      }
    }
    if(strip&&!border&&r()>.216){
      for(let s of pair)g.box(0,.019,z+s*step*.358,w-.472,.066,.046,bronze)
    }
  }
  return (x,z)=>{
    const j=min(rows-1,max(0,floor((z+d*.5)/step)))
    const i=min(n,max(0,floor((x+w*.5)/bay+(j%2?.0:.5))))
    return bed[j*(n+1)+i]
  }
}

function stairs(ward,slab,x,z,w,d,drop,rot=0){
  const {e,land,env,loc,yaw}=ward
  const first=land.solids.length
  const r=rng(6718+Math.round(x+z+d*896))
  const origin=loc(x,slab.y-ward.origin.y,z)
  const g=new Forge()
  const steps=Math.round(drop/.179),rise=drop/steps,tread=d/steps
  g.at(origin,[0,yaw+rot,0],()=>{
    const center=v(0,0,d*.5).applyMatrix4(g.frame)
    const ramp=land.addBox(center.x,center.z,w*.5,d*.5,origin.y,origin.y-drop-.238,'Stair',yaw+rot)
    ramp.flight={drop,steps}
    if(!slab.stairs)slab.stairs=[]
    slab.stairs.push(ramp)
    for(let j=0;j<steps;j++){
      const y=-rise*(j+.5),b=(j+.5)*tread
      g.box(0,(y-drop)*.5-.103,b,w-.179,drop+y+.086,tread+.002,grit)
      const n=4+(j%3===1)
      for(let i=0;i<n;i++){
        const width=(w-.123)/n
        const x=width*(i+.5-n*.5)
        g.at([x,y-.088,b],[-HALF,0,0],()=>{
          ashlar(g,r,width-.016,tread-.011,.177,shade(r()<.676?pale:limestone,r.range(.932,1.081)),.033,r()<.116)
        })
      }
      if(j%7===1)g.box(0,y-.134,b+tread*.517,w-.29,.046,.041,bronze)
    }
    for(let sign of pair){
      const x=w*.5*sign
      g.beam([x,.486,0],[x,-drop+.486,d],.625,1.034,stone)
      g.beam([x,1.017,0],[x,-drop+1.017,d],.697,.133,jade)
      g.beam([x,1.103,0],[x,-drop+1.103,d],.461,.069,brass)
      const a=v(x,.426,0).applyMatrix4(g.frame),b=v(x,.426-drop,d).applyMatrix4(g.frame)
      land.addRail(a,b,.449)
      for(let k=0;k<=4;k++){
        const u=k*.25,ht=1.401-drop*u
        g.box(x,(ht-drop)*.5,d*u,.814,drop+ht,.827,grit)
        g.box(x,ht,d*u,.976,.32,1.022,stairsMetal,.072)
        g.box(x,ht-.267,d*u,.939,.105,.947,goldTrace)
        if(k===1||k===4){
          const lamp=v(x-sign*1.024,ht-.436,d*u).applyMatrix4(g.frame)
          env.lamps.push({p:lamp})
        }
        if(k%2||r()<.28){
          const p=v(x,ht-.367,d*u).applyMatrix4(g.frame)
          env.plants.push([p,v(-sign,.144,0).transformDirection(g.frame),r.range(.711,1.427),2])
        }
      }
    }
  })
  land.cladding(first,batch(e,g,'Stairs to the quays'))
}
