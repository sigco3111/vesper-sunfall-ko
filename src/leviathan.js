import {v,rng,mix,PI,TAU,HALF,sin,cos,abs,max,min} from './math.js'
import {Forge,paint,shade,metal,glow} from './forge.js'
import {Fabricator} from './fabricate.js'
import {wreck,goldTrace,coolTrace,stripeRing,bronze,brass,gold,iron,zinc,dark,jade,rust} from './masonry.js'
import {salon} from './salon.js'
import {funnels} from './funnel.js'
import {ballast,lamella} from './ballast.js'
import {shellContact} from './hull.js'

// The last of the pilgrim ferries. Its flukes are caught in the old bridge
// and the empty promenade on its back has grown into a new treeline.
const bone=paint(0xd7c8a7,.244,.61),ivory=paint(0xe6e1c9,.167,.532)
const verdigris=metal(0x356262,.52,.581),teal=metal(0x1c3e44,.394,.69)
const cinnabar=paint(0x953b22,.426,.55),glass=metal(0x143238,.19,.561)
const umber=metal(0x6c3b23,.57,.51),seal=paint(0x111c22,.31,.64)
const weak=glow(0x7cece3,2.21),light=glow(0xffba41,2.36)
const side=[-1,1]

// Smooth the heavy shell casting over a longer section than the rolled
// fairings on the rider. Leave the deck furniture on standard cutters.
function casting(g,stations,p){
  return Fabricator.prototype.loft.call(g,stations,p,true,.631)
}

const crystal=paint(0x1f5261,.441,.113,.129)
const tide=glow(0x92e6dd,1.545)
const nickel=metal(0x737466,.268,.743)

