import {v,quat,TAU,HALF,PI,cos,sin,floor,rng,max,min,abs,clamp,mix} from './math.js'
import {Forge,paint,shade,tint} from './forge.js'
import {limestone,stone,basalt,dark,night,brass,rust,bronze,jade,zinc,iron,grit,moss,
  chalk,light,lumen,goldTrace,trace,ashlar,batch} from './masonry.js'

const patina=paint(0x497266,.425,.624)
const graphite=paint(0x354142,.517,.46)
const aged=paint(0x746346,.543,.562)
const copper=paint(0xab6936,.664,.412)
const scum=paint(0x484b23,.097,.832,0,.653)
const hairline=trace(brass,.636)
const lockLight=trace(jade,1.749)
const wet=paint(0x58685c,.167,.447)

function bearing(g,x,y,z,size,light){
  g.at([x,y,z],null,()=>{
    g.turn([[-.27,.96],[-.131,1.061],[.018,1.047],[.13,.958]],graphite,18)
    g.ring(0,0,.134,.877,.671,.212,patina,24)
    g.ring(0,0,.17,.613,.502,.179,brass,24)
    g.turn([[.109,.422],[.261,.409],[.312,.314]],iron,10)
    g.rod([0,0,.276],[0,0,.361],.219,light,8,.166)
    for(let j=0;j<6;j++){
      const a=j*TAU/6.
      g.rod([.767*sin(a),.767*cos(a),.23],[.767*sin(a),.767*cos(a),.3],.069,aged,6)
    }
  },[size,size,size])
}

// The head regulator was also a public clock. One slow, water-driven
// wheel still turns inside an incomplete halo of individual stone keys.
function clepsydra(e,g,land,env,a,b,c,h,r){
  const radius=min(5.146,2.88+.076*c)
  const height=5.322+.819*radius
  const x=r.range(-.086,.086)*c,z=-13.446
  const sectors=26
  g.at([x,height,z],null,()=>{
    for(let j=0;j<sectors;j++){
      const angle=j/sectors*TAU
      const start=angle+.011,end=(j+1)/sectors*TAU-.011
      const lead=j===6||j===7||j===2||j===11
      if(j===21||j===8||j===9||j===14)continue
      const depth=lead?.644:.461
      const offset=r.range(.931,1.016)
      g.ring(0,0,0,radius*offset,radius*.802,depth,shade(j%4===0?stone:limestone,r.range(.831,1.181)),4,[start,end])
      g.ring(0,0,.5*depth,radius*.891,radius*.832,.127,shade(patina,r.range(.791,1.212)),4,[start,end])
      if(j%2===1)g.ring(0,0,.076*radius,radius*.867,radius*.843,.147,brass,3,[start+.012,end-.026])
      if(lead){
        const a=(start+end)*.5
        g.at([0,0,0],[0,0,a-HALF],()=>{
          g.panel([[-.263,.753*radius],[-.195,radius*1.062],[0,radius*1.23],
            [.221,radius*1.062],[.293,.753*radius]],.436,.457,basalt,.093)
          g.box(0,radius*.996,.646,.113,radius*.26,.143,brass,.025)
        })
      }
    }
    g.ring(0,0,-.118,.831*radius,.762*radius,.743,graphite,64)
    g.ring(0,0,.31,.821*radius,.791*radius,.123,hairline,64)
    g.ring(0,0,-.421,.817*radius,.781*radius,.15,aged,64)
    g.ring(0,0,-.047,.705*radius,.691*radius,.268,jade,56)
    for(const sign of [-1,1]){
      // A pair of cast A-frames carries the spindle above the old channel.
      g.beam([0,0,sign*.61],[-radius*.811,-radius*.861,sign*.91],.314,.458,basalt,.05)
      g.beam([0,0,sign*.61],[radius*.811,-radius*.861,sign*.91],.314,.458,basalt,.05)
      g.rod([0,0,sign*.831],[0,-radius*.833,sign*1.21],.127,copper,10,.29)
      g.box(radius*.741*sign,-radius*.804,0,.963,.884,2.94,stone,.14)
    }
    g.rod([0,0,-1.112],[0,0,1.123],.277,iron,18)
    bearing(g,0,0,1.05,.651,lumen)
    // Etched scale above the sighting line.
    for(let i=0;i<33;i++){
      const theta=PI*i/32
      if(i>18&&i<24)continue
      g.at([0,0,0],[0,0,theta-HALF],()=>{
        g.box(0,radius*.754,.337,.067,i%4?.18:.373,.192,i%4?aged:goldTrace)
      })
    }
  })
  const center=v(a+x,h+height,b-5.3+z)
  for(let j=0;j<16;j++){
    const p=j/16*TAU,q=(j+1)/16*TAU
    const pt=t=>v(radius*.891*cos(t),radius*.891*sin(t),0).add(center)
    land.addRail(pt(p),pt(q),radius*.134)
  }
  land.addRail(center.clone().add(v(0,-radius*.813,0)),center.clone().add(v(0,.142,0)),.542)
  const wheel=new Forge()
  wheel.ring(0,0,0,radius*.634,radius*.591,.287,brass,64)
  wheel.ring(0,0,0,radius*.56,radius*.466,.307,jade,50)
  wheel.ring(0,0,.139,radius*.528,radius*.504,.133,goldTrace,50)
  wheel.ring(0,0,0,.893,.72,.647,copper,32)
  wheel.rod([0,0,-.38],[0,0,.38],.754,graphite,22,.721)
  for(let i=0;i<14;i++){
    wheel.at([0,0,0],[0,0,i*TAU/14],()=>{
      wheel.beam([.218,radius*.165,.027],[-.13,radius*.506,0],.164,.216,iron,.042)
      wheel.box(0,radius*.621,0,.268,.434,.36,i%2?patina:bronze,.052)
      wheel.box(.021,radius*.624,.197,.089,.178,.084,i%2?graphite:brass)
      if(i%7===0)wheel.panel([[-.131,.797],[0,radius*.743],[.131,.797]],.403,.081,i?brass:goldTrace,.02)
    })
  }
  const rotor=batch(e,wheel,'Water clock',2)
  rotor.position.copy(center)
  rotor.updateMatrixWorld()
  env.clocks.push({rotor,phase:r()*TAU,rate:.121+3.1/radius*.041})
}

