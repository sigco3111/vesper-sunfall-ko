import {v,PI,sin,max,min,mix} from './math.js'
import {metal,paint} from './forge.js'
import {shell,white,aged,slate,raven,voided,iron,steel,chrome,brass,gold,cyan,aqua} from './alloy.js'

const patina=metal(0x246064,.382,.685)
const black=metal(0x182227,.396,.729)
const nickel=metal(0xa7967a,.264,.821)
const ceramic=paint(0xb7c4c1,.34,.307)
const conductive=metal(0x86765f,.236,.795)

// Stamped aerofoil, with a polished turned-over edge and a shallow ridge.
// Width can change without changing the depth of the sliding pocket.
// One indexed sweep makes both faces, the pinched edge and the rolled nose.
function foil(g,rows,y,d,top,under,edge=steel){
  const path=[
    [0,-.06,0,-1],[.007,.196,.556,-.832],[.021,.325,.941,-.339],
    [.057,.366,.986,-.161],[.32,.576,.994,-.096],[.39,.633,1,-.012],
    [.468,.576,.994,.117],[.914,.245,.979,.204],[.977,.213,.958,.286],
    [.992,.127,.631,.776],[1,-.057,0,1],
    [.985,-.231,-.781,.623],[.953,-.289,-.993,.114],
    [.374,-.409,-1,0],[.041,-.364,-.986,-.164],[.009,-.259,-.79,-.626]
  ]
  const n=path.length,start=g.count,m=rows.length
  const station=(k,t,f)=>{
    const [x,l,r,b=0,a=1]=rows[k]
    return v(x,y+d*(b+f*a),mix(l,r,t))
  }
  for(let i=0;i<m;i++){
    const ao=i===0?.478:i===1?.815:i===m-1?.881:1.
    for(let j=0;j<n;j++){
      const [t,f,ny,nz]=path[j]
      const p=station(i,t,f)
      const spine=station(min(i+1,m-1),t,f).sub(station(max(i-1,0),t,f))
      const nx=(-spine.y*ny-spine.z*nz)/max(.00001,spine.x)
      const enamel=j>=3&&j<=8
      const back=j>=12&&j<=14
      const mat=enamel?top:back?under:edge
      const c=[...mat.slice(0,6),mat[6]*ao]
      const a=g.vertex(p,v(nx,ny,nz),c,6+((enamel||back)?0:.843),t)
      const b=j===n-1?a+1-n:a+1
      if(i)g.index.push(a-n,b-n,a,a,b-n,b)
    }
  }
  for(let i of [0,m-1]){
    const k=g.vertex(station(i,.391,0),v(i?1:-1,0,0),edge,6.75,.5)
    const at=start+i*n
    for(let j=0;j<n;j++){
      const a=at+j,b=at+(j+1)%n
      if(i)g.index.push(k,a,b)
      else g.index.push(k,b,a)
    }
  }
  g.parts++
}

// A split barrel straddles each quill. The two nested guides stay inside
// their housings at full span. Their ferrules stop short of the shoulder.
function bearing(g,x,y,z,r,trim){
  g.rod([x,y-.042,z],[x,y+.044,z],r,black,12)
  for(const s of [-1,1]){
    const a=y+.046*s
    g.rod([x,a-.008*s,z],[x,a+.008*s,z],r*.982,trim,14,r*.869)
    g.rod([x,a+.008*s,z],[x,a+.012*s,z],r*.767,voided,9)
    g.rod([x,a+.012*s,z],[x,a+.019*s,z],r*.516,nickel,6,r*.431)
    g.rod([x,a+.019*s,z],[x,a+.02*s,z],r*.214,raven,6)
  }
}

function rivet(g,x,y,z,r=.014){
  g.rod([x,y-.008,z],[x,y+.007,z],r,chrome,6)
  g.rod([x,y-.009,z],[x,y+.009,z],r*.519,voided,6)
}

function guide(g,x,X,y,z,r,body,cap){
  g.rod([x,y,z],[X,y,z],r,body,8)
  g.rod([X-r*3.375,y,z],[X-.021,y,z],1.193*r,iron,10)
  g.rod([X-.032,y,z],[X,y,z],1.298*r,cap,10,1.217*r)
  g.rod([X,y,z],[X+.006,y,z],1.103*r,voided,9)
}

