import {ShapeUtils,Vector2} from 'three'
import {v,TAU,PI,HALF,sin,cos,abs,max,min,mix,clamp,hypot,floor,sqrt} from './math.js'
import {Forge,shade,tint} from './forge.js'

// A more precise set of cutters for the single articulated mesh. Fillets
// share their tangent with the face on either side, so a glint travels
// continuously around a rolled edge as the animal turns.
const cache=new Map()
function wheel(n,arc){
  if(!arc&&cache.has(n))return cache.get(n)
  const [a,b]=arc||[0,TAU]
  const c=[]
  for(let i=0;i<(arc?n+1:n);i++)c.push([cos(mix(a,b,i/n)),sin(mix(a,b,i/n))])
  if(!arc)cache.set(n,c)
  return c
}
const V2=(x,y)=>new Vector2(x,y)
const rimTone=(mat)=>[mat[0]*.846,mat[1]*.866,mat[2]*.89,max(mat[3],.661),min(.327,mat[4]),mat[5],mat[6]]
const stitch=(g,one,two,n,arc,reverse=false)=>{
  const list=g.index,m=arc?n+1:n
  for(let i=0;i<n;i++){
    const j=(i+1)%m
    if(reverse)list.push(one+i,two+i,one+j,two+i,two+j,one+j)
    else list.push(one+i,one+j,two+i,two+i,one+j,two+j)
  }
}
const trim=(cap,r)=>min(cap*.326,r)
const radiance=p=>p[5]>.219
const fineEdge=(p,r)=>radiance(p)?0:min(.012,.032*r+.0006)

export class Fabricator extends Forge{
  constructor(vertices=585000,triangles=975000){
    super(true,vertices,triangles)
  }
  orb(x,y,z,w,h,d,p,n=12,m=8){
    const r=max(w,h,d)
    const spokes=r>.136?32:r>.074?26:r>.041?18:n
    return super.orb(x,y,z,w,h,d,p,max(n,spokes),max(m,floor(spokes*.625)))
  }

