import {v,segment} from './math.js'
import {paint,metal,glow} from './forge.js'
import {zinc,brass,bronze,iron,goldTrace,coolTrace,jade,rust} from './masonry.js'
const seal=metal(0x1a2529,.341,.537),copper=metal(0x9e633a,.418,.69)
const skin=paint(0xdccca7,.231,.527),teal=metal(0x1d4043,.411,.677)
const cinnabar=paint(0x7d301f,.291,.541)

function boss(g,s,x,y,z,r,tone){
  g.rod([s*(x-.371),y,z],[s*x,y,z],r*1.311,teal,12,r*1.093,.055)
  g.rod([s*(x-.069),y,z],[s*(x+.126),y,z],r,tone,14,r,.031)
  g.rod([s*(x+.082),y,z],[s*(x+.179),y,z],r*.49,seal,8,r*.351)
  g.box(s*(x+.184),y,z,.019,r*.146,r*.469,zinc)
}

function jacket(g,a,b,hue,r){
  const d=a.distanceTo(b)
  g.using(segment(a,b),()=>{
    g.turn([[0,1.04*r],[.023*d,1.135*r],[.558*d,1.07*r],[.591*d,.931*r]],hue,12)
    g.turn([[.561*d,.701*r],[.61*d,.691*r],[.911*d,.673*r],[d,.881*r]],zinc,14)
    for(let k=0;k<7;k++){
      const z=d*(.091+.057*k)
      g.ring(0,0,z,1.197*r,r*.993,d*.016,k%3!==0?seal:bronze,12)
    }
    for(let a of [.061,.51,.574,.881,.94])g.ring(0,0,d*a,(a>.61?.938:1.269)*r,r*.61,.32*r,a===.881?teal:brass,12)
    g.rod([r*.95,r*.42,.128*d],[r*1.137,r*.317,.691*d],r*.264,bronze,7,.203*r)
    g.rod([r*1.143,r*.317,.691*d],[r*.723,r*.247,.93*d],r*.208,iron,7)
  })
}

function throat(g,s,h,active){
  g.at([s*.09,h,-1.026],null,()=>{
    g.box(0,0,0,.386,2.198,.97,teal,.137)
    g.box(s*.124,0,0,.23,1.931,.789,seal,.068)
    for(const k of [-1,1]){
      g.box(s*.184,0,.414*k,.189,1.943,.066,bronze)
      for(let y of [-.997,.987])g.rod([s*.166,y,k*.293],[s*.338,y,k*.293],.067,brass,7)
    }
    for(let j=0;j<8;j++){
      g.at([s*.271,(j-3.5)*.217,0],[0,0,-s*.36],()=>{
        g.box(0,0,0,.24,.091,.673,j===1||j===6?copper:iron,.021)
        if(j%2===1)g.box(s*.092,.051,0,.082,.031,.497,j===5&&active?coolTrace:brass)
      })
    }
  },[1,.929,.86])
}