function lens(g,s,at,scale,awake){
  const large=scale>2
  g.at(at,[0,s*HALF,0],()=>{
    const n=large?64:32
    g.turn([[-.98,.68],[-.43,1.07],[-.229,1.096],[-.072,1.04],[.096,.928]],teal,n)
    g.ring(0,0,-.164,1.081,.932,.072,zinc,n)
    g.ring(0,0,-.061,1.051,.932,.068,bronze,n)
    g.ring(0,0,.075,.982,.771,.149,seal,n)
    g.ring(0,0,.096,1.,.917,.134,brass,n)
    g.ring(0,0,.123,.894,.813,.089,verdigris,n)
    g.ring(0,0,.167,.834,.716,.174,teal,n)
    g.ring(0,0,.231,.762,.719,.071,nickel,n)
    g.turn([[.086,.731],[.247,.692],[.31,.648]],seal,n)
    g.ring(0,0,.288,.696,.559,.121,bronze,n)
    g.ring(0,0,.347,.674,.643,.032,iron,n)
    g.ring(0,0,.367,.615,.581,.069,gold,n)
    g.turn([[.011,.543],[.314,.564],[.393,.443]],glass,n)
    g.ring(0,0,.397,.519,.443,.079,awake?tide:bronze,n)
    g.ring(0,0,.434,.438,.409,.037,brass,n)
    g.orb(0,0,.368,.411,.411,.113,crystal,large?40:16,large?14:7)
    g.ring(0,0,.467,.333,.292,.059,awake?weak:iron,n)
    g.ring(0,0,.462,.291,.224,.08,verdigris,n)
    g.orb(0,0,.463,.231,.231,.078,seal,24,9)
    g.ring(0,0,.519,.221,.134,.037,awake?light:brass,32)
    g.ring(0,0,.543,.124,.117,.019,awake?weak:gun,32)
    g.orb(0,0,.493,.113,.113,.087,crystal,20,7)
    const count=large?16:9
    for(let j=0;j<count;j++){
      const a=j*TAU/count,b=TAU/count
      g.at([0,0,0],[0,0,a],()=>{
        g.box(.891,0,.192,.241,.084,.158,j%4===0?zinc:rust,large?.019:0)
        g.rod([.948,0,.231],[.948,0,.314],.044,iron,6,.035)
        g.box(.788,0,.266,.124,.057,.066,teal)
        g.ring(0,0,.175,.942,.831,.148,j%4?bone:cinnabar,4,[.052,b-.052])
        g.ring(0,0,.237,.803,.741,.119,j%3===2&&awake?tide:jade,4,[.076,b-.071])
        if(!large)return
        g.ring(0,0,.253,.913,.889,.043,iron,3,[.082,b-.109])
        g.ring(0,0,.312,.819,.798,.043,bronze,3,[.109,b-.078])
        g.ring(0,0,.35,.697,.681,.036,brass,5,[.012,b-.011])
        g.ring(0,0,.421,.561,.537,.058,j%2?zinc:coolTrace,4,[.057,b-.081])
        g.at([0,0,0],[0,0,b*.5],()=>{
          g.rod([.862,0,.214],[.862,0,.277],.021,nickel,6)
          g.box(.829,0,.261,.031,.062,.038,teal)
          g.box(.635,0,.376,.096,.044,.054,iron)
          g.rod([.635,0,.386],[.635,0,.417],.014,j%2?brass:zinc,6)
          g.box(.452,0,.438,.069,.024,.026,gun)
          g.box(.337,0,.477,.061,.031,.045,j%2?bronze:teal)
          g.box(.252,0,.506,.057,.021,.018,j%3?nickel:goldTrace)
          g.box(.179,0,.546,.077,.012,.021,teal)
        })
      })
    }
  },[scale,scale,scale])
}
function skull(g){
  casting(g,[[-32.76,0,-.127,4.314,1.481],[-30.52,0,1.279,6.313,2.819],
    [-25,0,1.824,8.312,4.735],[-17,0,1.961,9.715,6.125],
    [-10,0,1.234,10.471,7.245],[-4,0,.065,9.667,7.557]],teal)
  casting(g,[[-32.941,0,-.084,3.716,.649],[-31.61,0,-.414,6.19,1.138],
    [-23,0,-1.32,8.634,2.781],[-12,0,-1.91,9.768,4.381]],seal)
  casting(g,[[-32.371,0,-1.041,4.189,.371],[-30.54,0,-2.432,6.344,1.269],
    [-24.2,0,-3.06,7.568,1.988],[-17,0,-4.212,8.496,3.238]],bone)
  for(let s of side){
    // A split bow plate, raked cheek, fine bronze lower lip and cooling comb.
    casting(g,[[-33.07,s*2.127,.834,2.048,.468],[-30.686,s*3.141,2.716,3.068,1.492],
      [-26.29,s*3.867,4.472,3.672,2.113],[-20.81,s*4.2,5.481,4.124,2.307],
      [-15.05,s*5.29,6.673,3.211,2.139],[-12.381,s*6.019,7.208,1.339,1.008]],bone)
    casting(g,[[-32.82,s*.207,1.438,.121,.127],[-29.6,s*.268,4.812,.241,.254],
      [-25.41,s*.46,6.862,.423,.418],[-19.146,s*1.772,7.966,.823,.656],
      [-9.279,s*3.12,8.515,.287,.226]],brass)
    casting(g,[[-31.321,s*5.61,.242,.611,.39],[-25.191,s*7.443,1.784,.97,1.168],
      [-21.19,s*8.571,3.016,.941,1.723],[-16.184,s*9.213,5.456,.904,1.796],
      [-11.174,s*10.211,6.684,.518,.488]],ivory)
    g.cable([[s*3.62,.257,-32.951],[s*6.482,.153,-30.113],[s*8.177,.38,-24.633],[s*9.672,.557,-17.32]],.222,brass,8)
    for(let i=0;i<17;i++){
      let t=i/16,z=-30.21+t*11.684,x=s*(6.546+2.638*t+.344*sin(PI*t))
      g.rod([x,.42+t*.879,z],[x*.943,-2.62,z-.579],.143,i%4?iron:brass,6,.086)
      if(i%3===0)g.box(x,.681+.827*t,z,.327,.252,.34,cinnabar)
    }
    lens(g,s,[s*9.932,2.818,-16.781],2.695,true)
    lens(g,s,[s*9.496,1.674,-20.381],.813,false)
    for(let i=0;i<4;i++){
      let z=-13.271+1.739*i
      g.at([s*(10.011-.164*i),1.116,z],[.262+s*.011,.094*s,-s*.14],()=>{
        casting(g,[[-.971,0,-.392,.632,3.062],[.087,s*.37,.231,.92,4.72],
          [1.879,s*.795,1.31,.61,4.411],[2.619,s*1.063,3.331,.196,2.071]],i%3?verdigris:cinnabar)
        lamella(g,s,i)
      })
    }
    g.rod([s*4.26,6.348,-18.831],[s*6.841,8.451,-10.181],.356,bronze,7,.192)
    g.rod([s*5.43,6.212,-22.68],[s*7.868,6.528,-16.921],.243,jade,8,.49)
    g.rod([s*7.83,6.528,-16.921],[s*9.481,5.812,-11.71],.412,cinnabar,8,.292)
  }
}

