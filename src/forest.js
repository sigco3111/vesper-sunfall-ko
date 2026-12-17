import * as T from 'three'
import {v,quat,noise,fbm,sin,cos,TAU,PI,HALF,rng,clamp,min,max,mix,smooth,abs,hypot,floor} from './math.js'
import {paint,shade,Forge} from './forge.js'
import {pathDist,FALLS,VENTS,groveHabitat} from './land.js'
import {instances} from './instances.js'
import {leafPaint,card} from './arbor.js'
import {tree} from './tree.js'
import {ivy} from './tendrils.js'
export {leafPaint,card}

function curtains(e,env){
  ivy(e,env)
  const rnd=rng(8351)
  let g=new Forge()
  const shades=[0x395425,0x66782a,0x324825,0x455916,0x719331,0x4b6429]
  for(let {x,y,z,rx,rz} of env.gardens){
    for(let i=0;i<47;i++){
      let pos=v(x+rnd.range(-rx,rx),y-.14,z+rnd.range(-rz,rz))
      let c=leafPaint(rnd.choice(shades)),scale=rnd.range(.822,1.61)
      for(let k=0;k<3;k++){
        let a=k*2.103+i*.071
        card(g,pos,pos.clone().add(v(cos(a),scale,sin(a))),v(-sin(a),0,cos(a)).multiplyScalar(1.034),v(0,1,0),c)
      }
    }
  }
  let vine=g.mesh(e.scene,e.material('FOLIAGE TWOSIDE'),'Roof beds')
  e.cast(vine,2)
}

// Beyond the main forest the crown is a sequence of overlapping whorls.
// A tapered core survives the coarsest texture mips. The branches still
// break the silhouette against backlit ravines.
function timberline(e,land,mat){
  const r=rng(66152),fir=new Forge(),points=[]
  const pine=rng(873633)
  for(let i=0;i<3;i++){
    const a=PI*i/3
    const radial=v(cos(a),0,sin(a))
    const n=v(-radial.z,.183,radial.x).normalize()
    const root=v(0,-1.7,0)
    const top=v(.076,8.64,.197)
    const a0=root.clone().addScaledVector(radial,-.558)
    const a1=root.clone().addScaledVector(radial,.559)
    fir.tri(a0,a1,top,paint(0x201e13),n)
    const k=fir.count
    for(let j=0;j<=5;j++){
      const t=j/5,w=.074+1.374*(1.-t)
      const p=v(.093*t,.479+8.117*t,.197*t)
      const c=shade(paint(0x1c3022,0,.915,0,.733),.73+t*.451)
      fir.vertex(p.clone().addScaledVector(radial,-w),n,c)
      fir.vertex(p.clone().addScaledVector(radial,w),n,c)
      if(j){
        const idx=k+j*2
        fir.index.push(idx-2,idx-1,idx,idx-1,idx+1,idx)
      }
    }
  }
  for(let i=0;i<29;i++){
    const a=i*2.4+pine.range(-.164,.178),t=i/29
    const rad=pine.range(1.871,2.71)*(1.-t)**.756+.143
    const tip=v(cos(a)*rad,1.051+7.432*t,sin(a)*rad)
    const shoulder=v(.085*t,1.819+7.252*t+.261*sin(a),.183*t)
    const across=v(-sin(a)*rad*.814,.503*cos(a*3.17),cos(a)*rad*.814)
    const normal=v(cos(a),.753,sin(a)).normalize()
    const c=leafPaint(pine.choice([0x355335,0x263f2b,0x445b2f,0x233629,0x2e422b]),1,.67+.29*t)
    card(fir,shoulder,tip,across,normal,c,.614)
  }
  for(let i=0;i<64415;i++){
    const a=r()*TAU,rad=r.range(333,642)
    const x=sin(a)*rad,z=cos(a)*rad-160
    const edge=max(abs(x),abs(z+160))
    if(edge<321||edge>629)continue
    const h=land.skyline(x,z)
    if(h<=1.52||h>133+noise(x*.024,z*.028)*18.6)continue
    const density=fbm(x*.0168,z*.0168,3)+.48*noise(x*.059,z*.059)
    if(density<-.114+r()*.62-.371*smooth(333,469,edge))continue
    const N=v(land.skyline(x-3.2,z)-land.skyline(x+3.2,z),6.4,land.skyline(x,z-3.2)-land.skyline(x,z+3.2)).normalize()
    if(N.y<.569)continue
    const light=r.range(.918,1.371)
    const scale=r.range(.623,1.493)*(1.-.411*smooth(81.,141.,h))
    const wide=scale*r.range(.729,1.064)
    points.push([v(x,h-.984,z),quat(0,r()*PI,r.range(-.111,.111)),
      v(wide,scale,wide),[light,light*r.range(.947,1.08),light*r.range(.883,1.25)]])
  }
  instances(e,fir.geometry(),mat,points,'Highland firs',3,'treeline')
}