// The barrels beside each ballast tank set the trim of a separate rib.
// Keep the mounting pads and sight on its sloping tangent plane.
export function ballast(g,s,x,z,i,lens){
  g.at([s*(x+1.67),0,z],[0,-s*.272,0],()=>{
    const painted=i===2||i===6
    const A=v(s*.419,-1.671,1.501),B=v(s*.426,4.129,.712)
    g.fin([[.069,-1.684],[1.271,3.974],[1.586,3.714],[1.777,-1.77]],s*.084,.247,teal,.049)
    jacket(g,A,B,painted?cinnabar:bronze,.237)
    g.rod([s*.138,-1.573,-1.596],[s*.128,3.684,-1.596],.086,iron,8)
    g.rod([s*.139,.39,-1.596],[s*.159,2.669,-1.596],.044,jade,6)
    const plate=painted?rust:brass
    g.box(s*.06,-1.609,1.237,.732,.637,1.392,teal,.088)
    boss(g,s,.512,-1.538,1.473,.309,plate)
    g.beam([s*.061,-.157,-1.542],[s*.144,.076,.906],.22,.14,bronze,.037)
    g.beam([s*.08,-.343,-1.543],[s*.103,-.145,.906],.123,.103,seal)
    g.box(s*.053,3.461,.048,.521,.382,1.917,teal,.099)
    g.box(s*.214,3.529,-.079,.192,.091,1.465,brass,.031)
    g.box(s*.207,3.313,-.173,.174,.042,1.279,iron)
    g.beam([s*.254,4.064,.727],[-s*1.822,6.387,.313],.686,.951,iron,.124)
    g.beam([s*.226,4.079,.679],[-s*1.769,6.469,.287],.783,.33,bronze,.067)
    g.beam([s*.331,3.919,.697],[-s*.28,5.038,.677],.882,.71,teal,.108)
    if(i>0){
      g.rod([s*.18,3.611,-1.172],[-s*1.08,5.924,-1.292],.179,brass,9,.111)
      g.rod([-s*1.041,5.826,-1.291],[-s*1.684,6.214,-.31],.168,iron,9,.111)
      g.beam([-s*1.546,6.246,-.411],[-s*1.868,6.384,.424],.364,.413,teal,.081)
      boss(g,s,.281,3.677,-1.182,.196,copper)
    }
    boss(g,s,.581,4.118,.701,.391,plate)
    throat(g,s,2.378,i===3)
    if(i%2===1)lens(g,s,[s*.508,1.353,.178],.843,i===3)
    else{
      g.fin([[-.381,.269],[-.321,3.269],[.372,3.104],[.719,.443]],s*.061,.237,painted?teal:skin,.079)
      g.box(s*.201,1.883,.073,.114,2.364,.294,seal,.041)
      g.box(s*.253,1.931,.071,.09,1.882,.109,bronze,.026)
      for(let y of [1.298,2.654])boss(g,s,.226,y,.068,.192,i===2?goldTrace:brass)
    }
    for(let y of [.243,3.479])boss(g,s,.209,y,-1.562,.116,zinc)
  })
}

// Paired spines stand proud of each gill. Keep the lit slit behind four
// retaining bridges so it does not read as a strip painted on the plate.
const blue=glow(0x8ed1c8,1.467)
export function lamella(g,s,i){
  g.fin([[-.121,-2.061],[.021,2.873],[.527,4.039],[1.648,5.043],
     [2.024,3.197],[1.178,-1.867]],s*1.136,.415,teal,.086)
  g.fin([[.354,-1.827],[.407,2.409],[1.157,4.332],[1.542,4.571],[1.316,-1.112]],s*1.357,.136,seal,.038)
  jacket(g,v(s*1.37,-1.756,.226),v(s*1.416,3.542,.717),i%2?iron:copper,.16)
  g.rod([s*1.437,3.381,.712],[s*1.451,4.434,1.703],.138,brass,7,.074)
  boss(g,s,1.474,-1.64,.238,.312,bronze)
  boss(g,s,1.471,3.471,.703,.222,copper)
  boss(g,s,1.474,4.436,1.719,.153,jade)
  g.at([1.453*s,1.711,1.331],[.127,0,0],()=>{
    g.box(-.071*s,0,0,.254,4.981,.666,seal,.082)
    for(let k of [-1,1])g.rod([.064*s,-2.381,k*.216],[.064*s,2.431,k*.216],.052,k===-1?brass:jade,8)
    g.box(.067*s,.022,0,.087,3.732,.271,i>2?jade:blue,.029)
    for(let j=0;j<6;j++){
      const y=(j-2.5)*.804
      g.box(.077*s,y,0,.179,.084,.644,j%2===0?copper:teal,.021)
      if(j===0||j===5)g.box(.073*s,y,.01,.197,.258,.547,iron,.051)
      for(let t of [-1,1])g.rod([.159*s,y,.219*t],[.202*s,y,.219*t],.046,brass,6)
    }
  })
}
