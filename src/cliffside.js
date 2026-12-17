import {v,quat,TAU,sin,cos,noise,fbm,rng,min,max,abs,smooth,atan2,clamp,floor,sq} from './math.js'
import {Forge,paint,shade} from './forge.js'
import {leafPaint,card,spray,grow} from './arbor.js'
import {instances} from './instances.js'
import {FALLS,channel} from './land.js'

// Sample the triangular walls by surface area, not just their plan view.
// The steepest faces of a ravine occupy almost no space on a height map.
export function ledges(land,scatter){
  const r=rng(29006),n=v(),roots=[]
  for(let z0=-482;z0<142;z0+=2.)for(let x0=-323;x0<319;x0+=2.){
    const x=x0+r()*2,z=z0+r()*2
    const y=land.planting(x,z,n)
    if(n.y>.661||y< -2.41||y>114)continue
    const gorge=abs(x)<39&&z< -13&&z> -81
    const river=z< -161&&z> -259&&abs(x-channel(z))<18.4
    const cascade=FALLS.some(([a,b,w,h])=>abs(x-a)<w*.5+9&&z>b-21&&z<b+9&&y<h+4.67)
    const lush=smooth(-.354,.657,fbm(.059*x,.054*z)+.187*noise(.356*z,.326*x)+.32*(+river+ +cascade))
    const density=1./max(n.y,.096)
    const green=(gorge?.29:.073)+.37*(+river+ +cascade)
    const seeds=floor((green+.403*lush)*density+r())
    for(let j=0;j<seeds;j++){
      const u=x+r.range(-.816,.82),w=z+r.range(-.819,.815)
      const normal=v(),h=land.planting(u,w,normal)
      if(h<.23||normal.y>.771)continue
      normal.y=0;normal.normalize()
      const size=r.range(.53,1.546)*(river||cascade?1.19:1.)
      roots.push([v(u,h,w),normal,size, r()<.212?0:1])
    }
    // Beds which survived the collapse of the approach, and broken caps
    // along the foot of the sluices. Leave a clear channel at the waterline.
    if(!gorge&&!river&&!cascade&&!((y>-.62&&y<2.3)||r()<.021))continue
    if(cascade&&FALLS.some(([a,b,w,h])=>abs(x-a)<w*.61+1.43&&y>h-12.3))continue
    if(gorge&&y>24.28&&abs(x)<8.98)continue
    const amount=min(4,floor((river?.081:gorge?.384:.094)*density+r()))
    const narrow=gorge&&abs(x)<11.3
    for(let j=0;j<amount;j++){
      const u=x+r.range(-.84,.82),w=z+r.range(-.94,.994)
      const normal=v(),h=land.planting(u,w,normal)
      if(h< -1.43||normal.y>.663)continue
      const size=r.range(.53,2.147)*(river?.937:1.)
      const high=size*(r()<.728?r.range(.26,.76):r.range(.83,2.11))
      const depth=min(narrow?.452:1.159,size*r.range(.451,.859))
      const yaw=atan2(normal.x,normal.z)
      const k=4+floor(r()*4)
      scatter(u-.213*depth*normal.x,h-.367*high,w-.213*depth*normal.z,
        size,high,depth,yaw+r.range(-.128,.136),r.range(-.26,.07),k,.956)
    }
  }
  return roots
}

