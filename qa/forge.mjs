import {Scene,MeshBasicMaterial} from 'three'
import {createHash} from 'node:crypto'
import {Vesper} from '../src/beast.js'
import {leviathan} from '../src/leviathan.js'
import {colossus} from '../src/colossus.js'
import {Land} from '../src/land.js'
import {shadowIndex} from '../src/silhouette.js'

const mat=new MeshBasicMaterial()
const e={scene:new Scene(),cast:m=>m,material:()=>mat}
const land=new Land()
const env={vine(){},garden(){},support(){},vines:[],plants:[]}
for(const create of [colossus,leviathan,e=>new Vesper(e)]){
  e.scene.clear()
  global.gc?.()
  const t=performance.now()
  create(e,land,env)
  const elapsed=Math.round(performance.now()-t)
  const memory=process.memoryUsage()
  const data=e.scene.children.at(-1).geometry
  const sizes={}
  for(const [key,attribute] of Object.entries({...data.attributes,index:data.index})){
    sizes[key]=createHash('sha256').update(attribute.array).digest('hex').slice(0,16)
  }
  console.log({mesh:e.scene.children.at(-1).name,elapsed,mb:Math.round(memory.rss/1048576),vertices:data.attributes.position.count,sizes})
  if(process.argv.includes('--shadow')){
    console.table((data.attributes.aJoint?[.0035,.0055,.009,.013,.017,.024,.051]:[.018,.043,.073,.119,.199,.314,.417]).map(cell=>{
      const start=performance.now(),ix=shadowIndex(data,cell)
      const ms=Math.round(performance.now()-start)
      return {cell,ms,tris:ix.count/3,fraction:+(ix.count/data.index.count).toFixed(3)}
    }))
  }
}