  // Form a continuous rolled shell through a sequence of cross sections.
  // Each octagonal station keeps its flats and rounds the corners with
  // quadratic arcs. A second sweep in Z rounds the changes of section.
  loft(stations,p,closed=true,bend=.035){
    if(typeof p==='function'||stations.length<2)return super.loft(stations,p,closed)
    const scale=max(...stations.map(s=>min(s[3],s[4])))
    const precise=scale>.049&&!radiance(p)
    const count=precise?4:3
    const stride=8*count
    const cloth=p[3]<.2
    const rows=[]
    for(const [z,x,y,a,b,k=.35] of stations){
      const u=a*(1.-k),w=b*(1.-k)
      const corners=[v(-u,-b),v(u,-b),v(a,-w),v(a,w),v(u,b),v(-u,b),v(-a,w),v(-a,-w)]
      const ring=[]
      for(let i=0;i<8;i++){
        const A=corners[(i+7)%8],B=corners[i],C=corners[(i+1)%8]
        const width=min(A.distanceTo(B),B.distanceTo(C))
        const radius=cloth?.461:min(.376,.213+.062/(.051+width)*.114)
        const M=B.clone().lerp(A,radius),N=B.clone().lerp(C,radius)
        for(let j=0;j<count;j++){
          const t=j/(count-1)
          const point=M.clone().multiplyScalar((1.-t)*(1.-t)).addScaledVector(B,2*t*(1.-t)).addScaledVector(N,t*t)
          const along=B.clone().sub(M).lerp(N.clone().sub(B),t).normalize()
          ring.push({pt:point.add(v(x,y,z)),along})
        }
      }
      rows.push(ring)
    }
    const m=rows.length
    const shift=(left,right,f)=>left.map(({pt,along},j)=>({
      pt:pt.clone().lerp(right[j].pt,f),
      along:along.clone().lerp(right[j].along,f)
    }))
    const sweep=[]
    for(let i=0;i<m;i++){
      const [z,x,y,a,b]=stations[i],center=v(x,y,z)
      const section=rows[i]
      if(i===0||i===m-1){
        const other=i===0?1:i-1
        const side=section.map(({pt,along})=>({pt:pt.clone().lerp(center,cloth?.123:.061),along}))
        const frac=min(.159,.054*min(a,b)/max(.001,abs(z-stations[other][0])))
        const inset=shift(section,rows[other],frac)
        const turn=shift(section,shift(side,inset,.5),.5)
        const strip=precise?[side,turn,inset]:[side,inset]
        if(i)strip.reverse()
        sweep.push(...strip)
      }else{
        const r=cloth?.394:.298
        const before=shift(section,rows[i-1],min(r,bend/max(.001,abs(z-stations[i-1][0]))))
        const after=shift(section,rows[i+1],min(r,bend/max(.001,abs(z-stations[i+1][0]))))
        sweep.push(before,shift(section,shift(before,after,.5),.5),after)
      }
    }
    const front=this.count
    const back=front+(sweep.length-1)*stride
    const normal=v(),axis=v()
    const tone=p[3]>.235&&!radiance(p)?rimTone(p):p
    for(let i=0;i<sweep.length;i++){
      const current=sweep[i],a=sweep[max(i-1,0)],b=sweep[min(i+1,sweep.length-1)]
      const end=min(i,sweep.length-1-i)
      const start=this.count
      for(let j=0;j<stride;j++){
        const {pt,along}=current[j]
        axis.copy(b[j].pt).sub(a[j].pt)
        normal.crossVectors(along,axis).normalize()
        const wear=end===1&&precise?.727:end===0?.28:0.
        this.vertex(pt,normal,end===1&&precise?tone:p,2.+wear,j/stride)
      }
      if(i)stitch(this,start-stride,start,stride,false)
    }
    if(closed){
      for(const end of [0,1]){
        const [z,x,y]=stations[end*(m-1)]
        const idx=this.vertex(v(x,y,z),v(0,0,end?1:-1),p,2.,.5)
        for(let i=0;i<stride;i++){
          const j=(i+1)%stride
          if(end)this.index.push(idx,back+i,back+j)
          else this.index.push(idx,front+j,front+i)
        }
      }
    }
    this.parts++
    return this
  }
  turn(profile,p,n=12,closed=true,arc=null){
    let radius=0
    for(let [,r] of profile)radius=max(radius,r)
    const count=profile.length
    const bolt=n===6&&radius<.031
    if(bolt||radius<.013)return super.turn(profile,p,n,closed,arc)
    const around=radius>.221?52:radius>.137?40:radius>.086?32:radius>.047?22:radius>.027?16:12
    const segments=arc?max(n,Math.ceil(around*abs(arc[1]-arc[0])/TAU)):max(n,around)
    const circle=wheel(segments,arc)
    if(radius<.046||radiance(p))return super.turn(profile,p,segments,closed,arc)
    const cyclic=profile[0][0]===profile[count-1][0]&&profile[0][1]===profile[count-1][1]
    const normal=v(),pt=v(),indices=this.index
    const depth=profile.map(([z,r])=>V2(z,r))
    if(cyclic)depth.pop()
    const m=depth.length
    const edge=fineEdge(p,radius)
    const rows=[]
    // Chamfer inside the existing profile. The cylinder stroke and the
    // projected diameter are unchanged, including the end faces.
    for(let i=0;i<m;i++){
      const k=depth[i]
      const left=i?depth[i-1]:cyclic?depth[m-1]:V2(k.x,.0)
      const right=i<m-1?depth[i+1]:cyclic?depth[0]:V2(k.x,.0)
      const a=k.clone().sub(left),b=right.clone().sub(k)
      const width=min(trim(a.length(),edge),trim(b.length(),edge))
      a.normalize();b.normalize()
      if(a.dot(b)>.989||width<.00017){
        rows.push([k,a.add(b).normalize(),p,0])
        continue
      }
      const A=k.clone().addScaledVector(a,-width),B=k.clone().addScaledVector(b,width)
      rows.push([A,a,p,.07])
      if(radius>.098&&width>.0011){
        const mid=A.clone().add(B).multiplyScalar(.25).addScaledVector(k,.5)
        rows.push([mid,a.clone().add(b).normalize(),rimTone(p),.76])
      }
      rows.push([B,b,p,.07])
    }
    const first=this.count
    let last
    for(let j=0;j<rows.length;j++){
      const [a,b,tone,wear]=rows[j]
      const start=this.count
      for(let i=0;i<circle.length;i++){
        const [x,y]=circle[i]
        pt.set(x*a.y,y*a.y,a.x)
        normal.set(x*b.x,y*b.x,-b.y)
        this.vertex(pt,normal,tone,2.+wear,i/segments)
      }
      if(j)stitch(this,last,start,segments,arc)
      last=start
    }
    if(cyclic)stitch(this,last,first,segments,arc)
    else if(closed&&!arc){
      // End bands already have a planar normal.
      for(let j=1;j<segments-1;j++){
        indices.push(first,first+j+1,first+j,last,last+j,last+j+1)
      }
    }
    this.parts++
    return this
  }

