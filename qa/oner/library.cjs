// A small set of individual acoustic notes from the public-domain VSCO 2 CE.
// https://versilian-studios.com/vsco-community/
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const {execFile}=require('node:child_process')
const {promisify}=require('node:util')
const fetchFile=promisify(execFile)
const directory='artifacts/chamber'
const commit='440300901dfe9275fd84e0b7763af1f8443ae62e'
const repo='sgossner/VSCO-2-CE'
const get=async(url,dest)=>fetchFile('curl.exe',['--fail','--silent','--show-error','--retry','2','--max-time','100','--output',dest,url])
async function main(){
 if(!fs.existsSync('artifacts/orchestra.json'))await get('https://api.github.com/repos/'+repo+'/git/trees/'+commit+'?recursive=1','artifacts/orchestra.json')
 const {tree,sha}=require('../../artifacts/orchestra.json')
 if(sha!==commit)throw Error('Unrecognized version')
 const notes=[]
 const part=(key,dir,keys,velocity)=>{
    for(let note of keys.split(' ')){
      const choices=tree.filter(o=>o.path.startsWith(dir+'/')&&o.path.split('/').length===dir.split('/').length+1
        &&/\.wav$/i.test(o.path)&&o.path.includes('_'+note+(key==='bell'?'.':'_')))
      const source=choices.find(o=>o.path.toLowerCase().includes('_'+velocity.toLowerCase()))||choices[0]
      if(!source)throw Error(key+note)
      notes.push({...source,key,keynote:note,file:path.join(directory,key+'_'+note.replace('#','s')+'.wav')})
    }
 }
 const drum=(key,name)=>{
   const source=tree.find(o=>o.path.endsWith('/'+name+'.wav'))
   if(!source)throw Error(name)
   notes.push({...source,key,file:path.join(directory,key+'.wav')})
 }
 part('piano','Keys/Upright Nr1','C2 G2 C3 G3 C4 G4 C5 G5','pp')
 part('harp','Strings/Harp','A2 E3 B3 D4 A4 E5 G5','mf')
 part('cello','Strings/Cello Section/susvib','C1 G1 D2 A2 E3','v3')
 part('celloP','Strings/Cello Section/susvib','C1 G1 D2 A2','v1')
 part('celloS','Strings/Cello Section/spic','C1 G1 B1 D2 F2 A2 C3','v2_rr1')
 part('viola','Strings/Viola Section/susvib','G2 D3 A3 E4','v2')
 part('violins','Strings/Violin Section/susVib','G2 D3 F#3 A3 C4 E4 G4 B4 D5','v2')
 part('violinsP','Strings/Violin Section/susVib','D3 A3 E4 B4','v1')
 part('violinsS','Strings/Violin Section/Spic','G2 B2 D3 F#3 A3 C4 E4 G4','v2_rr1')
 part('bass','Strings/Solo Contrabass/SusVib','F#0 A#0 D1 A1','v3')
 part('horn','Brass/F Horn/sus','G1 D2 F2 A2 C3 D4','v3')
 part('hornP','Brass/F Horn/sus','G1 D2 A2 C3','v2')
 part('brass','Brass/Tenor Trombone/sus','A#0 F1 A#1 D2 F2 C3','v3')
 part('flute','Woodwinds/Flute/susvib','C3 A3 C4 E4 A4','v1')
 part('bell','Percussion/Glock','G4 C5 G5','')
 drum('boom','bdrum_fff_2')
 drum('deep','bdrum_f_1')
 drum('skin','EthnicLargeHand_hit_ff_1')
 drum('stick','EthnicLargeSticks_hit_f_2')
 drum('toms','tenor_ff_1')
 drum('hightom','tenorH_ff_2')
 drum('cymbal','crash_hit_ff_loose')
 drum('shimmer','susp_hit_hardmall_mf')
 drum('gong','gong_hit_mf')
 drum('timpani','Timpani3_Hit_v3_rr1_Sum')
 drum('timpaniLow','Timpani1_Hit_v3_rr1_Sum')
 drum('roll','Timpani3_Roll_v5_rr1_Sum')
 console.log('Library',notes.length,'samples',Math.ceil(notes.reduce((n,a)=>n+a.size,0)/1048576),'MiB')
 if(!process.argv.includes('--fetch'))return
 fs.mkdirSync(directory,{recursive:true})
 fs.writeFileSync(directory+'/players.json',JSON.stringify(notes,null,2))
 const check=o=>fs.existsSync(o.file)&&fs.statSync(o.file).size===o.size&&
  crypto.createHash('sha1').update('blob '+o.size+'\0').update(fs.readFileSync(o.file)).digest('hex')===o.sha
 let i=0,fail=0
 async function next(){
   while(i<notes.length){
    const o=notes[i++]
    if(check(o))continue
    const link='https://raw.githubusercontent.com/'+repo+'/'+commit+'/'+o.path.split('/').map(encodeURIComponent).join('/')
    try{
      await get(link,o.file)
      if(!check(o))throw Error('hash mismatch')
    }catch(err){console.error('Unavailable',o.key,o.keynote,err.message);fail++}
   }
 }
 await Promise.all(Array.from({length:5},next))
 console.log('Verified',notes.filter(check).length,'missing',fail)
 if(fail)process.exitCode=1
}
main().catch(err=>{console.error(err);process.exitCode=1})
