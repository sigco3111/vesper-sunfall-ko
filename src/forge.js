import * as T from 'three'
import {v, quat, segment, max, min, sqrt, cos, sin, abs, PI, TAU, clamp} from './math.js'

// Paint stores display RGB, metalness, roughness, radiance and baked occlusion.
export function paint(rgb,metal=0,rough=.72,glow=0,ao=1){
  return [(rgb>>16&255)/255,(rgb>>8&255)/255,(rgb&255)/255,metal,rough,glow,ao]
}
export const shade = (p,t) => [p[0]*t,p[1]*t,p[2]*t,p[3],p[4],p[5],p[6]]
export const tint = (a,b,f)=>a.map((x,i)=>x+(b[i]-x)*f)
export const metal = (rgb,rough=.3,m=.85)=>paint(rgb,m,rough)
export const glow = (rgb,power=3)=>paint(rgb,.2,.25,power)
const tmp0=v(),tmp1=v(),tmp2=v(),unit=v(1,1,1)
const ident=new T.Matrix4()
const point = a => a.isVector3 ? a : v(...a)
const polyNormal=(a,b,c)=>tmp0.crossVectors(tmp1.subVectors(b,a),tmp2.subVectors(c,a)).normalize()
const cachedCircle=new Map()
function circle(n){
  if(!cachedCircle.has(n)) cachedCircle.set(n, Array.from({length:n},(_,i)=>[cos(TAU*i/n),sin(TAU*i/n)]))
  return cachedCircle.get(n)
}

class Triangles {
  constructor(n){
    this.values=new Uint32Array(n*3)
    this.length=0
  }
  push(){
    const end=this.length+arguments.length
    if(end>this.values.length){
      const next=new Uint32Array(max(end,this.values.length*2))
      next.set(this.values)
      this.values=next
    }
    for(let i=0;i<arguments.length;i++)this.values[this.length++]=arguments[i]
  }
  get data(){return this.values.subarray(0,this.length)}
  attribute(vertices){
    const array=vertices<65536?new Uint16Array(this.data):
      this.length===this.values.length?this.values:this.values.slice(0,this.length)
    return new T.BufferAttribute(array,1)
  }
}