  // Trim an outline with a tangent fillet at each joint. This also works
  // for lobed and concave outlines, e.g. the lip around a shoulder hub.
  panel(pts,z,depth,p,bev=0){
    let path=pts.map(([x,y])=>V2(x,y))
    const length=path.length
    if(ShapeUtils.isClockWise(path))path.reverse()
    const half=depth*.5
    const thin=depth<.014||radiance(p)
    const target=thin?min(.00154,depth*.149):min(.0116,depth*.186,bev?.624*bev:.004)
    const rolled=!thin&&depth>.046&&bev>.008
    const edges=[]
    const push=(x,y,a,b,r)=>edges.push({x,y,outX:a,outY:b,r})
    for(let i=0;i<length;i++){
      const a=path[(i+length-1)%length],b=path[i],c=path[(i+1)%length]
      const u=b.clone().sub(a),w=c.clone().sub(b)
      const reach=min(u.length(),w.length())
      u.normalize();w.normalize()
      const sine=u.cross(w),cosine=u.dot(w)
      const bend=Math.atan2(sine,cosine)
      if(abs(bend)<.006||reach<.0001)continue
      const hand=Math.sign(sine)
      const slope=abs(Math.tan(bend*.5))
      const radius=min(reach*.29/slope,rolled?.038:.015,sqrt(reach)*.056,target*(rolled?3.71:1.71))
      const cx=b.x-u.x*radius*slope-hand*u.y*radius,cy=b.y-u.y*radius*slope+hand*u.x*radius
      const n=thin?1:max(1,Math.ceil(abs(bend)*(rolled?2.671:1.432)))
      for(let j=0;j<=n;j++){
        const t=bend*j/n
        const nx=u.y*cos(t)+u.x*sin(t),ny=u.y*sin(t)-u.x*cos(t)
        push(cx+hand*nx*radius,cy+hand*ny*radius,nx,ny,min(radius*.819,target))
      }
    }
    if(edges.length<3)return super.panel(pts,z,depth,p,bev)
    const perimeter=edges.length
    const cap=edges.map(e=>V2(e.x-e.outX*e.r,e.y-e.outY*e.r))
    const triangles=ShapeUtils.triangulateShape(cap,[])
    const at=v(),normal=v()
    const tone=rolled&&p[3]>.213?rimTone(p):p
    const belt=thin?p:shade(p,.889)
    const count=rolled?3:thin?1:2
    const bottom=this.count
    let last
    for(const hand of [-1,1])for(let j=0;j<=count;j++){
      const angle=HALF*(hand<0?1.-j/count:j/count)
      const slope=cos(angle),height=sin(angle)
      const broad=(j===0&&hand===-1)||(j===count&&hand===1)
      const mat=broad?p:height>.002?tone:belt
      const k=this.count
      for(const {x,y,outX,outY,r} of edges){
        at.set(x-outX*r*(1.-slope),y-outY*r*(1.-slope),z+hand*(half-r+height*r))
        normal.set(outX*slope,outY*slope,hand*height)
        this.vertex(at,normal,mat,6.+(broad?0.:.91),hand)
      }
      if(k!==bottom)stitch(this,last,k,perimeter,false)
      last=k
    }
    for(const [a,b,c] of triangles)this.index.push(bottom+c,bottom+b,bottom+a,last+a,last+b,last+c)
    this.parts++
    return this
  }
  box(x,y,z,w,h,d,p,bev=0){
    if(!bev&&min(w,h,d)<.061||radiance(p)||w<.012||h<.012)return super.box(x,y,z,w,h,d,p,bev)
    const a=w*.5,b=h*.5
    return this.panel([[x-a,y-b],[x+a,y-b],[x+a,y+b],[x-a,y+b]],z,d,p,min(bev||.0046,.591*min(a,b)))
  }

  // Hoses use a rotating normal frame. Joining sleeves at a point would
  // leave a wedge-shaped gap on every outside bend.
  cable(points,r,p,n=7,flex=true){
    const line=points.map(a=>a.isVector3?a:v(...a))
    if(line.length<3)return super.cable(line,r,p,n)
    let axis,prev,travel=0,normal=v(),pos=v(),i=0
    const segments=max(n,r>.025?12:flex?8:6),circle=wheel(segments)
    const chain=[line[0]]
    for(let j=1;j<line.length-1;j++){
      if(!flex){chain.push(line[j]);continue}
      if(line[j].distanceTo(line[j-1])>r*2.37)chain.push(line[j].clone().lerp(line[j-1],.168))
      chain.push(line[j].clone().lerp(line[j-1].clone().lerp(line[j+1],.5),.136))
      if(line[j].distanceTo(line[j+1])>r*2.37)chain.push(line[j].clone().lerp(line[j+1],.168))
    }
    chain.push(line[line.length-1])
    for(const center of chain){
      const a=chain[max(0,i-1)],b=chain[min(chain.length-1,i+1)]
      const t=v().subVectors(b,a).normalize()
      if(!axis)axis=abs(t.x)<.81?v(1,0,0):v(0,1,0)
      axis.addScaledVector(t,-axis.dot(t)).normalize()
      const y=v().crossVectors(t,axis).normalize()
      travel+=a.distanceTo(center)
      const start=this.count
      for(const [u,w] of circle){
        normal.copy(axis).multiplyScalar(u).addScaledVector(y,w)
        pos.copy(center).addScaledVector(normal,r)
        this.vertex(pos,normal,p,flex?5.:2.,travel)
      }
      if(i)stitch(this,prev,start,segments,false)
      prev=start;i++
    }
    this.parts++
    return this
  }
}