function socket(g,q){
  g.rod([q,0,-.067],[q,0,.116],.074,raven,10,.064)
  g.rod([q,-.098,.063],[q,.105,.063],.039,steel,10)
  g.rod([q,-.043,.063],[q,.043,.063],.055,iron,10)
}

// Coverts close like louvres. The raised outer cap protects the first
// translation bearing and leaves the second guide open on its underside.
function covert(g,w,serial){
  const bright=serial===2
  const c=bright?brass:serial===4?ceramic:shell
  bearing(g,0,.003,0,.063,bright?nickel:brass)
  g.vane([[-.004,-.041],[.181,-w*.529],[.343,-w*.473],[.311,w*.469],[.102,w*.312],[-.004,.047]],.006,.079,raven,.015)
  g.rod([.027,.018,-.014],[.313,.031,-.054],.018,conductive,8)
  foil(g,[
    [.042,-.039,.033,-.11,.844],[.154,-.108,.079],[.327,-w*.847,w*.571,.137],
    [.404,-w*.852,w*.661,.188],[.763,-w*.774,w*.774,.057],
    [.819,-w*.749,w*.734,-.013],[.926,-w*.558,w*.352,-.189,.813],
    [.997,-w*.329,.008,-.218,.458]
  ],.048,.044,serial===3?slate:aged,iron,bright?nickel:steel)
  // Porcelain inlay and scalloped trailing notch.
  foil(g,[
    [.129,-.069,-.029,.0,.627],[.31,-w*.768,.016,.45],[.366,-w*.795,.012,.65],
    [.619,-w*.731,-.016,.328],[.821,-w*.638,-w*.531,-.418,.619]
  ],.068,.017,c,iron,chrome)
  g.vane([[.216,.011],[.371,-.007],[.714,-.061],[.644,-.034],[.274,.03]],.073,.012,brass)
  g.vane([[.411,w*.433],[.758,-.017],[.888,-.021],[.763,w*.435],[.629,w*.721],[.462,w*.692]],.063,.016,raven)
  g.vane([[.463,w*.556],[.753,.004],[.828,-.002],[.723,w*.362],[.579,w*.634]],.074,.007,cyan)
  g.vane([[.247,.057],[.31,.036],[.399,.034],[.34,.087],[.316,.085]],.076,.006,slate)
  for(const i of [0,1])rivet(g,.309+.044*i,.078,.055,.008)
  rivet(g,.361,.083,-w*.55,.012)
  guide(g,.128,.909,.016,-.058,.021,iron,brass)
  guide(g,.119,.864,.014,.041,.022,conductive,steel)
  // Thin cooling slots are visible when the arm presents its underside.
  g.vane([[.031,-.043],[.212,-.116],[.351,-.079],[.291,.063],[.146,.074],[.048,.026]],-.038,.022,black)
  for(let i=0;i<3;i++){
    const x=.137+.044*i
    g.beam([x,-.05,-.049],[x+.039,-.05,.013],.013,.013,i===2?brass:iron)
  }
}

function sleeve(g,w,serial){
  const burnished=serial===2
  const paint=burnished?brass:serial===0?patina:slate
  // Keyed rods nest inside the fixed barrels.
  for(let z of [-.058,.041])g.rod([.023,.015,z],[.323,.015,z],.0138,chrome,9)
  foil(g,[
    [.053,-.077,.062,-.08,.713],[.178,-w*.645,w*.428],
    [.313,-w*.805,w*.643,.019],[.674,-w*.819,w*.738],
    [.781,-w*.794,w*.721,-.003],[.906,-w*.548,w*.57,-.071],
    [.997,-w*.362,w*.301,-.143],[1.041,-w*.317,w*.126,-.178,.631]
  ],.001,.033,iron,raven,steel)
  foil(g,[
    [.133,-.083,.046],[.332,-w*.713,w*.131,.174],
    [.729,-w*.744,-w*.128,.212],[.95,-w*.341,-w*.272,-.282,.636]
  ],.016,.016,paint,iron,brass)
  g.rod([.202,.022,.011],[.841,.018,-.041],.014,raven,8)
  g.rod([.277,.031,.004],[.784,.027,-.039],.0085,aqua,8,.007)
  g.vane([[.332,.069],[.801,.003],[.724,.086],[.415,.118]],.012,.012,black)
  g.vane([[.649,.021],[.778,.008],[.692,.076],[.608,.093]],.021,.01,nickel)
  for(let i=0;i<3;i++){
    const x=.428+.058*i
    g.beam([x,.021,.074],[x+.028,.02,.047],.012,.012,i?iron:brass)
  }
  // A sleeved rail runs along the keel of the moving leaf.
  guide(g,.116,.957,-.018,-.043,.018,nickel,steel)
  guide(g,.19,.898,-.022,.029,.021,slate,brass)
  g.vane([[.218,-.084],[.355,-w*.749],[.747,-w*.706],[.796,-.065],[.413,-.049]],-.016,.014,burnished?nickel:slate)
  g.vane([[.337,-w*.514],[.616,-w*.597],[.666,-w*.469],[.386,-w*.409]],-.026,.006,cyan)
  g.vane([[.319,.063],[.698,.049],[.892,.082],[.647,w*.641],[.452,w*.587]],-.016,.019,serial===0?aged:iron)
  rivet(g,.454,-.026,.092,.011)
  rivet(g,.67,-.023,.082,.011)
}

