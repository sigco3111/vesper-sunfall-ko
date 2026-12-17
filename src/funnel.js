import {v,PI,TAU,HALF,sin,cos} from './math.js'
import {metal,paint,glow} from './forge.js'
import {brass,bronze,jade,zinc,iron,rust,gold,goldTrace,coolTrace} from './masonry.js'

const porcelain=paint(0xd6c9a8,.218,.546)
const oxblood=paint(0x85351d,.282,.628),forest=metal(0x426b61,.432,.61)
const gunmetal=metal(0x263335,.411,.681),teal=metal(0x284342,.436,.611)
const honey=glow(0xf4c484,1.56)
const sides=[-1,1]

// A bank of radiators with a ceramic face and a stepped copper surround.
// A pair of tie rods carry the weight back to the deck at the heel.
function louvre(g,h,paint,breached){
  const shoulder=h*.474,top=h*.829
  for(let s of sides){
    g.fin([[.08,.067],[.096,h*.331],[1.747,top],[3.329,h*.924],
      [3.918,h*.839],[2.93,h*.341],[2.134,.087]],s*.415,.237,paint,.063)
    g.fin([[.074,.06],[.061,h*.294],[1.872,h*.809],[3.191,h*.899],
      [3.076,h*.663],[1.476,.149]],s*.536,.238,gunmetal,.046)
    g.fin([[.327,h*.188],[.411,h*.336],[1.929,h*.76],[2.616,h*.838],
      [2.126,h*.597],[.843,h*.18]],s*.629,.115,teal,.034)
    const x=s*.711
    for(let j=0;j<9;j++){
      const t=j/8,k=h*(.201+.533*t),z=.337+1.637*t
      if(breached&&j>4&&s<0)continue
      const q=.931-.507*t
      g.beam([x,k,z],[x,k+.019,z+q],.058,.132,j%3?jade:bronze,.014)
      if(j%3===1){
        g.box(x+s*.032,k+.019,z+q*.44,.037,.02,.384*q,s>0?goldTrace:coolTrace)
      }
    }
    const A=v(s*.699,.16,.118),B=v(s*.707,h*.296,.118)
    const C=v(s*.653,h*.829,1.839),D=v(s*.463,h*.963,3.518)
    g.cable([A,B,C,D],.068,brass,8)
    g.rod([s*.684,.226,2.131],[s*.73,shoulder,2.783],.139,gunmetal,9,.117)
    g.rod([s*.684,h*.296,2.453],[s*.678,h*.727,3.229],.083,zinc,8,.067)
    g.rod([s*.714,h*.681,3.135],[s*.704,h*.821,3.324],.114,brass,7,.12)
    g.rod([s*.275,h*.816,3.323],[s*.741,h*.816,3.323],.142,teal,8,.121)
    g.rod([s*.707,h*.816,3.323],[s*.814,h*.816,3.323],.071,brass,6,.061,.019)
    g.rod([s*.648,h*.142,.886],[s*.731,shoulder,1.819],.107,bronze,8,.096)
    g.rod([s*.731,shoulder,1.819],[s*.781,h*.731,2.686],.076,gold,7)
    g.rod([s*.473,h*.731,2.686],[s*.791,h*.731,2.686],.137,zinc,8,.118,.016)
    g.rod([s*.78,h*.731,2.686],[s*.842,h*.731,2.686],.08,bronze,6)
    for(const [z,y,rad] of [[1.319,.719,.477],[2.731,top,.228]]){
      g.at([s*.669,y,z],[0,s*HALF,0],()=>{
        g.rod([0,0,-.25],[0,0,.137],rad,teal,18,rad,.037)
        g.ring(0,0,.156,rad,rad*.736,.099,bronze,18)
        g.rod([0,0,.119],[0,0,.257],rad*.464,iron,10,rad*.419,.029)
        g.ring(0,0,.201,rad*.561,rad*.473,.042,breached?rust:goldTrace,16)
        if(rad>.41)for(let i=0;i<6;i++){
          const a=i*TAU/6
          g.rod([rad*.85*cos(a),rad*.85*sin(a),.181],[rad*.85*cos(a),rad*.85*sin(a),.238],.036,zinc,6)
        }
      })
    }
    g.fin([[2.952,h*.319],[3.448,h*.467],[4.331,h*1.006],[4.04,h*1.044],
      [3.194,h*.902]],s*.337,.189,porcelain,.051)
  }
}