// The maintenance spine crosses each pivot, with a walking strip on
// both sides. The overlap allows the tail to curl without opening a gap.
function dorsal(g){
  const lift=[8.601,8.417,7.684,6.923,6.419,6.493,6.881,7.341,7.988,8.908,9.183,8.523]
  const width=[3.941,3.834,3.671,3.571,3.484,3.374,3.244,3.13,3.116,3.13,3.023,3.433]
  const d=2.645
  for(let i=0;i<lift.length-1;i++){
    const y=lift[i],h=lift[i+1],w=width[i],k=width[i+1]
    const z=10.868+i*d,t=z+d
    const tone=i%3===0?jade:verdigris
    casting(g,[[z-.174,0,y-.997,w*.83,.832],[z+.054,0,y-1.309,w,1.296,.19],
       [t-.089,0,h-1.261,k,1.261,.19],[t+.187,0,h-.691,k*.88,.531,.222]],tone)
    for(let s of side){
      const A=v(s*w*.796,y-.044,z+.052),B=v(s*k*.796,h-.052,t-.063)
      g.beam(A,B,.172,.207,bronze,.061)
      const X=v(s*w*.691,y-.01,z+.137),Y=v(s*k*.691,h-.012,t-.213)
      g.beam(X,Y,.142,.084,seal)
      g.beam(X,Y,.052,.103,i%2?zinc:goldTrace)
      for(let j=0;j<4;j++){
        const f=.161+j*.209,px=mix(w,k,f)*.584*s
        const py=mix(y,h,f),pz=z+f*d
        g.box(px,py-.012,pz,.512,.134,.092,j===0?brass:iron)
      }
      g.rod([A.x,A.y-.291,z+.378],[A.x,A.y+.167,z+.378],.164,iron,10,.13,.026)
      g.rod([A.x,A.y+.124,z+.378],[A.x,A.y+.188,z+.378],.096,brass,6)
      // Gussets key the two sides to the round casting beneath them.
      g.fin([[z+.115,y-1.64],[z+.157,y-.927],[t-.119,h-.83],[t-.332,h-1.899],
        [t-.926,h-2.641]],s*k*.891,.445,teal,.085)
      g.rod([s*.897*k,h-1.61,t-1.032],[s*1.036*k,h-1.61,t-1.032],.264,brass,12,.198)
    }
  }
}

