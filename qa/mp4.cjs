// Flat ISO BMFF, constant-rate AVC and AAC-LC with no presentation reordering.
// Both tracks use a 48 kHz clock. Keep the two streams interleaved for seeking.
module.exports=function pack(video,audio,width,height){
 const u8=(...v)=>new Uint8Array(v)
 const u16=n=>u8(n>>>8,n)
 const u32=n=>u8(n>>>24,n>>>16,n>>>8,n)
 const str=s=>u8(...Array.from(s,c=>c.charCodeAt(0)))
 const zero=n=>new Uint8Array(n)
 const join=(...items)=>{
   const out=zero(items.reduce((a,v)=>a+v.byteLength,0))
   let off=0
   for(const item of items){out.set(item,off);off+=item.byteLength}
   return out
 }
 const box=(name,...parts)=>join(u32(8+parts.reduce((n,v)=>n+v.byteLength,0)),str(name),...parts)
 const full=(name,flags,...parts)=>box(name,u32(flags),...parts)
 const matrix=join(u32(65536),zero(12),u32(65536),zero(12),u32(0x40000000))
 const ftyp=box('ftyp',str('isom'),u32(512),str('isomiso2avc1mp41'))
 const scale=48000
 const duration=video.frames.length*800
 const list=[video,audio]
 const samples=[]
 for(let i=0;i<2;i++){
   const track=list[i]
   track.step=i?1024:800
   track.offsets=[]
   track.frames.forEach((data,j)=>samples.push({time:j*track.step,data,i}))
   if(track.frames.length*track.step!==duration||!track.desc)throw Error('Invalid sample table on track '+i)
 }
 samples.sort((a,b)=>a.time-b.time)
 let bytes=0
 for(const {i,data} of samples){list[i].offsets.push(bytes);bytes+=data.length}
 const mvhd=full('mvhd',0,zero(8),u32(scale),u32(duration),u32(65536),u16(256),zero(10),matrix,zero(24),u32(3))
 const avc=box('avc1',zero(6),u16(1),zero(16),u16(width),u16(height),u32(72*65536),u32(72*65536),
   zero(4),u16(1),u8(6),str('Vesper'),zero(25),u16(24),u16(65535),box('avcC',video.desc))
 const desc=(id,...contents)=>{
   const data=join(...contents)
   if(data.length>127)throw Error('Descriptor too large')
   return join(u8(id,data.length),data)
 }
 const config=desc(4,u8(64,21,0,32,0),u32(192000),u32(192000),desc(5,audio.desc))
 const esds=full('esds',0,desc(3,u16(2),u8(0),config,desc(6,u8(2))))
 const aac=box('mp4a',zero(6),u16(1),zero(8),u16(2),u16(16),zero(4),u32(scale*65536),esds)
 const dinf=box('dinf',full('dref',0,u32(1),full('url ',1)))
 function trak(track,i,base){
   const isAudio=i===1
   const tkhd=full('tkhd',7,zero(8),u32(i+1),zero(4),u32(duration),zero(12),u16(i*256),zero(2),matrix,
     u32(isAudio?0:width*65536),u32(isAudio?0:height*65536))
   const mdhd=full('mdhd',0,zero(8),u32(scale),u32(duration),u16(0x55c4),zero(2))
   const hdlr=full('hdlr',0,zero(4),str(isAudio?'soun':'vide'),zero(12),str(isAudio?'Stereo':'Gameplay'),zero(1))
   const header=isAudio?full('smhd',0,zero(4)):full('vmhd',1,zero(8))
   const count=u32(track.frames.length)
   const stbl=box('stbl',
     full('stsd',0,u32(1),isAudio?aac:avc),
     full('stts',0,u32(1),count,u32(track.step)),
     full('stsc',0,u32(1),u32(1),u32(1),u32(1)),
     full('stsz',0,zero(4),count,...track.frames.map(v=>u32(v.length))),
     full('stco',0,count,...track.offsets.map(v=>u32(base+v))),
     isAudio?zero(0):full('stss',0,u32(track.keys.length),...track.keys.map(u32)))
   return box('trak',tkhd,box('mdia',mdhd,hdlr,box('minf',header,dinf,stbl)))
 }
 const movie=offset=>box('moov',mvhd,...list.map((track,i)=>trak(track,i,offset)))
 const moov=movie(ftyp.length+movie(0).length+8)
 const mdat=join(u32(8+bytes),str('mdat'))
 return new Blob([ftyp,moov,mdat,...samples.map(s=>s.data)],{type:'video/mp4'})
}
