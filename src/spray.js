import * as T from 'three'
import {noise,rng} from './math.js'
import fragment from './spray.glsl'
import vertex from './spray.vert.glsl'
import caster from './caster.glsl'
import air from './atmosphere.glsl'
import curtain from './cataract.glsl'

// Foam torn off the crest, turbulent ropes, ballistic splash and the cloud
// above each pool share a single draw call. Timing uses the same parcel
// coordinate as the sheet shader and the wing deflections in Spill.
export function cataracts(e,outlets){
  const g=new T.InstancedBufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
  g.setIndex([0,1,2,0,2,3])
  const id=[],seed=[],random=rng(740323)
  for(let type=0;type<4;type++){
    outlets.forEach(([x,z,width,top],idx)=>{
      const n=Math.ceil((2.6+width)*[13,78,92,236][type])
      for(let i=0;i<n;i++){
        const u=random()
        id.push(idx,type,u,noise(u*8.84,idx))
        seed.push(random(),random(),random(),random())
      }
    })
  }
  g.setAttribute('source',new T.InstancedBufferAttribute(new Float32Array(id),4))
  g.setAttribute('seed',new T.InstancedBufferAttribute(new Float32Array(seed),4))
  g.instanceCount=id.length/4
  const mat=new T.ShaderMaterial({
    uniforms:e.u,vertexShader:caster+vertex,fragmentShader:air+fragment,
    glslVersion:T.GLSL3,transparent:true,depthWrite:false,side:T.FrontSide
  })
  const mesh=new T.Mesh(g,mat)
  mesh.name='Spindrift';mesh.renderOrder=2;mesh.frustumCulled=false
  e.scene.add(mesh)
  const volume=new T.ShaderMaterial({
    uniforms:e.u,fragmentShader:caster+air+curtain,
    vertexShader:`
    flat out int outlet;
    out vec3 exitPoint;
    void main(){
      outlet=gl_InstanceID;
      vec4 at=instanceMatrix*vec4(position,1.);
      exitPoint=at.xyz;
      gl_Position=projectionMatrix*viewMatrix*at;
    }`,
    glslVersion:T.GLSL3,transparent:true,depthTest:false,depthWrite:false,side:T.BackSide
  })
  const boxes=new T.InstancedMesh(new T.BoxGeometry(),volume,outlets.length)
  for(const [i,[x,z,w,top]] of outlets.entries()){
    const matrix=new T.Matrix4().makeScale(1.69*w+8,top+3,18.52)
    boxes.setMatrixAt(i,matrix.setPosition(x,(top+3)*.5,z+3.2))
  }
  boxes.name='Aerated water'
  boxes.renderOrder=2
  boxes.onBeforeRender=()=>{boxes.count=e.quality>=2?outlets.length:0}
  e.scene.add(boxes)
}