function flukes(g){
  // Ten independent hoops link the ribs to a breached pair of steering vanes.
  for(let i=0;i<10;i++){
    const z=11+i*2.751,u=i/9
    const y=-1.943+u*u*8.423
    const r=7.621-5.712*u
    g.at([0,y,z],[-.617*u,.024*sin(6*u),.32*sin(1.38*u)],()=>{
      g.turn([[-2.14,r*.798],[-1.319,r],[.835,r*.983],[1.946,r*.695]],seal,20)
      g.ring(0,0,.146,r*1.117,r*.841,1.211,i%4===1?bone:verdigris,24)
      g.ring(0,0,.826,r*1.078,r*.866,.201,brass,24)
      if(i===2||i===7)g.ring(0,0,-.613,r*1.078,r*.866,.133,weak,24)
      for(let s of side){
        g.rod([s*r,.446,-2.73],[s*r*1.003,.087,.274],.208,bronze,8,.317)
        casting(g,[[-.764,s*r*.571,r*.571,1.517,.712],
          [.422,s*r*.653,r*.691,1.85,1.079],[2.614,s*r*.612,r*.669,.872,.586]],
          i%3===1?rust:bone)
      }
      casting(g,[[-.742,0,r*.996,1.43,.598],[.663,0,r*1.237,1.169,1.779],
        [2.771,0,r*1.388,.636,1.03],[4.136,0,r*1.484,.121,.211]],i%2?bronze:teal)
    })
  }
  g.at([0,6.406,36.422],[-.326,.036,.276],()=>{
    for(let s of side){
      const broken=s===1
      g.rod([0,0,-1],[s*7.724,.861,1.023],1.116,iron,10,.726)
      lens(g,s,[s*2.012,.42,.12],1.831,false)
      for(let j=0;j<5;j++){
        const x=2.17+j*2.686
        if(j>2&&broken)continue
        const z=j*1.252-2.386,y=j*.316
        const endX=x+3.44
        casting(g,[[z-1.044,s*x,y,.215,.492],[z,s*(x+.824),y,1.481,.921],
          [z+4.182,s*(x+1.93),y+.427,2.063,.794],[z+7.363,s*(x+2.851),y+.517,1.095,.473],
          [z+8.11+j*.223,s*endX,y+.658,.184,.11]],j===3?cinnabar:bone)
        g.rod([s*x,y+.919,z],[s*(endX-.79),y+1.229,z+5.619],.163,brass,7,.069)
        g.beam([s*x,y+.996,z+1.137],[s*(x+.71),y+1.198,z+3.782],.719,.152,verdigris)
      }
      if(broken){
        g.rod([s*5,.572,-.271],[s*12.776,1.363,3.61],.271,rust,9,.17)
        for(let i=0;i<3;i++){
          let last=v(9.42,1.932,3.68+.31*i)
          for(let j=0;j<9;j++){
            const t=(j+1)/9,next=v(9.42+3.111*t+sin(PI*t)*.336*i,1.932-t*t*(10.14+2*i),3.68+.31*i+t*2.97)
            g.rod(last,next,.069,iron,5)
            last=next
          }
        }
      }
    }
  })
}

function cabin(g){
  casting(g,[[-13.28,0,-1.121,8.72,7.916],[-7.349,0,-1.206,9.64,8.131],
    [3.176,0,-1.186,8.175,7.541],[12.912,0,-1.631,6.577,7.061],[20.53,0,-2.11,5.482,5.332]],seal)
  for(let s of side){
    for(let i=0;i<7;i++){
      const x=9.49-i*.518,z=-3.89+i*3.367
      casting(g,[[z-2.87,s*x,-.566,1.782,3.391],[z-1.866,s*x,.421,2.211,4.96],
        [z+1.214,s*(x-.661),.247,1.999,4.817],[z+3.974,s*(x-1.096),-.023,.661,2.61]],
        i===3||i===6?verdigris:bone)
      ballast(g,s,x,z,i,lens)
    }
    // The grounded fins are still hinged at the shoulder.
    g.at([s*9.813,-3.164,-6.081],[.173,s*.064,s*-.15],()=>{
      g.rod([0,0,0],[s*9.56,0,3.41],1.22,teal,14,.561)
      for(let i=0;i<4;i++){
        let k=i*2.52
        casting(g,[[-1+k,s*2,0,1.373,.675],[3+k,s*5.471,.019,4.137,1.121],
          [9+k,s*12.21,1.11,3.73,.752],[15+k,s*(18.-i),2.113,.168,.189]],i===2?cinnabar:ivory)
        g.rod([s*1.291,1.142,.046+k],[s*11.4,1.871,8.617+k],.184,brass,8,.091)
      }
    })
  }
}