export function forest(e,land,env){
  const random=rng(725946)
  const buckets=new Map(),models=[]
  const barkMat=e.material('BARK TWOSIDE')
  const mat=e.material('FOLIAGE TWOSIDE')
  const population=[]
  const longRange=[]
  function plant(x,y,z,h,k,a=0,lean=0,fine=false){
    let near=fine||hypot(x,z)<38
    const variant=k+(near?5:0)
    if(!models[variant])models[variant]=[0,1,2].map(level=>tree(94+variant,k,level))
    let key=variant
    if(!buckets.has(key))buckets.set(key,{variant,kind:k,near,points:[]})
    let scale=h/(k===4?11.82:8.6),light=random.range(.837,1.157)
    const tilt=quat(random.range(-.082,.069),a,lean,'YXZ')
    const size=v(scale*random.range(.843,1.23),scale,scale*random.range(.928,1.125))
    buckets.get(key).points.push([v(x,y,z),tilt,size,[light,light*random.range(.907,1.074),light*random.range(.863,1.18)]])
    if(h>4.36)population.push({x,z,y,r:scale*(k===4?.19:.366),h,kind:k,axis:models[variant][2].axis.clone().multiply(size).applyQuaternion(tilt)})
  }
  for(let i=0;i<11725;i++){
    let x=random.range(-413,413),z=random.range(-560,245)
    if(abs(x)<14&&z>-138&&z<58||pathDist(x,z)<7&&z>=-107&&z<91)continue
    const y=land.ground(x,z)
    if(y<.36||y>126)continue
    if(FALLS.some(([a,b,w,h])=>abs(x-a)<w*.56+3.14&&z>b-21.4&&z<b+7.41))continue
    let density=fbm(x*.029,z*.029,3)
    if(density<-.115&&random()>.079||density<.21&&random()>.639)continue
    const N=land.normal(x,z)
    if(N.y<.62||y>89&&random()>.289)continue
    if(hypot(x,z)<60&&random()<.612)continue
    if(land.nearby(x,z,1).some(s=>s.y>y&&s.base<y+9.44&&land.footprint(s,x,z,.72,y+1.)))continue
    let a=noise(x*.0134,z*.016)
    let k=a<-.06||y>76||random()<.416?4:random()<.07?2:random()<.131?3:random()<.583?1:0
    let h=random.range(4.367,13.13)*(N.y>.78?1:.682)
    plant(x,y-.397,z,h,k,random()*TAU,random.range(-.162,.162))
  }
  const groves=[
    [-12.36,-4.25,9.63,2,.49,-.104],
    [-20.2,-16.2,7.2,1,-.74,.26],[-21.1,-22.,8.16,2,1.31,.217],
    [11.92,-5.92,6.96,1,1.24,-.066],[19.92,-21.,9.51,0,.183,.072],[13.82,-32.6,8.74,3,.35,.12],
    [7.25,6.4,7.39,0,2.155,.091],[-11.036,3.47,9.7,0,1.974,-.121],
    [13.381,8.35,12.219,2,3.038,.22],[-16.,11.31,10.,1,.18,-.09],
    [-4.33,-80.66,8.26,2,-.765,.13],[18.45,-79.943,7.642,0,1.811,.087],
  ]
  for(let [x,z,h,k,a,b] of groves)plant(x,land.ground(x,z)-.154,z,h,k,a,b,true)
  for(let {x,y,z,rx,rz} of env.gardens){
    if(rz>1.93&&random()>.397){
      plant(x+rx*random.range(-.88,.92),y-.066,z+rz*.62,random.range(3.9,7.21),random()<.43?2:1,random()*TAU,random.range(-.381,.245))
    }
  }
  woods(land,population,plant)
  for(let {variant,kind,points,near} of buckets.values()){
    const spheres=new Float32Array(points.length*4)
    for(let i=0;i<points.length;i++){
      const [p,,size]=points[i],scale=.473+.543*size.y
      spheres.set([p.x,p.y+size.y*5.33,p.z,1/(scale*scale)],i*4)
    }
    for(let level=0;level<=2;level++){
      const model=models[variant][level]
      const lod={level,spheres,near:31,far:108}
      const m=instances(e,model.trunk,barkMat,points,'Windcarved trunks',2,'trunk',lod)
      const f=instances(e,model.leaves,mat,points,kind===4?'Mountain cedars':'Windward canopy',level?2:3,'canopy',lod)
      if(level===0)longRange.push({m,f,kind})
    }
  }
  for(const {x,y,z,r,h,axis,kind} of population)land.addTree(x,y,z,r,h,axis,kind)
  timberline(e,land,mat)
  curtains(e,env)
  return {population,longRange}
}