// The modeller batches ornament and load-bearing parts into indexed triangle buffers.
// Coordinates are local to each part. A joint index selects its rigid transform on the GPU.
export class Forge {
  constructor(rigged=false,vertices=128,triangles=128){
    this.index=new Triangles(triangles)
    this.count=0
    this.capacity=vertices
    this.pos=new Float32Array(vertices*3)
    this.norm=new Int8Array(vertices*3)
    this.color=new Uint8Array(vertices*3)
    this.surface=new Uint8Array(vertices*4)
    this.uv=new Float32Array(vertices*2)
    this.frame=new T.Matrix4()
    this.axes=new T.Matrix3()
    this.joints=rigged?new Uint16Array(vertices):null
    this.joint=0
    this.parts=0
  }
  // Pack the material attributes as the shell is cut. Growing all six
  // streams at a common vertex boundary avoids several large arrays of
  // intermediate doubles on meshes with hundreds of thousands of vertices.
  extend(){
    const n=this.capacity*=2
    const grow=(from,k)=>{
      const a=new from.constructor(n*k)
      a.set(from)
      return a
    }
    this.pos=grow(this.pos,3);this.norm=grow(this.norm,3)
    this.color=grow(this.color,3);this.surface=grow(this.surface,4)
    this.uv=grow(this.uv,2)
    if(this.joints)this.joints=grow(this.joints,1)
  }
  using(mat,fn) {
    const f=this.frame, n=this.axes
    this.frame=f.clone().multiply(mat)
    this.axes=new T.Matrix3().getNormalMatrix(this.frame)
    fn(this)
    this.frame=f;this.axes=n
    return this
  }
  at(xyz,rot,fn,scale=unit) {
    return this.using(new T.Matrix4().compose(point(xyz),rot?.isQuaternion?rot:quat(...(rot||[])),point(scale)),fn)
  }
  vertex(p,n,c,u=0,w=0){
    if(this.count===this.capacity)this.extend()
    const e=this.frame.elements,a=this.axes.elements
    const x=p.x,y=p.y,z=p.z,i=this.count++,k=3*i,l=4*i
    this.pos[k]=x*e[0]+y*e[4]+z*e[8]+e[12]
    this.pos[k+1]=x*e[1]+y*e[5]+z*e[9]+e[13]
    this.pos[k+2]=x*e[2]+y*e[6]+z*e[10]+e[14]
    let nx=a[0]*n.x+a[3]*n.y+a[6]*n.z,ny=a[1]*n.x+a[4]*n.y+a[7]*n.z,nz=a[2]*n.x+a[5]*n.y+a[8]*n.z
    const inv=127/(sqrt(nx*nx+ny*ny+nz*nz)||1)
    this.norm[k]=Math.round(nx*inv)
    this.norm[k+1]=Math.round(ny*inv)
    this.norm[k+2]=Math.round(nz*inv)
    this.color[k]=clamp(c[0])*255+.5
    this.color[k+1]=clamp(c[1])*255+.5
    this.color[k+2]=clamp(c[2])*255+.5
    this.surface[l]=clamp(c[3])*255+.5
    this.surface[l+1]=clamp(c[4])*255+.5
    this.surface[l+2]=clamp(c[5]/16)*255+.5
    this.surface[l+3]=clamp(c[6])*255+.5
    this.uv[i*2]=u;this.uv[i*2+1]=w
    if(this.joints)this.joints[i]=this.joint
    return i
  }
  tri(a,b,c,p,n){
    a=point(a);b=point(b);c=point(c)
    n=n||polyNormal(a,b,c)
    const i=this.vertex(a,n,p,0,0)
    this.vertex(b,n,p,1,0); this.vertex(c,n,p,1,1)
    this.index.push(i,i+1,i+2)
    return this
  }
  quad(a,b,c,d,p,n){
    a=point(a);b=point(b);c=point(c);d=point(d)
    n=n||polyNormal(a,b,c)
    const i=this.vertex(a,n,p,0,0)
    this.vertex(b,n,p,1,0);this.vertex(c,n,p,1,1);this.vertex(d,n,p,0,1)
    this.index.push(i,i+1,i+2,i,i+2,i+3)
    return this
  }
  cap(ring,p,reverse=false){
    const n=ring.length
    if(n<3)return this
    const normal=polyNormal(ring[0],ring[1],ring[2])
    if(reverse)normal.negate()
    const j=this.count
    for(const pt of ring)this.vertex(pt,normal,p,pt.x,pt.y)
    for(let k=1;k<n-1;k++)this.index.push(j,j+k+(reverse?1:0),j+k+(reverse?0:1))
    return this
  }
  shell(rings,p,closed=true) {
    const n=rings[0].length
    if(closed)this.cap(rings[0],p,true)
    for(let j=0;j<rings.length-1;j++) {
      const a=rings[j],b=rings[j+1]
      for(let i=0;i<n;i++){
        let k=(i+1)%n
        this.quad(a[i],a[k],b[k],b[i],typeof p==='function'?p(i,j):p)
      }
    }
    if(closed)this.cap(rings[rings.length-1],p)
    this.parts++
    return this
  }
  // Convex loft along Z. Each station is z, x, y, half-width, half-height, chamfer fraction.
  loft(list,p,closed=true) {
    const rings=list.map(([z,x,y,w,h,k=.35])=>{
      let u=w*(1-k),l=h*(1-k)
      return [v(x-u,y-h,z),v(x+u,y-h,z),v(x+w,y-l,z),v(x+w,y+l,z),
        v(x+u,y+h,z),v(x-u,y+h,z),v(x-w,y+l,z),v(x-w,y-l,z)]
    })
    return this.shell(rings,p,closed)
  }
  box(x,y,z,w,h,d,p,bev=0){
    const a=w*.5,b=h*.5,c=d*.5
    if(bev>0){
      const l=min(bev,a*.8,b*.8,c*.8),k=min(.55,l*1.2/min(a,b))
      return this.loft([[z-c,x,y,a-l,b-l,k*.6],[z-c+l,x,y,a,b,k],[z+c-l,x,y,a,b,k],[z+c,x,y,a-l,b-l,k*.6]],p)
    }
    return this.shell([z-c,z+c].map(t=>[v(x-a,y-b,t),v(x+a,y-b,t),v(x+a,y+b,t),v(x-a,y+b,t)]),p)
  }
  // Lathe around Z, with hard steps between rings and smooth tangents around them.
  turn(profile,p,n=12,closed=true,arc=null){
    const co=arc?Array.from({length:n+1},(_,i)=>[cos(arc[0]+(arc[1]-arc[0])*i/n),sin(arc[0]+(arc[1]-arc[0])*i/n)]):circle(n)
    const rings=profile.map(([z,r])=>co.map(([x,y])=>v(x*r,y*r,z)))
    if(closed&&!arc)this.cap(rings[0],p,true)
    const norm=v()
    for(let j=0;j<rings.length-1;j++){
      let dz=profile[j+1][0]-profile[j][0],dr=profile[j][1]-profile[j+1][1], start=this.count
      for(let i=0;i<co.length;i++){
        norm.set(co[i][0]*dz,co[i][1]*dz,dr).normalize()
        this.vertex(rings[j][i],norm,p,i/n,0)
        this.vertex(rings[j+1][i],norm,p,i/n,1)
      }
      for(let i=0;i<n;i++){
        let a=start+2*i,b=start+2*((i+1)%co.length)
        this.index.push(a,b,b+1,a,b+1,a+1)
      }
    }
    if(closed&&!arc)this.cap(rings[rings.length-1],p)
    this.parts++
    return this
  }
  rod(a,b,r,p,n=8,r2=r,bevel=0){
    a=point(a);b=point(b)
    const d=a.distanceTo(b)
    if(d<.00001)return this
    const h=min(d*.42,r*.8,r2*.8,bevel)
    this.using(segment(a,b),()=>this.turn(h?[[0,r-h],[h,r],[d-h,r2],[d,r2-h]]:[[0,r],[d,r2]],p,n))
    return this
  }
  beam(a,b,w,h,p,bevel=0) {
    a=point(a);b=point(b)
    const d=a.distanceTo(b)
    this.using(segment(a,b),()=>this.box(0,0,d/2,w,h,d,p,bevel))
    return this
  }
  cable(ps,r,p,n=7){
    const pt=ps.map(point)
    for(let i=1;i<pt.length;i++) this.rod(pt[i-1],pt[i],r,p,n)
    return this
  }
  ring(x,y,z,outer,inner,depth,p,n=24,arc=null){
    const d=depth*.5
    this.at([x,y,z],null,()=>this.turn([[-d,outer],[d,outer],[d,inner],[-d,inner],[-d,outer]],p,n,false,arc))
    return this
  }
  orb(x,y,z,w,h,d,p,n=12,m=8){
    let start=this.count
    for(let i=0;i<=m;i++){
      let a=PI*(i/m-.5)
      for(const [u,q] of circle(n)) {
        const xx=u*cos(a),yy=q*cos(a),zz=sin(a)
        this.vertex(v(x+w*xx,y+h*yy,z+d*zz),v(xx/w,yy/h,zz/d).normalize(),p)
      }
    }
    for(let i=0;i<m;i++)for(let k=0;k<n;k++){
      const a=start+i*n+k,b=start+i*n+(k+1)%n
      if(i>0)this.index.push(a,b,b+n)
      if(i<m-1)this.index.push(a,b+n,a+n)
    }
    this.parts++
    return this
  }
  // Extrusion of a convex polygon in the XY plane, with optional milled edge.
  panel(pts,z,depth,p,bevel=0){
    let area=0,x=0,y=0
    for(let i=0;i<pts.length;i++){
      let a=pts[i],b=pts[(i+1)%pts.length]
      x+=a[0];y+=a[1]
      area+=a[0]*b[1]-a[1]*b[0]
    }
    x/=pts.length;y/=pts.length
    if(area<0)pts=pts.slice().reverse()
    const d=depth*.5,h=min(bevel,d*.9)
    function loop(t,f){return pts.map(([a,b])=>v(x+(a-x)*f,y+(b-y)*f,t+z))}
    this.shell(h?[loop(-d,.89),loop(h-d,1),loop(d-h,1),loop(d,.89)]:[loop(-d,1),loop(d,1)],p)
    return this
  }
  // Side plate. The input outline is in (z,y), with thickness along x.
  fin(pts,x,thick,p,bevel=0) {
    return this.at([x,0,0],[0,-PI/2,0],()=>this.panel(pts,0,thick,p,bevel))
  }
  // Horizontal plate. The input outline is in (x,z).
  vane(pts,y,thick,p,bevel=0){
    return this.at([0,y,0],[PI/2,0,0],()=>this.panel(pts,0,thick,p,bevel))
  }
  geometry(){
    const g=new T.BufferGeometry()
    const send=(name,data,n,normalized=false)=>{
      const packed=data.length===this.count*n?data:data.slice(0,this.count*n)
      g.setAttribute(name,new T.BufferAttribute(packed,n,normalized))
    }
    send('position',this.pos,3)
    send('normal',this.norm,3,true)
    send('aPaint',this.color,3,true)
    send('aSurface',this.surface,4,true)
    send('uv',this.uv,2)
    if(this.joints)send('aJoint',this.joints,1)
    g.setIndex(this.index.attribute(this.count))
    g.computeBoundingSphere()
    return g
  }
  mesh(scene,material,name='') {
    const mesh=new T.Mesh(this.geometry(),material)
    mesh.name=name;scene?.add(mesh)
    return mesh
  }
}