function planking(g){
  const r=rng(3134256)
  const teak=paint(0x71563a,.147,.713)
  // Narrow caulked strips along the passenger deck. A wider steel grid is
  // exposed either side of the chart table in the open air above it.
  g.box(0,8.595,-.22,13.99,.123,23.408,seal)
  g.box(0,13.12,.098,10.944,.087,17.441,seal)
  for(let i=-5;i<=5;i++){
    const x=i*.981
    for(let j=0;j<7;j++){
      const z=(j-3)*2.476+.098
      if(Math.hypot(x,z)<2.883)continue
      const edge=abs(i)>3
      const tone=r.choice([verdigris,teal,jade,verdigris,verdigris,iron])
      const y=r.range(13.169,13.178)
      g.box(x,y,z,.961,.076,2.452,shade(tone,r.range(.73,1.19)),.025)
      if(edge)for(let s of side){
        if(Math.hypot(x,z+s*1.091)<4.687)continue
        g.rod([x,y,z+s*1.091],[x,y+.063,z+s*1.091],.053,brass,7,.046)
        g.box(x,y+.035,z+s*.863,.592,.024,.032,bronze)
      }
    }
    if(abs(i)>4)continue
    for(let s of side){
      g.box(x,8.643,s*9.862-.22,.958,.061,3.578,toneDeck,.026)
      g.box(x,8.667,s*9.545-.22,.095,.019,2.942,brass)
    }
  }
  stripeRing(g,0,13.197,0,4.524,4.261,.057,bronze,72)
  stripeRing(g,0,13.215,0,4.481,4.338,.041,gun,72)
  for(let i=0;i<18;i++){
    const a=TAU*i/18
    stripeRing(g,0,13.236,0,4.392,4.338,.022,i%3===1?goldTrace:brass,4,[a+.017,a+.253])
    g.at([0,0,0],[0,-a,0],()=>{
      g.rod([4.429,13.191,0],[4.429,13.276,0],.057,zinc,6,.043)
    })
  }
  for(const s of side){
    g.box(s*5.395,13.168,.096,.118,.139,17.422,bronze,.026)
    g.box(s*5.814,12.551,.087,.176,.151,18.084,teal,.044)
    g.box(s*7.343,8.051,-.19,.172,.155,24.047,teal,.036)
    g.box(s*6.73,8.681,-.244,.193,.139,23.341,bronze,.034)
    for(let i=0;i<7;i++){
      const x=s*(4.564+i*.312)
      for(let j=0;j<8;j++){
        const k=.25*(i%3-1),z=(j-3.5)*2.79-.2+k
        const y=r.range(8.649,8.658)
        g.box(x,y,z,.297,.083,2.771,shade(teak,r.range(.66,1.372)),.011)
        for(let t of side)g.rod([x,y,z+1.271*t],[x,y+.053,z+1.271*t],.027,zinc,6)
      }
    }
  }
}
const toneDeck=metal(0x52776c,.57,.368),gun=metal(0x253437,.431,.716)