function funnel(g,h,s,i){
  const breached=i===1&&s>0,paint=i===1?oxblood:forest
  g.box(0,.374,1.324,1.722,.514,3.036,gunmetal,.149)
  g.box(0,.422,1.316,1.796,.101,3.115,bronze,.037)
  g.box(0,.632,1.322,1.593,.206,2.79,teal,.076)
  g.loft([[.031,0,h*.146,.397,h*.226],[1.781,0,h*.43,.517,h*.47],
    [3.23,0,h*.674,.41,h*.361],[4.236,0,h*.954,.18,.131]],gunmetal)
  const inner=breached?rust:goldTrace
  g.loft([[-.221,0,.471,.261,.193],[.121,0,h*.239,.416,.33],
    [1.433,0,h*.712,.421,.692],[1.967,0,h*.866,.368,.476],
    [3.803,0,h*1.021,.259,.169],[4.297,0,h*1.062,.121,.086]],paint)
  g.rod([0,.17,-.119],[0,h*.316,.078],.162,bronze,10,.123)
  g.rod([0,h*.316,.078],[0,h*.76,1.447],.127,brass,10,.09)
  g.rod([0,h*.76,1.447],[0,h*.922,1.996],.092,inner,8,.069)
  g.rod([0,h*.922,1.996],[0,h*1.047,4.297],.112,brass,8,.047)
  g.rod([0,h*.136,2.036],[0,h*.511,3.517],.417,teal,9,.294)
  for(let j=0;j<7;j++){
    const t=j/7
    g.box(0,h*(.52+.421*t),3.519+.72*t,.756,.113,.246,j%3===2?brass:iron,.054)
  }
  louvre(g,h,paint,breached)
  if(breached){
    for(const s of sides){
      const x=.264*s
      let p=v(x,h*.84,3.401)
      for(let j=0;j<12;j++){
        const t=(j+1)/12,q=v(x+.136*sin(4*t),h*.84-t*(t-.46)*(2.61+.556*s),3.401+.927*t+.788*sin(PI*t))
        g.rod(p,q,.029,s<0?iron:bronze,5)
        p=q
      }
    }
    return
  }
  const t=h*1.023
  g.rod([0,h*.85,3.843],[0,t+1.781,4.271],.146,gunmetal,12,.022)
  g.rod([0,t,4.108],[0,t+.326,4.139],.177,bronze,9,.088)
  g.rod([0,t+.311,4.127],[0,t+.541,4.141],.117,honey,9,.097)
  g.orb(0,t+1.781,4.274,.059,.089,.059,gold,9,5)
  for(const side of sides){
    let x=side*.368
    g.rod([x,t-.162,3.414],[x,t+.717,3.957],.073,brass,7,.021)
    g.rod([x,t+.696,3.942],[x,t+.857,4.028],.053,inner,7,.037)
  }
}

export function funnels(g,land,s){
  for(let i=0;i<3;i++){
    const x=s*(3.912-i*.36),z=i===0?-4.581:4.21+(i-1)*2.94
    // One of the aft stacks sheared just above its bearing.
    const h=i!==1?5.54:s<0?11.851:3.042
    const yaw=i===0?PI:0
    g.at([x,12.98,z],[0,yaw+s*.054,s*(i===0?.191:-.229)],()=>{
      const pt=(a,z)=>v(0,a,z).applyMatrix4(g.frame)
      land.addRail(pt(.65,1.861),pt(h*.93,3.99),.974)
      land.addRail(pt(.54,.286),pt(h*.823,2.156),.796)
      funnel(g,h,s,i)
    })
  }
}
