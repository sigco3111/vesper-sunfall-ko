// "Above the Causeway" | 24 bars, 90 bpm. Voices and hall synthesized for the film.
module.exports=function overture(c,master){
 const beat=2/3,hz=c.sampleRate
 let seed=89338041
 const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const freq=m=>440*Math.pow(2,(m-69)/12)
 const bus=(next,amount=1)=>{
   const a=c.createGain()
   a.gain.value=amount;a.connect(next)
   return a
 }
 const mix=bus(master,1),dry=bus(mix,.87)
 const reverb=c.createConvolver(),tail=c.createBuffer(2,Math.floor(hz*3.86),hz)
 for(let j=0;j<2;j++){
   const x=tail.getChannelData(j)
   let s=0,slow=0
   for(let i=0;i<x.length;i++){
     let t=i/hz-.028
     if(t<0)continue
     s+=(2*r()-1-s)*.46;slow+=(s-slow)*.094
     x[i]=(.324*s+slow)*Math.exp(-1.86*t)*Math.min(1,t*19)
   }
   for(const t of [.0294,.0498,.068,.097,.113,.142]){
     x[Math.round(hz*(t+.007*r()))]+=(r()>.5?1:-1)*1.12
   }
 }
 reverb.buffer=tail;reverb.connect(bus(mix,.67))
 const space=c.createBiquadFilter()
 space.type='highpass';space.frequency.value=156;space.connect(reverb)
 const feed=(pan,send)=>{
   const p=c.createStereoPanner()
   p.pan.value=pan;p.connect(dry);p.connect(bus(space,send))
   return p
 }
 const filter=(out,type,f,q=.7)=>{
   const n=c.createBiquadFilter()
   n.type=type;n.frequency.value=f;n.Q.value=q;n.connect(out);return n
 }
 const voice=(out,time,len,f,amp,attack,end,shape='sine',tail=.0002)=>{
   const a=bus(out),o=c.createOscillator()
   if(typeof shape==='string')o.type=shape
   else o.setPeriodicWave(shape)
   o.frequency.setValueAtTime(f,time)
   if(end)o.frequency.exponentialRampToValueAtTime(end,time+len*.84)
   a.gain.setValueAtTime(0,time);a.gain.linearRampToValueAtTime(amp,time+attack)
   a.gain.exponentialRampToValueAtTime(tail*amp,time+len)
   o.connect(a);o.start(time);o.stop(time+len+.02)
   return o
 }
 const air=c.createBuffer(1,4*hz,hz)
 for(let arr=air.getChannelData(0),i=0;i<arr.length;i++)arr[i]=2*r()-1
 const wash=(out,t,d,f,h,q,g,att)=>{
   const n=c.createBufferSource(),a=bus(out),b=filter(a,'bandpass',f,q)
   n.buffer=air;n.loop=true
   b.frequency.setValueAtTime(f,t);b.frequency.exponentialRampToValueAtTime(h,t+d)
   a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(g,t+att)
   a.gain.exponentialRampToValueAtTime(.00003,t+d)
   n.connect(b);n.start(t,r()*1.21);n.stop(t+d+.03)
 }
 // Shape the harmonic spectrum around wood resonances. Each desk has its own
 // bow start, tuning, broad vibrato and stereo position.
 const waves=Array.from({length:7},(_,i)=>{
   const re=new Float32Array(41),im=new Float32Array(41)
   for(let h=1;h<=40;h++){
     const amp=(h===1?1:h===2?.596:(.733+r()*.482)/Math.pow(h,.955))
     const ph=2*Math.PI*r()
     re[h]=amp*Math.cos(ph);im[h]=amp*Math.sin(ph)
   }
   return c.createPeriodicWave(re,im)
 })
 function strings(b,m,d,g,pan,attack=.53,bright=1,solo=false){
   const t=b*beat,L=d*beat,f=freq(m),n=solo?3:5
   const a=bus(dry)
   a.disconnect()
   const eq=filter(a,'lowpass',750,.53)
   const start=Math.max(.031,Math.min(attack*beat,L*.42))
   const cutoff=(f*2.9+750)*bright
   eq.frequency.setValueAtTime(.46*cutoff,t)
   eq.frequency.exponentialRampToValueAtTime(cutoff*1.17,t+start)
   eq.frequency.linearRampToValueAtTime(.6*cutoff,t+L)
   const env=a.gain
   env.setValueAtTime(.00001,t)
   env.linearRampToValueAtTime(g,t+start)
   env.linearRampToValueAtTime(.77*g,t+L*.605)
   env.linearRampToValueAtTime(.91*g,t+L*.891)
   env.exponentialRampToValueAtTime(.00001,t+L+.881)
   a.connect(feed(pan,.483))
   const smear=pan>0?-.69:.69
   for(let j=0;j<n;j++){
     const o=c.createOscillator(),s=c.createStereoPanner()
     o.setPeriodicWave(waves[Math.floor(7*r())])
     const cents=2.07*(2*r()-1)+(j-(n-1)*.5)*3.486
     const on=t+r()*.078
     o.frequency.value=f*2**(cents/1200)
     const vibr=c.createOscillator(),depth=bus(o.detune)
     vibr.frequency.value=4.44+r()*1.268
     depth.gain.setValueAtTime(1.36,on)
     depth.gain.linearRampToValueAtTime((solo?10.2:5.6)+r()*4,on+start+.17)
     vibr.connect(depth);vibr.start(on);vibr.stop(t+L+1)
     s.pan.value=smear*(j/(n-1)-.37)
     o.connect(s).connect(bus(eq,1/Math.sqrt(n)))
     o.start(on);o.stop(t+L+1)
   }
   wash(a,t+.031,L,1273,3669,1.06,.051,.058)
 }
 // Felt hammer and two strings, with a harder alloy overtone on the top notes.
 const hammers=[feed(-.296,.842),feed(.372,.97),feed(-.071,.76)]
 function key(b,m,g=1,ring=1,side=0){
   const t=b*beat+.005+r()*.016,f=freq(m),out=hammers[side],d=ring*(4.613-1.961*Math.min(1,f/850))
   for(const [i,amp] of [1,.433,.224,.093,.045,.057,.033,.015].entries()){
     const h=i+1,H=h*Math.sqrt(1+.000654*h*h)
     const len=d/(1+i*.317)
     voice(out,t,len,H*f,.173*g*amp,.0067+(i?0:.005),H*f*.99972,'sine',.002)
     if(i<3)voice(out,t+.0038,len*1.066,H*f*1.0028,.079*g*amp,.017,H*f*1.00132,'sine',.002)
   }
   wash(out,t,.11,2521,775,.74,.036*g,.0031)
   if(m>=69)voice(out,t+.004,d,f*3.768,.01*g,.009,f*3.767,'sine',.0018)
 }
 const floor=feed(0,.204),bends=feed(.099,.74)
 function low(b,m,len,g){
   const t=b*beat,L=len*beat
   const f=freq(m)
   voice(floor,t,L+1.4,f*1.003,g*.343,.067,f,'sine',.012)
   voice(floor,t,L+1.01,2*f,.114*g,.086,f*1.999,'triangle',.005)
 }
 const timps=[feed(.163,.437),feed(-.31,.387),feed(.412,.621)]
 function strike(b,g=1,hi=0){
   const t=b*beat+r()*.012,f=[46.25,69.296,92.5][hi]*(.976+.048*r()),out=timps[hi]
   const D=hi?.981:1.811
   for(const [ratio,level,len] of [[1,.598,1],[1.49,.231,.84],[2.06,.136,.67],[2.71,.1,.35],[4.08,.047,.41],[5.28,.029,.146]]){
     const tone=voice(out,t,D*len,f*ratio*1.81,g*level,.0041,null,'sine',.00065)
     tone.frequency.exponentialRampToValueAtTime(f*ratio*1.12,t+.037)
     tone.frequency.exponentialRampToValueAtTime(f*ratio,t+.177)
   }
   wash(out,t,.413,518,81,1.131,.42*g,.005)
   wash(out,t,.192,3287,542,.72,.187*g,.002)
   if(hi===0)wash(out,t+.081,1.938,151,49,.893,.34*g,.071)
 }
 function lift(end,d,g){
   const t=(end-d)*beat,L=d*beat
   wash(bends,t,L+.64,571,6486,.612,.123*g,L)
   wash(bends,t,L+1.35,81,791,1.531,.208*g,L)
   wash(bends,t+L,2.72,9688,3011,.569,.093*g,.022)
 }

 // Open fifths become a D minor theme. Hold the third out of the final chord.
 const chords=[
   [0,8,.42,38,45,52,57,62],
   [8,5,.77,34,41,50,57,60],
   [13,3,.65,36,43,52,55,62],
   [16,3,.71,38,45,50,53,60],
   [19,4,.98,34,41,50,53,60],
   [23,3,.61,31,43,50,58,65],
   [26,4,.62,33,40,48,55,64],
   [30,4,.77,34,41,50,53,60],
   [34,3,.79,36,43,50,55,64],
   [37,3,.55,38,45,51,57,62],
   [40,4,.97,33,40,49,55,64],
   [44,4,.47,38,45,52,57,65],
   [48,5,1.04,34,41,50,57,65],
   [53,3,.94,36,43,52,55,62],
   [56,5,1.13,38,45,53,57,64],
   [61,3,1.09,41,48,55,57,65],
   [64,3,.88,34,41,50,53,60],
   [67,3,.94,31,38,46,53,62],
   [70,2,.72,33,40,48,52,55],
   [72,4,.99,34,41,50,53,60],
   [76,2,1.03,36,43,52,55,64],
   [78,2,1.18,33,40,49,55,64],
   [80,4,1.17,34,41,50,57,65],
   [84,4,1.29,36,43,52,55,62],
   [88,7.91,.91,38,45,52,57,62]
 ]
 for(const [b,d,g,...notes] of chords){
   const fleet=b>=48&&b<88
   for(let j=0;j<5;j++){
     const note=notes[j]
     strings(b+.024*j,note,d,g*[.207,.131,.138,.121,.095][j],[.158,-.28,.38,-.47,.167][j],b===0?2.4:fleet?.36:.661,fleet?.929:.683)
   }
   low(b,notes[0]-12,d,g*.999)
   // Offbeat spiccato figures start when the machine finds its gait.
   if((b>=13&&b<44&&b!==19&&b!==37)||(b>=48&&b<88)){
     for(let j=0;j<d*2;j++){
       if(j%8===3||j%8===6)continue
       const f=freq(notes[[0,1,2,1,1,0,1,2][j%8]]),t=(b+j*.5)*beat+.012*r()
       const a=filter(floor,'lowpass',956),amp=(j%4===0?.191:j%2===0?.14:.088)*g
       a.frequency.setValueAtTime(1871,t);a.frequency.exponentialRampToValueAtTime(461,t+.27)
       voice(a,t,.452,f,amp,.029,f*.998,waves[1],.004)
       voice(a,t+.003,.431,f*1.007,amp*.88,.036,f*1.004,waves[5],.003)
       wash(a,t,.161,2679,591,.92,amp*.362,.013)
     }
   }
 }
 const theme=[
   [.57,62,.85],[2.045,69,.724],[3.486,76,.557],[4.46,74,.903],[6.73,69,.414],
   [8,65,.849],[9.43,72,.67],[10.98,69,.882],[12.5,65,.552],[13,67,.783],[14.5,64,.483],
   [16,62,.83],[17.46,69,.67],[18.5,72,.595],[19,77,1.094],[21,76,.653],[22,74,.649],
   [23,67,.457],[25,70,.48],[26,69,.594],[28.83,64,.427],[30,65,.468],[32,69,.644],[33.5,72,.51],
   [34,74,.812],[35.475,76,.41],[37,63,.649],[38,57,.717],[39.5,63,.571],[40,61,.751],[42,64,.553],
   [44.31,62,.82],[44.595,69,.598],[45,76,.625],[46.47,74,.965],[47.32,69,.656],
   [48,77,1.1],[50.46,76,.685],[51.01,74,.87],[52,69,.711],[53,72,.951],[54.51,67,.689],[55,69,.719],
   [56,74,1.04],[57.5,81,.91],[59,76,.819],[60.5,74,.593],[61,77,.991],[62.5,81,.71],[63.51,79,.571],
   [64,77,.91],[65.5,74,.611],[66,72,.595],[67,70,.949],[68,65,.625],[69,67,.876],[70,69,.961],[71,72,.915],
   [72,74,.839],[73.5,77,.711],[74.5,74,.886],[75,69,.73],[76,72,.818],[77,67,.744],[78,73,.969],[79,76,.789],
   [80,74,1.16],[81.51,81,.871],[83,84,.776],[84,83,1.02],[85,79,.841],[86,76,.972],[87,72,.621],
   [88,74,1.31],[89.5,69,.95],[91,64,.657],[92.33,62,.813],[93,74,.392]
 ]
 theme.forEach(([b,m,g],i)=>key(b,m,g,b<10||b>=88?1.28:1,i%3))
 const line=[
   [8,53,3],[11,57,2],[13,55,2.89],[16,57,2.81],[19,62,3.82],[23,58,3],[26,57,3.81],[30,53,2.73],[33,57,1.09],[34,55,2.8],
   [48,65,2.434],[50.46,64,.551],[51,62,1.92],[53,60,2.34],[55,57,.97],[56,62,1.42],[57.5,69,1.42],[59,64,1.89],[61,65,2.91],
   [64,62,2.86],[67,58,2.83],[70,57,1.8],[72,62,1.39],[73.5,65,2.49],[76,64,1.97],[78,61,1.9],
   [80,62,1.5],[81.5,69,1.46],[83,72,.945],[84,71,.936],[85,67,1],[86,64,1.9],[88,62,4.1]
 ]
 line.forEach(([b,m,d])=>strings(b,m,d,b<48?.138:b<88?.211:.151,-.171,.376,1.08,true))
 for(const b of [8,13,16,19,23,26,30,34,37,38,40.5,43,48,53,56,59,61,64,67,69,72,74,76,77.5,78,80,84,86,88]){
   strike(b,(b===19||b===48||b===88?1.07:b>=48?.849:b<19?.531:.648))
 }
 for(const [b,d] of [[12,7],[23,14],[38,5],[49,7],[56,11],[67,12],[80,8]]){
   for(let j=0;j<d;j++){
     const k=j%4
     if(k===1||k===3)strike(b+j+.024,k===1?.435:.551,1)
     if(k===0||k===3)strike(b+j+.5,k===3?.439:.244,2)
     if(k===3&&j+1<d)strike(b+j+.77,.286,1)
   }
 }
 for(const [b,d,g] of [[8,2.84,.89],[13,1.24,.58],[19,1.7,.89],[23,1.33,.63],[30,2,.694],[37,3,.82],[43,1.38,.7],[48,3.58,1.21],[56,2.011,1.1],[61,1.315,.72],[67,2.34,.91],[72,1.8,.81],[80,2.21,1.094],[88,3.47,1.43]])lift(b,d,g)
}
