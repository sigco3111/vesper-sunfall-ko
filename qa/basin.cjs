const assert=require('node:assert/strict')
const {createHash}=require('node:crypto')

module.exports=async({p})=>{
 const sig=await p.evaluate(async()=>{
   const hash=await crypto.subtle.digest('SHA-256',qa.land.soil)
   const terrain=performance.getEntriesByName('Vesper TERRAIN')
   return {parallel:!!terrain.length,digest:[...new Uint8Array(hash)].map(x=>x.toString(16).padStart(2,'0')).join('')}
 })
 const {raiseRows}=await import('../src/land.js')
 const local=createHash('sha256').update(raiseRows()).digest('hex')
 console.log(sig,'cpu',local)
 assert.equal(sig.digest,local)
}