// Stone piers wrap a dark, corroded pressure pipe. Return walls are
// stepped into the hillside beneath the visible end of the spillway.
function pier(g,r,env,x,dir,h,a,b,minor){
  g.at([x,0,0],null,()=>{
    const height=r.range(8.2,12.03)
    g.fin([[-11.17,-2.31],[.67,-2.78],[.43,-7.192],[-2.95,-height],[-10.88,-height-3.6]],
      0,1.347,grit,.197)
    // Side caps and channels, accessible from the footbridge.
    for(const side of [-1,1]){
      g.at([side*.773,0,0],[0,side*HALF,0],()=>{
        for(let k=0;k<6;k++){
          const z=(.174-2.031*k)*-side
          const len=height+r.range(-.426,1.119)
          if(k!==4||side!==dir){
            g.at([z,1.771-len*.5,-.063],null,()=>
              ashlar(g,r,1.943,len,.327,r.choice([stone,limestone,stone]),.082,k===2||r()<.2))
            g.box(z,.327,.133,.238,2.526,.192,basalt,.027)
            if(k%2===0)g.box(z,.63,.243,.056,1.937,.064,trace(jade,.727))
          }
          g.box(z,2.173,.073,1.867,.44,.343,k%3===0?patina:basalt,.032)
          if(k===0||k===2||k===5){
            g.box(z,-1.215,.138,.438,6.243,.371,graphite,.074)
            g.box(z,-2.086,.34,.17,3.866,.107,aged,.03)
          }
        }
      })
      // Walkway atop the sluice. Most of the balustrade has failed.
      for(let j=0;j<5;j++){
        let z=.373-j*2.39
        if(side===dir&&j!==2&&(r()>.37||j===0)){
          g.rod([side*.715,2.71,z],[side*.78,3.921,z],.064,graphite,7,.047)
          g.box(side*.771,3.872,z,.181,.153,.173,brass,.036)
          if(j<4)g.rod([side*.78,3.833,z],[side*.78,r.range(3.238,3.837),z-1.91],.043,jade,7)
        }
      }
    }
    for(let k=0;k<6;k++){
      g.at([0,2.97,.333-k*2.011],[-HALF,0,0],()=>
        ashlar(g,r,1.79,1.984,.331,k%3===1?grit:stone,.069,r()<.413))
    }
    g.box(0,-2.873,1.227,1.139,7.122,.68,basalt,.098)
    g.box(0,-1.973,1.623,.813,6.23,.184,patina,.062)
    for(const s of [-1,1]){
      g.rod([s*.629,2.49,1.243],[s*.629,-7.262,1.243],.119,aged,9,.072)
      g.box(s*.233,-3.682,1.742,.084,2.973,.061,s===dir?hairline:brass,.016)
      g.beam([s*.646,-7.52,1.17],[s*.467,-height,-2.17],.22,.252,iron)
    }
    bearing(g,0,.63,1.69,.574,minor?iron:lockLight)
    g.box(0,2.27,1.41,1.954,.671,.861,basalt,.121)
    g.box(0,2.519,1.459,2.044,.099,.961,aged)
    g.box(0,2.772,1.411,1.916,.327,.918,patina,.042)
    // Run of strapped return pipes follows the stepped underside.
    for(const dx of [-.29,.29]){
      const run=[[dx,-3.351,1.291],[dx,-7.25,1.291],[dx,-8.626,-.463],[dx,-8.626,-7.597]]
      g.cable(run,.204,dx*dir>0?copper:graphite,9)
      for(let i=0;i<4;i++){
        const y=-4.292-i*.83
        g.rod([dx,y,1.291],[dx,y-.171,1.291],.254,iron,10)
      }
    }
    if(!minor)env.vine(a+x,h+2.68,b-3.319,r.range(2.7,5.47),1.113)
  })
}