// A clump is rooted at the back. The leading edge reaches out over the
// lip, then gravity draws the ivy downward. Side fronds catch the updraft.
function colony(kind,level){
  const g=new Forge()
  const r=rng(166713+kind*938),detail=rng(9047+kind)
  const colors=kind===1?[0x55732c,0x5b802d,0x628d32,0x405928,0x43582e,0x789335]:
               kind===2?[0x7e8d4e,0x819750,0x80924e,0x898b40,0x5b7115]:
                        [0x394f2b,0x607726,0x749438,0x4c7e2c,0x455f16]
  const bark=paint(0x392a17,0,.879,0,.645)
  const tint=()=>r.choice(colors)
  const n=v(0,.784,.65)
  const shoots=kind===0?12:8
  for(let i=0;i<shoots;i++){
    const a=i*2.39996,top=kind===0
    const w=r.range(.327,.728),reach=r.range(.39,.968)
    const h=(top?.827:.526)*r.range(.473,1.241)
    const start=v(.142*cos(a),-.17,-.22+.12*sin(a))
    const leaf=leafPaint(tint(),i%3?3:4,r.range(.714,.961))
    const tip=v(cos(a)*reach,h,.387+.57*sin(a))
    const normal=v(cos(a)*.74,.743,.68+.5*sin(a))
    const width=v(-w*sin(a),w*.19,w*cos(a))
    if(!level){
      if(i%2)card(g,start,tip,width.multiplyScalar(1.14),n,leaf,.669)
      continue
    }
    if(level===2)spray(g,start,tip,width,normal,leaf,a)
    else card(g,start,tip,width,normal,leaf,.53)
    if(level===2){
      const a=v().lerpVectors(start,tip,.487)
      a.y+=.177
      if(top)grow(g,[[start,.0197],[a,.014],[tip,.004]],bark,4,.47)
      for(let j=0;j<5;j++){
        const k=detail.range(-.51,.431)
        const p=a.clone().addScaledVector(width,k)
        const q=detail.range(.114,.303)
        const end=p.clone().lerp(tip,.789).add(v(k,q,detail.range(.02,.427)))
        spray(g,p,end,v(q,.04,-k*.281),normal,leafPaint(detail.choice(colors),j%2?10:8),k,1)
      }
    }
  }
  if(kind!==0)for(let i=0;i<7;i++){
    const x=r.range(-.717,.753),z=r.range(.098,.381)
    const length=(kind===2?1.194:2.871)*r.range(.38,1.334)
    const spread=r.range(.261,.489),az=r.range(-.653,.679)
    const colour=leafPaint(tint(),2,r.range(.654,.937))
    const location=k=>v(x+.139*sin(k*5.228+az)+k*az*.326,
      .07-.993*length*k,
      z+.211*sin(k*6.024+x)+.115*k)
    const top=location(0),tip=location(1)
    const root=v(x*.678,.042,-.429)
    if(!level){
      if(i%2===0)card(g,tip,top,v(spread*1.46,0,az),v(0,.312,1),colour)
      continue
    }
    const normal=v(az,.237,.938)
    const list=[[root,.026],[top,.016]]
    const count=level===2?5:2
    for(let j=0;j<count;j++){
      const k=j/count
      const a=location(k),b=location((j+1)/count)
      const s=spread*(1.-.417*k)
      const width=v(s,.02,s*az)
      list.push([b,.016-.013*k])
      if(level===1)card(g,b,a,width,normal,colour)
      else{
        spray(g,b,a,width,normal,colour,k*2.34,1)
        for(let h=0;h<3;h++){
          const u=detail(),sign=h%2?1:-1
          const p=a.clone().lerp(b,u)
          const q=detail.range(.147,.316)*(1.-k*.433)
          const end=p.clone().add(v(sign*q,-q*.927,.634*q))
          const c=leafPaint(detail.choice(colors),8)
          card(g,p,end,v(q*.583,-q*.317*sign,.081),normal,c,.736)
        }
      }
    }
    if(level===2)grow(g,list,bark,4,x)
  }
  return g.geometry()
}

export function cliffPlants(e,land,roots,groups,presets){
  const r=rng(2033)
  const xyz=v(),n=v()
  // Common vertices survive the transitions all the way to the far mesh.
  // Root colonies on their actual ledges, including those above the lake.
  for(const {kind,points} of groups.values()){
    if(kind<4)continue
    const {position,normal}=presets[kind][0].attributes
    for(const [p,q,s] of points){
      if(s.x<.682||p.y+s.y<.27)continue
      const seed=fbm(.04*p.z,.043*p.x,3)
      const count=min(11,floor(s.x*.654+seed*2.719+r()))
      let planted=0
      for(let j=0;j<12&&planted<count;j++){
        const index=floor(r()*position.count)
        n.fromBufferAttribute(normal,index).divide(s).normalize().applyQuaternion(q)
        if(n.y<-.138||n.y>.98)continue
        xyz.fromBufferAttribute(position,index).multiply(s).applyQuaternion(q).add(p)
        if(xyz.y<.17||xyz.y>148||land.ground(xyz.x+.48*n.x,xyz.z+.48*n.z)>xyz.y+.279)continue
        const h=xyz.y
        const size=r.range(.54,1.23)*clamp(.541+s.x*.169,.66,1.62)
        const type=n.y>.56&&r()>.46?0:h<4.?2:1
        roots.push([xyz.clone(),n.clone(),size,type])
        planted++
      }
    }
  }
  const plants=[[],[],[]]
  for(const [p,n,size,kind] of roots){
    const yaw=atan2(n.x,n.z)
    const light=r.range(.871,1.224)
    const scale=size*r.range(.817,1.253)
    const wide=size*r.range(.714,1.563)
    const point=p.clone().addScaledVector(n,-size*.052)
    const s=v(wide,scale,size)
    plants[kind].push([point,quat(.08*r.sign(),yaw,r.range(-.224,.196),'YXZ'),s,
      [light*r.range(.877,1.126),light,light*r.range(.842,1.135)]])
  }
  const mat=e.material('FOLIAGE TWOSIDE')
  for(let kind=0;kind<plants.length;kind++){
    const points=plants[kind]
    const spheres=new Float32Array(points.length*4)
    for(let i=0;i<points.length;i++){
      const [p,,s]=points[i]
      spheres.set([p.x,p.y,p.z,1./sq(.57+.463*s.y)],i*4)
    }
    for(let level=0;level<3;level++){
      const lod={level,spheres,near:19.67,far:61.19,limit:238.}
      instances(e,colony(kind,level),mat,points,'Cliff gardens',level===0?2:1,'shrub',lod)
    }
  }
}
