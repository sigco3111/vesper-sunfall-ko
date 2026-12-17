import {v,segment} from './math.js'
import {metal} from './forge.js'
import {iron,brass,trace,bronze,zinc,rust} from './masonry.js'

const teal=metal(0x1b464b,.478,.653),ink=metal(0x182629,.416,.513)
const collar=metal(0x877255,.546,.516)
const light=trace(bronze,.62)
const ends=[-1,1]

// Small steel mouths break the wide, upward-swept ceramic blades behind
// the crown. Sheared bronze edges protect the copper down the centre.
export function scale(g,z,h,w,j){
  g.at([0,h+9.98,z+5.976],null,()=>{
    const r=w*.476
    g.loft([[-.339,0,-.123,r*1.027,.736],[-.027,0,0,r,.609],[.115,0,-.011,r*.972,.544]],teal)
    g.loft([[.091,0,0,r*.846,.369],[.174,0,0,r*.789,.307]],ink)
    for(let s of ends){
      g.box(.483*r*s,.063,.196,r*.464,.064,.131,bronze)
      g.box(.459*r*s,-.102,.179,r*.571,.041,.116,iron)
      g.beam([s*r*.8,.123,-.724],[s*r*.312,-3.576,-5.026],.284,.36,bronze,.088)
      g.beam([s*r*.88,.366,-.47],[s*r*1.426,-3.27,-4.832],.159,.213,collar,.036)
      g.beam([s*r*.799,.149,-.446],[s*r*.811,.096,.159],.352,.447,zinc,.061)
      g.rod([s*r*.823,.112,.104],[s*r*.823,.112,.277],.114,ink,7)
      for(let k=0;k<7;k++){
        if(j===4&&k<2&&s>0)continue
        g.at([s*(.183+.072*k)*r,0,.176],[0,0,s*.136],()=>{
          g.box(0,0,0,.087,.683,.176,k===4?light:iron)
          g.box(0,.141,.092,.046,.24,.044,k===4?zinc:rust)
        })
      }
      g.box(s*r*.499,.456,.111,r*.726,.078,.153,brass)
    }
    g.panel([[-.231,-.441],[-.516,.314],[-.325,.998],[.326,.998],[.554,.293],[.181,-.483]],.091,.394,bronze,.071)
    g.box(0,.284,.291,.422,.562,.146,teal,.089)
    g.rod([0,.261,.32],[0,.261,.431],.111,light,8)
  })
}

// An alloy rib is keyed into the next with overlapping slides and a
// scored return pin. Its cut edge is hollow except for the webbing.
export function rib(g,j,z,y){
  g.at([0,y+.561,z+3.271],null,()=>{
    g.loft([[-.76,0,-.241,7.997,1.221],[0,0,0,7.886,.949],[.167,0,0,7.764,.823]],iron)
    g.loft([[.071,0,0,6.671,.676],[.236,0,.028,6.333,.533]],teal)
    g.loft([[.194,0,0,5.816,.417],[.253,0,0,5.593,.371]],ink)
    for(let s of ends){
      const rim=j===6&&s===1
      g.beam([7.162*s,.248,-.392],[7.606*s,.547,-2.783],.583,.91,rim?rust:brass,.106)
      g.beam([6.693*s,.314,-.154],[6.963*s,.322,-3.137],.342,1.226,teal,.081)
      g.rod([7.168*s,.196,-.237],[7.168*s,.196,.326],.248,bronze,10,.218,.041)
      g.rod([7.168*s,.196,.268],[7.168*s,.196,.413],.106,ink,7)
      g.box(s*3.313,.039,.284,3.977,.076,.137,bronze)
      for(let k=0;k<8;k++){
        g.beam([s*(1.734+k*.514),-.37,.336],[s*(1.433+k*.521),.428,.297],.117,.174,k%2?zinc:bronze)
      }
      g.box(s*3.416,-.591,.273,4.338,.06,.186,brass)
      g.box(s*3.899,.643,.221,4.513,.129,.172,collar,.038)
      // Inlaid tracks on the upper face follow its camber.
      for(let [x,t,tone] of [[2.477,.171,bronze],[2.698,.091,ink],[4.66,.166,teal]]){
        g.beam([s*x,.857,.026],[s*x*1.207,1.52,-3.29],t,.182,tone)
      }
      g.rod([s*5.752,.416,-.92],[s*5.752,1.216,-.92],.262,ink,10,.216,.047)
      g.rod([s*5.752,1.125,-.92],[s*5.752,1.307,-.92],.12,bronze,6)
    }
    g.loft([[-1.412,0,.196,1.829,1.023],[.088,0,0,1.184,.96],[.514,0,-.06,.817,.743]],teal)
    g.rod([0,-.042,.386],[0,-.042,.617],.571,bronze,16,.54,.028)
    g.rod([0,-.042,.531],[0,-.042,.669],.447,ink,20)
    g.ring(0,-.042,.674,.341,.301,.039,light)
    g.rod([0,-.042,.546],[0,-.042,.798],.206,zinc,8,.186)
  })
  const root=v(0,y+1.287,z),tip=v(0,y+6.291-j*.48,z+4.134)
  const reach=tip.distanceTo(root)
  g.using(segment(root,tip),()=>{
    g.turn([[0,1.49],[reach*.36,1.281],[reach*.694,.746],[reach,.421],[reach+.241,.147]],j%3?iron:bronze,14)
    g.ring(0,0,reach*.325,1.397,1.241,.193,teal,14)
    g.ring(0,0,reach*.699,.807,.587,.147,collar,14)
    g.ring(0,0,reach*.891,.567,.461,.062,light,14)
    for(let s of ends)g.beam([s*1.41,.027,.288*reach],[s*.585,.071,.823*reach],.229,.154,bronze,.035)
  })
}