function primary(g,L,w,serial,index){
  const band=serial===1||serial===4
  const main=index===2?white:band?aged:ceramic
  const lower=serial===3?nickel:steel
  g.rod([.021,-.018,-.043],[.316,-.018,-.043],.012,chrome,8)
  g.rod([.032,-.022,.029],[.371,-.022,.029],.014,chrome,8)
  foil(g,[
    [.064,-.061,.043,.18,.846],[.198,-w*.713,w*.442,.146],
    [.317,-w*.778,w*.587,.221],[L*.533,-w*.81,w*.598,.155],
    [L*.696,-w*.779,w*.48,-.032],[L*.853,-w*.671,w*.26,-.367,.776],
    [L*.969,-w*.433,-w*.14,-.634,.441],[L,-w*.363,-w*.276,-.756,.232]
  ],-.051,.043,iron,lower,chrome)
  foil(g,[
    [.171,-w*.579,-.034,-.076],[.259,-w*.71,.024,.311],
    [L*.567,-w*.729,-w*.149,.141],[L*.742,-w*.677,-w*.294,-.484],
    [L*.966,-w*.393,-w*.302,-2.66,.49]
  ],-.024,.014,main,iron,nickel)
  g.vane([[.244,.043],[.653*L,-.039],[.792*L,-.052],[.667*L,.014],[.533*L,.039],[.281,.073]],-.028,.012,raven)
  g.vane([[.321,.035],[.691*L,-.033],[.581*L,.004],[.359,.044]],-.02,.006,cyan)
  g.vane([[.226,.071],[.473*L,.039],[.751*L,-.003],[.623*L,w*.401],[.373*L,w*.524]],-.034,.011,band?brass:slate)
  // The underside has a recessed rib, a registration line and a stamped serial.
  g.vane([[.15,.044],[.256,-.023],[L*.557,-.069],[L*.813,-.064],[L*.704,-.029],[.302,.048]],-.071,.015,voided)
  g.vane([[.222,.021],[L*.487,-.046],[L*.746,-.058],[L*.558,-.03],[.263,.033]],-.081,.011,band?gold:brass)
  g.vane([[.326,-w*.676],[.596*L,-w*.714],[.711*L,-w*.576],[.429,-w*.436]],-.068,.012,slate)
  for(let j=0;j<3;j++){
    const x=(.386+j*.049)*L
    g.beam([x,-.076,-w*(.596+.022*j)],[x+.023,-.076,-w*(.49+.024*j)],.011,.01,(serial+j)%3===0?aqua:nickel)
  }
  rivet(g,.263,-.067,.071,.012)
}

export function flightPin(r,parent,index,j,n,span){
  const t=j/(n-1),knuckle=(j+.463)/n*span
  const w=index===2?.251-.021*t:index===1?.238:.223
  const L=index===2?1.081+.089*sin(PI*t)+.073*t:index===1?1.079-.082*t:.955+.107*t
  const serial=(j+index*2)%5
  r.bind(parent,g=>socket(g,knuckle))
  const base=r.bone(parent,[knuckle,0,.063],g=>covert(g,w,serial))
  const slide=r.bone(base,[0,0,0],g=>sleeve(g,w,serial))
  const tip=r.bone(slide,[0,0,0],g=>primary(g,L,w,serial,index))
  return {base,slide,tip,t,j,index,knuckle,L}
}
