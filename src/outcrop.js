import {Float32BufferAttribute,Int8BufferAttribute} from 'three'
import {Forge,shade} from './forge.js'
import {v,abs,min,max,clamp,smooth,mix,noise,rng,sin,cos,TAU} from './math.js'

// Sample a rough polytope, cut bedding planes through it and let frost and
// water enlarge the joins. The sampling cube is just a coordinate system.
// All six patches meet on shared vertices so the worn edges remain smooth.
function stoneField(id,column){
  const r=rng(8581+51793*id)
  const size=r.range(.864,1.064),wear=column?r.range(.049,.134):r.range(.179,.361)
  const planes=[]
  function clip(x,y,z,d){
    const norm=v(x,y,z).normalize().multiplyScalar(1/d)
    planes.push(norm)
  }
  const angle=r.range(-.363,.384)
  const facetCount=r.choice([5,6,7,8])
  const vertical=r.range(.092,.327)
  for(let j=0;j<facetCount;j++){
    const a=(j+r.range(-.207,.221))/facetCount*TAU+angle
    clip(cos(a),r.range(-vertical,vertical),sin(a),r.range(.781,1.012)*size)
  }
  for(const sign of [-1,1]){
    clip(r.range(-.21,.18),sign,r.range(-.173,.18),r.range(.896,1.))
    for(let j=0;j<10;j++){
      const a=(j+r.range(-.393,.383))/10*TAU
      clip(cos(a),sign*r.range(.46,1.81),sin(a),r.range(.915,1.283))
    }
  }
  const lean=r.range(-.276,.246),shear=r.range(-.18,.193)
  const beds=[],seams=[]
  const rakeX=r.range(-.157,.132),rakeZ=r.range(-.23,.19)
  for(let y=r.range(-.848,-.62);y<.922;y+=r.range(.183,.532)){
    beds.push([y,r.range(.049,.184),r.range(.017,.067),r.sign()*r.range(.015,.098)])
  }
  for(let i=0;i<5;i++){
    const a=r()*TAU
    seams.push([sin(a),cos(a),r.range(-.41,.329),r.range(-.71,.63),r.range(.041,.132)])
  }
  const skirt=r.range(.738,.997),grain=r()*457
  return (x,y,z)=>{
    const d=v(x,y,z).normalize()
    let dist=0
    for(const plane of planes){
      const offset=d.dot(plane)
      // A soft maximum only rounds the intersections.
      const edge=max(0.,wear-abs(offset-dist))
      dist=max(dist,offset)+.25*edge*edge/wear
    }
    d.divideScalar(dist)
    const u=d.x,w=d.z,h=d.y
    const nx=grain+u+.486*w,nz=h*1.54-w*.748
    const wide=noise(1.979*nx,1.693*nz)
    const mid=noise(nx*5.56-w*.519,6.332*nz+u)
    const flake=noise(nx*13.97+h*7.4,14.18*nz-u*7.33)
    let indent=0,offset=0
    const bed=h+u*rakeX+w*rakeZ+.029*wide+.0093*mid
    for(const [position,depth,width,step] of beds){
      const gap=bed-position
      const reach=smooth(.104+width,width*.21,abs(gap))
      const split=1.-smooth(.0,width*1.33,abs(gap))
      indent+=depth*(reach*.354+split*.646)*clamp(.792+mid*.342+wide*.463)
      offset+=step*(smooth(-width,width,gap)-.5)
    }
    for(const [a,b,c,f,cut] of seams){
      const gap=abs(a*u+b*w+c*h-f+.039*mid+.014*flake)
      indent+=cut*smooth(.117,.006,gap)*smooth(-.78,.33,wide+.43*mid)
    }
    indent*=column?.94:.551
    const roughness=wide*.081+mid*.039+flake*.015
    const raise=roughness+offset*(column?.738:.42)-indent
    const rim=1.-(1.-skirt)*smooth(.526,1.,h)
    const pos=v(u*(1.+raise)*rim+h*lean,
      h*(1.+.42*roughness-.23*indent),w*(1.+raise)*rim+h*shear)
    const ao=clamp(1.-1.631*indent+.042*mid-.159*smooth(.049,-.973,h),.39,1.)
    return {pos,ao,normal:v(),tone:clamp(1.+.101*wide+.061*mid+.191*offset, .744,1.178)}
  }
}

export function erodedStone(id,material){
  const column=id>3
  const field=stoneField(id,column)
  const stages=[]
  let last
  for(const n of (column?[3,9,27]:[3,6,18])){
    const g=new Forge(),cache=new Map(),samples=[],faces=[]
    const norm=v(),side=v()
    const tri=(a,b,c)=>{
      const p=samples[a],q=samples[b],r=samples[c]
      norm.subVectors(q.pos,p.pos).cross(side.subVectors(r.pos,p.pos)).normalize()
      p.normal.add(norm);q.normal.add(norm);r.normal.add(norm)
      g.index.push(a,b,c)
    }
    for(let axis=0;axis<3;axis++)for(const sign of [-1,1]){
      const grid=[]
      faces.push(grid)
      for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
        const row=axis===0?[sign*n,i*2-n,(2*j-n)*sign]:
                  axis===1?[(2*j-n)*sign,sign*n,2*i-n]:
                             [2*i-n,(2*j-n)*sign,sign*n]
        const hash=(row[0]*91+row[1])*91+row[2]
        let index=cache.get(hash)
        if(index==null){
          const d=field(row[0],row[1],row[2])
          d.face=faces.length-1;d.x=i/n;d.y=j/n
          index=samples.push(d)-1
          cache.set(hash,index)
        }
        grid.push(index)
        if(i&&j){
          const k=j*(n+1)+i
          tri(grid[k-n-2],grid[k-n-1],grid[k-1])
          tri(grid[k-1],grid[k-n-1],index)
        }
      }
    }
    const parent=[],axis=[]
    for(const s of samples){
      const tint=shade(material,s.tone)
      tint[6]=s.ao
      s.normal.normalize()
      g.vertex(s.pos,s.normal,tint)
      // Interpolate the previous mesh at this exact sample. Each finer
      // grid subdivides those triangles, so the two silhouettes can coincide.
      const p=v(),q=v()
      let occlusion=s.ao
      if(last){
        const i=min(last.n-1,Math.floor(s.x*last.n))
        const j=min(last.n-1,Math.floor(s.y*last.n))
        const a=s.x*last.n-i,b=s.y*last.n-j
        const k=j*(last.n+1)+i,face=last.faces[s.face]
        const f=max(0.,a+b-1.),w=[1.-a-b+f,a-f,b-f,f]
        const points=[k,k+1,k+last.n+1,k+last.n+2]
        occlusion=0
        for(let t=0;t<4;t++){
          const source=last.samples[face[points[t]]]
          p.addScaledVector(source.pos,w[t])
          q.addScaledVector(source.normal,w[t])
          occlusion+=w[t]*source.ao
        }
      }else{p.copy(s.pos);q.copy(s.normal)}
      parent.push(p.x,p.y,p.z,occlusion)
      axis.push(Math.round(q.x*127),Math.round(q.y*127),Math.round(q.z*127))
    }
    const geometry=g.geometry()
    geometry.setAttribute('aBed',new Float32BufferAttribute(parent,4))
    geometry.setAttribute('aPlane',new Int8BufferAttribute(axis,3,true))
    stages.push(geometry)
    last={n,samples,faces}
  }
  return stages
}