// The neck is braced against the shoulder by a pair of telescoping guide
// tracks. These are also the maintenance route to the chart on the crown.
export function yoke(g){
  g.at([0,-.417,21.435],null,()=>{
    g.loft([[-4.33,0,0,6.485,4.42],[-.831,0,0,5.739,4.193,.182],[-.27,0,-.041,5.281,3.839,.14]],ink)
    g.loft([[-.663,0,-.04,4.522,3.981,.12],[-.141,0,-.079,4.43,3.698,.097]],iron)
    g.box(0,-.124,-.154,1.961,7.821,.416,teal,.145)
    for(let k=0;k<10;k++){
      g.box(0,-3.139+k*.667,.061,1.421,.437,.259,ink,.085)
      g.box(0,-3.11+k*.667,.169,1.466,.081,.053,bronze)
    }
    g.rod([0,.376,-.203],[0,.376,.328],1.294,iron,24)
    for(let [h,r,d,t] of [[.25,1.32,.276,bronze],[.361,1.06,.233,teal],[.407,.845,.192,ink],[.441,.576,.226,brass]])
      g.ring(0,.376,h,r,r-.173,d,t,28)
    g.rod([0,.376,.21],[0,.376,.496],.392,ink,16)
    for(let s of ends){
      const x=s*2.816
      g.box(x,0,-.042,2.67,7.271,.195,teal,.053)
      for(let j=0;j<8;j++){
        const h=-3.426+.929*j
        g.loft([[-.28,x,h,1.267,.456],[.071,x,h,1.213,.381],[.14,x,h-.041,1.196,.277]],j%2?iron:collar)
        g.box(x,h,.159,1.812,.087,.098,ink)
        for(const t of ends){
          g.rod([x+t*1.036,h,.083],[x+t*1.036,h,.213],.098,bronze,6,.086)
        }
      }
      for(const j of [0,1]){
        const u=s*(1.261+2.948*j)
        g.rod([u,-4.431,-.239],[u,3.898,-.239],.351,ink,14,.362)
        g.rod([u,-4.431,.078],[u,3.898,.078],.104,bronze,7)
        for(let k=0;k<5;k++){
          const h=k*1.61-3.116
          g.box(u,h,.011,.501,.261,.396,k%2?brass:zinc,.047)
        }
      }
      g.beam([s*4.922,-4.512,-.143],[s*4.689,3.674,-.167],.559,.689,iron,.084)
      g.beam([s*4.948,-4.113,.108],[s*4.671,3.141,.101],.184,.164,brass,.028)
      // A piston pack visible through the triangular gaps beneath the lip.
      for(let [q,c] of [[0,teal],[.617,iron]]){
        const bottom=v(s*(6.929+q),-3.559,-4.28+q)
        const tip=v(s*(4.839+q),3.243,-.926)
        const u=bottom.clone().lerp(tip,.521)
        g.rod(bottom,tip,.343,zinc,14)
        g.rod(bottom,u,.484,c,12,.546,.073)
        for(let j=0;j<5;j++){
          const t=.2+j*.073
          g.rod(bottom.clone().lerp(tip,t),bottom.clone().lerp(tip,t+.034),.561,j===4?brass:ink,10)
        }
      }
    }
  })
  for(let s of ends){
    g.loft([[.729,s*3.533,7.474,1.015,.413],[2.811,s*2.493,7.586,2.021,.312],
      [4.526,s*2.426,7.554,1.98,.346]],teal)
    const steps=[[4.316,7.787,2.371,1.943],[5.589,8.757,2.49,1.918]]
    for(let j=0;j<7;j++){
      steps.push([7.942+j*2.218,10.415-j*1.018+(j?.532:0),2.491+j*.101,1.934+j*.011])
    }
    for(let j=1;j<steps.length;j++){
      const [z,h,x,r]=steps[j],[a,b,u,t]=steps[j-1]
      g.loft([[a,u*s,b-.291,t,.216,.21],[a+.142,u*s,b-.183,t,.23,.123],
        [z-.047,x*s,h-.203,r,.239,.14],[z+.046,x*s,h-.327,r*.918,.139,.14]],j%3?teal:iron)
      for(let q of ends){
        const p=v((u+t*.772*q)*s,b+.047,a),w=v((x+r*.772*q)*s,h+.059,z)
        g.beam(p,w,.138,.117,q>0?bronze:ink,.025)
        g.beam(p.clone().lerp(w,.114),p.clone().lerp(w,.813),.065,.158,q>0?light:brass)
      }
      for(let k=0;k<5;k++){
        const t=.119+k*.174
        const p=v(s*(u+(x-u)*t),b+(h-b)*t+.046,a+(z-a)*t)
        const w=k===3?light:zinc
        g.box(p.x,p.y,p.z,r*1.369,.083,.135,w,.021)
      }
      g.box(s*x,h-.094,z,r*1.873,.267,.152,bronze,.044)
    }
  }
}
