// A sparse grid of the actual upper faces of each paver and its inlay.
// Use it for small objects and toe contact. The chassis still rides the
// continuous terrain to keep it from rocking on every lip and joint.
export function paving(g){
  const positions=g.pos,ix=g.index.data,grid=new Map()
  const cell=(x,z)=>Math.floor(x)+Math.floor(z)*512
  for(let i=0;i<ix.length;i+=3){
    const a=ix[i]*3,b=ix[i+1]*3,c=ix[i+2]*3
    const x=positions[a],z=positions[a+2],y=positions[a+1]
    const ux=positions[b]-x,uz=positions[b+2]-z
    const vx=positions[c]-x,vz=positions[c+2]-z
    const det=ux*vz-uz*vx
    if(det>=-1e-8)continue
    const face={x,z,y,ax:vz/det,az:-vx/det,bx:-uz/det,bz:ux/det,ay:positions[b+1]-y,by:positions[c+1]-y}
    const x0=Math.floor(x+Math.min(ux,vx,0)),x1=x+Math.max(ux,vx,0)
    const z0=Math.floor(z+Math.min(uz,vz,0)),z1=z+Math.max(uz,vz,0)
    for(let j=z0;j<=z1;j++)for(let k=x0;k<=x1;k++){
      const key=cell(k,j)
      if(!grid.has(key))grid.set(key,[])
      grid.get(key).push(face)
    }
  }
  return (x,z,ground,normal=null)=>{
    const faces=grid.get(cell(x,z))
    let top=ground
    if(faces)for(const f of faces){
      const u=f.ax*(x-f.x)+f.az*(z-f.z)
      if(u<0||u>1)continue
      const v=f.bx*(x-f.x)+f.bz*(z-f.z)
      if(v<0||u+v>1)continue
      const h=f.y+f.ay*u+f.by*v
      if(h<=top)continue
      top=h
      if(normal)normal.set(-f.ax*f.ay-f.bx*f.by,1,-f.az*f.ay-f.bz*f.by).normalize()
    }
    return top
  }
}

// Exact height on the alternating diagonal of a one-metre terrain quad.
export function roadBed(land,x,z){
  const a=Math.floor(x),b=Math.floor(z),u=x-a,v=z-b
  const p=land.ground(a,b),q=land.ground(a+1,b)
  const r=land.ground(a,b+1),s=land.ground(a+1,b+1)
  let h
  if((a+b)&1)h=u>v?p+u*(q-p)+v*(s-q):p+v*(r-p)+u*(s-r)
  else h=u+v<1?p+u*(q-p)+v*(r-p):s+(1-u)*(r-s)+(1-v)*(q-s)
  return land.paving?land.paving(x,z,h):h
}

// Rasterise the same upper triangles used by the paws. A short-range
// chamfer transform records how far loose soil lies from the next slab.
// Negative space in the cuts can then collect moss and seedling tufts.
const width=512,height=4096
const pitch=160/height
const west=-9,south=-114
export function groutField(g){
  const ix=g.index.data,p=g.pos
  const pixels=new Uint8Array(width*height)
  const xAt=x=>(x-west)/pitch-.5,zAt=z=>(z-south)/pitch-.5
  for(let i=0;i<ix.length;i+=3){
    const a=ix[i]*3,b=ix[i+1]*3,c=ix[i+2]*3
    const x=xAt(p[a]),z=zAt(p[a+2])
    const ux=xAt(p[b])-x,uz=zAt(p[b+2])-z
    const vx=xAt(p[c])-x,vz=zAt(p[c+2])-z
    const det=ux*vz-uz*vx
    if(det>=-1e-5)continue
    const x0=Math.max(1,Math.ceil(x+Math.min(0,ux,vx)))
    const x1=Math.min(width-2,x+Math.max(0,ux,vx))
    const z0=Math.max(1,Math.ceil(z+Math.min(0,uz,vz)))
    const z1=Math.min(height-2,z+Math.max(0,uz,vz))
    for(let j=z0;j<=z1;j++)for(let k=x0;k<=x1;k++){
      const u=vz*(k-x)-vx*(j-z)
      if(u>0||u<det)continue
      const v=ux*(j-z)-uz*(k-x)
      if(v<=0&&u+v>=det)pixels[k+j*width]=255
    }
  }
  const last=pixels.length-width-1
  for(let k=width+1;k<last;k++){
    if(pixels[k]===255)continue
    pixels[k]=Math.max(pixels[k],pixels[k-1]-16,pixels[k-width]-16,pixels[k-width-1]-23,pixels[k-width+1]-23)
  }
  for(let k=last;k>width;k--){
    if(pixels[k]===255)continue
    pixels[k]=Math.max(pixels[k],pixels[k+1]-16,pixels[k+width]-16,pixels[k+width+1]-23,pixels[k+width-1]-23)
  }
  return {pixels,width,height,near(x,z){
    // Match the linear filtering in the terrain material. A clump on a
    // fracture should see the same boundary as the ground beneath it.
    const a=xAt(x),b=zAt(z),i=Math.floor(a),j=Math.floor(b)
    if(!(i>=0&&j>=0&&i<width-1&&j<height-1))return 0
    const k=j*width+i,u=a-i,v=b-j
    const low=pixels[k]*(1-u)+pixels[k+1]*u
    const high=pixels[k+width]*(1-u)+pixels[k+width+1]*u
    return (low*(1-v)+high*v)/255
  }}
}