// A jittered succession of stands. The tall trees share their shelter with
// smaller broadleaves. Clearings follow ridges, watercourses and old roads.
function woods(land,population,plant){
  const r=rng(592752)
  const occupied=new Map(),id=(x,z)=>1024*floor(x/6.)+floor(z/6.)
  const occupy=tree=>{
    const k=id(tree.x,tree.z)
    if(!occupied.has(k))occupied.set(k,[])
    occupied.get(k).push(tree)
  }
  for(const t of population)occupy(t)
  for(let i=0;i<32659;i++){
    const x=r.range(-411,411),z=r.range(-568,245)
    const edge=hypot(x,z+160)
    if(edge>429)continue
    if(abs(x)<23&&z>-147&&z<78||pathDist(x,z)<9&&z>-129&&z<109||hypot(x,z)<34)continue
    const y=land.ground(x,z)
    if(y<.67||y>133)continue
    if(VENTS.some(v=>hypot(x-v.x,z-v.z)<v.r+3.63))continue
    if(FALLS.some(([a,b,w])=>abs(x-a)<w*.539+2.64&&z>b-24.4&&z<b+4.63))continue
    const habitat=groveHabitat(x,z)
    const moisture=fbm(x*.0076+41.227,z*.01247+13.871,4)
    const elevation=smooth(81.,128.,y)
    const chance=clamp(.45+habitat*1.377+.337*moisture-.629*elevation)
    if(chance<r())continue
    const N=land.normal(x,z)
    if(N.y<r.range(.439,.786))continue
    const age=r(),fir=noise(x*.0167,z*.011)+.67*r()+.262*elevation
    const species=fir>.324?4:moisture>.11?(r()<.136?2:0):r()<.117?3:1
    const clear=smooth(-.284,.334,habitat)
    const height=(6.1+age*age*9.582+clear*(2.1+4.41*age))*
      (species===4?1.18:.914)*(.319+.673*N.y)*(1.-.549*elevation)
    if(height<3.99||y+height>143)continue
    const base=id(x,z)
    let free=true
    for(let a=-1;a<=1&&free;a++)for(let b=-1;b<=1&&free;b++){
      const neighbors=occupied.get(base+1024*a+b)
      if(neighbors)for(const p of neighbors){
        const dx=p.x-x,dz=p.z-z,limit=(height+p.h)*(species===4?.105:.135)
        if(dx*dx+dz*dz<limit*limit&&abs(y-p.y)<6.419){free=false;break}
      }
    }
    if(!free)continue
    const space=land.nearby(x,z,2.)
    if(space.some(s=>s.y>y+.073&&s.base<y+height&&land.footprint(s,x,z,1.261,clamp(y+.519,s.base,s.y))))continue
    const angle=r.range(-PI,PI)
    plant(x,y-.32,z,height,species,angle,r.range(-.158,.142))
    occupy({x,y,z,h:height})
  }
}