function promenade(g,land){
  g.loft([[-17.2,0,7.24,2.33,.744],[-10,0,6.571,7.739,1.601],[6,0,6.482,7.348,1.39],[13.167,0,5.458,5.294,1.413]],verdigris)
  g.box(0,8.026,-.22,14.82,.477,24.2,brass,.14)
  g.box(0,8.393,-.22,14.43,.441,23.891,bone,.153)
  g.box(0,12.521,.098,11.749,.721,18.296,brass,.213)
  g.box(0,12.933,.098,11.439,.44,18.127,bone,.156)
  planking(g)
  for(let s of side){
    for(let i=0;i<9;i++){
      const z=-7.823+1.975*i
      if(s<0&&i===1)continue
      g.rod([s*5.544,8.488,z],[s*5.544,12.267,z],.152,bronze,8,.119)
      g.rod([s*5.544,11.53,z],[s*5.544,12.327,z],.144,bone,8,.347)
      g.rod([s*5.544,8.624,z],[s*5.544,8.967,z],.249,teal,9,.191)
      for(let y of [8.991,11.513,11.896]){
        const r=y>11.78?.271:.175
        g.rod([s*5.544,y-.052,z],[s*5.544,y+.09,z],r,brass,9,r,.031)
      }
    }
    for(let z of [-10.98,-4.98,1.02,7.02]){
      const x=s*6.831
      g.rod([x,9.682,z],[x,9.682,z+4.74],.072,brass,9)
      for(const height of [9.019,9.391])g.rod([x,height,z],[x,height,z+4.74],.023,zinc,6)
      for(let j=0;j<5;j++){
        const w=z+j*1.18
        g.rod([x,8.583,w],[x,9.741,w],.056,bronze,6,.079)
        g.rod([x,8.64,w],[x,8.936,w],.102,teal,7,.073)
        g.rod([x,9.572,w],[x,9.754,w],.106,teal,9,.101,.018)
        g.orb(x,9.761,w,.081,.052,.081,j%4===0?goldTrace:brass,9,4)
      }
    }
    funnels(g,land,s)
  }
}

export function leviathan(e,land,env){
  const g=new Forge(false,480000,425000),rnd=rng(125147)
  g.ignore=[]
  const at=v(-78.25,2.346,-249.331),yaw=-1.854
  env.ferry=at
  const firstVine=env.vines.length,first=land.solids.length
  g.at(at,[0,yaw,0],()=>{
    const point=(x,y,z)=>v(x,y,z).applyMatrix4(g.frame)
    function hold(x,z,h,w,d,lo=-9){
      const p=point(x,h,z)
      return land.addBox(p.x,p.z,w,d,p.y,lo+at.y,'The Tidebearer',yaw)
    }
    function garden(x,y,z,w,d){
      const p=point(x,y,z)
      env.garden(p.x,p.y,p.z,d,w)
    }
    function vine(x,y,z,fall,w){
      const p=point(x,y,z)
      env.vine(p.x,p.y,p.z,fall,w,yaw+(x<0?-1:1)*Math.PI*.5)
    }
    skull(g);cabin(g);flukes(g)
    dorsal(g)
    shellContact(g,land,at,yaw)
    promenade(g,land)
    salon(e,g,env)
    hold(0,-.22,8.682,7.216,12.08).sill=1.374
    hold(0,.14,13.208,5.61,8.933,8.272).opening={side:1.912,end:1.844}

    garden(0,13.24,6.863,3.838,2.36)
    garden(0,13.24,-6.61,3.838,2.16)
    garden(0,8.671,10.182,6.632,1.63)
    garden(0,8.613,-10.241,6.43,1.44)
    for(let s of side){
      for(let j=0;j<6;j++){
        const z=-9.353+3.51*j
        vine(s*7.172,8.761,z,rnd.range(2.1,9.21),rnd.range(1.5,5.12))
        if(j>0&&j<5)vine(s*5.593,13.228,z,rnd.range(1.65,5.512),rnd.range(1.742,3.717))
      }
      vine(s*8.487,6.873,-18.921,5.216,3.972)
      garden(s*3.782,7.949,-19.18,1.48,2.56)
      vine(s*6.382,6.171,-25.34,5.448,2.932)
      vine(s*7.532,7.72,40.18,8.76,4.31)
    }
  })
  wreck(e,land,env,g,'The Tidebearer · stranded ferry',first,firstVine)
}