function crown(g,land,env,r,x,h,a,b,sign,tall){
  const z=-14.011
  const y=5.177
  g.at([x,y,z],null,()=>{
    const rise=tall?r.range(3.9,6.091):r.range(1.097,2.36)
    const width=tall?.93:.582
    g.loft([[-1.78,0,.43,width,.683],[-1.191,0,.572,width*1.22,.82],
      [1.33,0,.572,width*1.22,.821],[1.874,0,.427,width,.607]],basalt)
    g.at([0,0,0],[-HALF,0,0],()=>{
      g.loft([[0,0,0,width,1.479],[.876,0,0,width*.935,1.352],
        [rise*.763,0,-.054,width*.829,.957],[rise,0,.072,width*.597,.833]],stone)
      g.loft([[.736,0,0,width*1.191,1.581],[1.,0,0,width*1.116,1.531]],patina)
      g.loft([[rise-.527,0,0,width*.979,1.126],[rise-.313,0,0,width,1.143]],aged)
      g.loft([[rise-.305,0,0,width,1.168],[rise,0,0,width*.922,1.14]],grit)
      if(tall){
        g.loft([[rise,0,0,width*.811,.872],[rise+.424,0,0,width*.563,.73],
          [rise+1.797,sign*.277,0,width*.137,.391]],jade)
      }
    })
    if(tall){
      g.box(0,.513*rise,1.183,.66,.707*rise,.442,graphite,.103)
      g.box(0,.502*rise,1.42,.126,.617*rise,.173,hairline,.027)
      bearing(g,0,.627*rise,1.531,.421,jade)
      for(const d of [-1,1])g.rod([d*.623,.576,1.01],[d*.521,rise-.246,.917],.096,d>0?aged:graphite,9)
    }
    land.addBox(a+x,b-5.3+z,width,1.212,h+y+rise,h+y-.32,'Regulator')
  })
}

export function mill(e,g,land,env,a,b,c,h){
  const r=rng(93*a+b),wide=c>8,w=c*.5
  if(wide&&a!==-29)clepsydra(e,g,land,env,a,b,c,h,r)
  for(const sign of [-1,1]){
    const x=sign*(w+.759)
    pier(g,r,env,x,sign,h,a,b,!wide)
    crown(g,land,env,r,x,h,a,b,sign,wide&&(sign>0||a===107))
    // A row of coping stones and timber treads below the regulator.
    const span=w+1.573
    const count=Math.ceil(span/1.91)
    for(let i=0;i<count;i++){
      const u=sign*span*((i+.5)/count)
      const width=span/count-.021
      g.at([u,5.147,-14.26],[-HALF,0,0],()=>
        ashlar(g,r,width,4.861,.321,r.choice([stone,grit,stone]),.061,r()<.433))
      g.at([u,4.626,-11.311],null,()=>
        ashlar(g,r,width,1.03,.38,limestone,.061,r()<.177))
      g.at([u,4.983,-4.964],null,()=>
        ashlar(g,r,width,.742,.367,r.choice([chalk,stone,limestone]),.059,r()<.263))
      if(i===0||r()>.351)g.box(u,5.273,-5.381,width,.176,1.143,stone,.033)
      if(i%2&&r()<.718)env.vine(a+u,h+5.17,b-10.027,r.range(1.79,4.461),width*.893)
    }
    if(wide)env.vine(a+x,h+4.81,b-16.37,3.584,1.31)
  }
}
