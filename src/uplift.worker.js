import {raiseRows} from './land.js'

self.onmessage=({data:[a,width,n]})=>{
  const field=raiseRows(a,width,n)
  self.postMessage(field,[field.buffer])
}