export class Rig {
  constructor(builder=new Forge(true)) {
    // Repeated guardians use a fresh joint chain and one shared set of
    // machined parts. Their pose textures and motor timings stay independent.
    this.template=builder instanceof Rig?builder:null
    this.g=this.template?null:builder
    this.bones=[]
    this.root=this.bone(null)
  }
  bone(parent=this.root,pos=[0,0,0],build){
    const b=new T.Object3D()
    b.position.copy(point(pos))
    b.idInRig=this.bones.length
    this.bones.push(b)
    parent?.add(b)
    if(build&&!this.template)this.bind(b,build)
    return b
  }
  bind(b,fn) {
    const prev=this.g.joint
    this.g.joint=b.idInRig
    fn(this.g)
    this.g.joint=prev
    return b
  }
  seal(scene,make,name){
    this.texture=new T.DataTexture(new Float32Array(this.bones.length*16),4,this.bones.length,T.RGBAFormat,T.FloatType)
    if(this.template){
      if(this.template.bones.length!==this.bones.length)throw Error('Skeleton mismatch in '+name)
      this.mesh=new T.Mesh(this.template.mesh.geometry,make(this.texture))
      this.mesh.name=name
      scene.add(this.mesh)
    }else this.mesh=this.g.mesh(scene,make(this.texture),name)
    this.mesh.frustumCulled=false
    this.mesh.matrixAutoUpdate=false
    this.parts=this.template?this.template.parts:this.g.parts
    this.g=null
    this.flush()
  }
  flush(){
    this.root.updateMatrixWorld(true)
    const data=this.texture.image.data
    for(let i=0;i<this.bones.length;i++)this.bones[i].matrixWorld.toArray(data,16*i)
    this.texture.needsUpdate=true
  }
}
