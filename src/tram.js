import {v,rng,TAU,PI,HALF,abs,sin,cos,min,max,floor,mix} from './math.js'
import {Forge,shade,metal,paint} from './forge.js'
import {goldTrace,coolTrace,lumen,brass,basalt,limestone,bronze,iron,jade,rust,stone,grit,glaze,batch} from './masonry.js'

const sides=[-1,1]
const wheel=metal(0x2e3937,.417,.83)
const caulk=paint(0x23221a,.115)
const green=metal(0x336255,.376,.683)
const vermilion=metal(0x9f4330,.442,.633)
const body=metal(0xd3b884,.381,.657)
const smoked=metal(0x24413f,.232,.726)
const label=metal(0x192a24,.36,.691)
const amber=metal(0xf2ad3d,.26,.51)

function runningGear(g,r){
  g.box(0,.647,0,10.8,.546,2.377,wheel,.073)
  g.box(0,.447,0,4.55,.452,2.597,iron,.073)
  for(let s of sides){
    const cx=s*3.687
    g.box(cx,.614,0,2.889,.359,2.132,iron,.084)
    g.box(s*5.434,.726,0,.652,.366,1.88,jade,.096)
    g.box(s*5.739,.671,0,.833,.216,.331,iron)
    g.box(s*6.006,.681,0,.206,.41,.528,bronze,.037)
    for(let t of sides){
      g.box(cx,.632,t*1.118,2.742,.215,.081,green)
      for(let k=0;k<3;k++){
        const a=cx+.274*(k-1)
        g.rod([a,.342,t*.976],[a,.804,t*.976],.082,caulk,7)
        for(let j=0;j<7;j++)g.rod([a,.352+j*.054,t*.976],[a,.381+j*.054,t*.976],.117,bronze,8)
      }
      for(let j of sides){
        const x=cx+j*.946
        g.at([x,.448,t*.966],[0,t<0?PI:0,0],()=>{
          g.turn([[-.174,.373],[-.13,.421],[.079,.421],[.116,.393],[.127,.286],[.16,.244],[.227,.211]],wheel,20)
          g.ring(0,0,.072,.423,.384,.035,jade,24)
          g.ring(0,0,.218,.222,.177,.071,rust,14)
          g.rod([0,0,.218],[0,0,.295],.113,brass,8)
          for(let n=0;n<7;n++){
            let a=n*TAU/7
            g.rod([.254*sin(a),.254*cos(a),.142],[.254*sin(a),.254*cos(a),.19],.024,iron,5)
          }
        })
      }
    }
    g.rod([-2.92,.292,s*.835],[2.919,.292,s*.835],.129,green,12)
    for(let j=-2;j<=2;j++){
      g.box(j*.852,.391,s*1.298,.546,.259,.133,j%2?green:bronze)
      g.box(j*.852,.391,s*1.366,.442,.121,.081,wheel)
    }
  }
}

function cab(g,r,c){
  // The end vestibules turn through eight narrow lights. A cracked
  // destination blind survives above the headlamp and the brass buffers.
  for(let i=0;i<8;i++){
    const a=(i+.5)*PI/8-HALF,x=1.406*sin(a),z=1.406*cos(a)
    g.at([x,0,z],[0,a,0],()=>{
      const w=.573
      g.box(0,1.432,0,w,.934,.138,c)
      g.box(0,2.839,-.057,w,1.918,.099,caulk)
      g.quad([-w*.5,1.938,.012],[w*.5,1.938,.012],[w*.5,3.546,.012],[-w*.5,3.546,.012],glaze(smoked))
      g.box(0,3.762,0,w,.494,.221,body)
      g.box(-w*.49,2.758,.047,.093,1.867,.136,body)
      for(let y of [1.26,1.866,3.206,3.468])g.box(0,y,.071,w,.068,.047,y<2?brass:green)
      if(i===1||i===6){
        g.rod([0,1.536,.06],[0,1.536,.18],.142,iron,10)
        g.rod([0,1.536,.163],[0,1.536,.196],.106,amber,10)
      }
    })
  }
  g.box(0,3.739,1.497,1.106,.457,.197,green,.061)
  g.box(0,3.745,1.601,.953,.349,.058,label)
  g.beam([-.191,3.871,1.643],[-.096,3.625,1.643],.038,.038,brass)
  g.beam([-.096,3.625,1.643],[.016,3.871,1.643],.038,.038,brass)
  g.box(.131,3.749,1.643,.047,.241,.026,goldTrace)
  for(let s of sides)g.box(.318*s,3.749,1.643,.052,.056,.026,brass)
  g.rod([0,1.507,1.334],[0,1.507,1.567],.319,green,18,.242)
  g.ring(0,1.507,1.565,.259,.202,.091,bronze,21)
  g.orb(0,1.507,1.587,.204,.204,.084,goldTrace,16,6)
  for(let s of sides)g.rod([s*.709,.947,1.147],[s*.709,.947,1.484],.146,wheel,9,.213)
}

export function car(ward,x,z,h,turn=0,red=true){
  const {land,e,env,loc,yaw}=ward
  const r=rng(79843+floor(89*x))
  const first=land.solids.length
  const g=new Forge(),coat=red?vermilion:green
  const origin=loc(x,h,z),angle=turn+yaw
  const carousel=r.range(-.196,.136)
  g.at(origin,[0,angle,0],()=>{
    runningGear(g,r)
    g.box(0,1.012,0,8.787,.277,2.84,green,.118)
    g.box(0,2.623,0,8.214,2.996,2.589,label,.167)
    g.box(0,3.993,0,8.632,.344,2.966,green,.083)
    g.box(0,3.967,0,8.679,.112,3.074,bronze)
    g.box(0,4.2,0,8.691,.335,2.764,jade,.147)
    for(let u of sides){
      g.at([u*4.266,0,0],[0,u*HALF,0],()=>{
        cab(g,r,coat)
        env.lamps.push({p:v(0,1.534,1.99).applyMatrix4(g.frame)})
        for(let [y,rad,d,c] of [[1.004,1.457,.217,green],[3.963,1.493,.097,bronze],[4.081,1.47,.171,green],[4.191,1.377,.307,jade]]){
          g.rod([0,y-d*.5,0],[0,y+d*.5,0],rad,c,32,rad-.068,.03)
        }
      })
      g.at([0,0,0],[0,u>0?0:PI,0],()=>{
        g.box(0,1.416,1.33,8.491,.937,.147,coat)
        g.box(0,3.748,1.339,8.561,.451,.163,body)
        for(let y of [1.102,1.26,1.83,1.89,3.544,3.851])g.box(0,y,1.436,8.499,.048,.079,bronze)
        for(let i=-3;i<=3;i++){
          const x=i*1.216,lo=x-.557,hi=x+.546
          const pane=r.choice([smoked,smoked,paint(0x152b32,.52,.329)])
          if(r()>.196)g.quad([lo,1.92,1.362],[hi,1.92,1.362],[hi,3.532,1.362],[lo,3.532,1.362],glaze(pane,false))
          g.box(x-.601,2.747,1.362,.117,1.814,.133,body)
          g.box(x,3.211,1.403,1.182,.066,.071,green)
          if(abs(i)===2){
            const t=r()>.73?.369:.0
            g.at([x,0,1.487],[0,t,0],()=>{
              g.box(0,1.47,0,1.128,.946,.073,coat)
              g.box(0,2.412,0,.067,2.992,.101,body)
              for(let s of sides){
                g.box(s*.558,2.414,0,.076,2.973,.081,green)
                g.box(s*.115,1.764,.081,.048,.229,.087,brass)
              }
            })
            g.box(x,.83,1.407,1.351,.192,.604,iron)
          }else{
            for(let j=0;j<5;j++)g.box(x+.182*(j-2),1.385,1.42,.04,.107,.043,rust)
          }
        }
        g.ring(0,1.527,1.48,.226,.196,.06,brass,18)
        g.rod([0,1.527,1.43],[0,1.527,1.528],.133,body,8)
      })
    }

    g.box(.16,4.472,0,6.447,.312,1.771,green,.118)
    for(let i=0;i<12;i++)g.box(.622+i*.199,4.647,.03,.094,.164,1.717,jade)
    g.box(-1.962,4.697,0,1.781,.267,1.479,iron)
    g.at([-1.869,4.825,0],[0,carousel,0],()=>{
      for(let s of sides){
        const a=v(-.637,0,.448*s),b=v(1.308,.656,.512*s),q=v(-.525,1.564,.536*s)
        g.beam(a,b,.082,.074,bronze)
        g.beam(b,q,.095,.074,iron)
        g.beam([.41,0,.48*s],[1.088,.751,.487*s],.072,.057,rust)
        g.rod([-.644,.014,.448*s],[-.644,.039,.658*s],.179,jade,11)
      }
      g.rod([-.52,1.564,-1.02],[-.52,1.564,1.02],.062,bronze,6)
      g.rod([1.307,.655,-.547],[1.307,.655,.547],.087,jade,6)
    })
    for(let [a,b] of [[-3.698,-1.373],[1.67,1.372],[3.92,-1.34]]){
      const p=v(a,4.318,b).applyMatrix4(g.frame)
      const n=v(0,0,Math.sign(b)).transformDirection(g.frame)
      env.plants.push([p,n,1.213,0])
      env.vine(p.x,p.y,p.z,r.range(2.02,4.341),1.864,angle+(b<0?PI:0))
    }
    land.addBox(origin.x,origin.z,5.182,1.494,origin.y+4.478,origin.y-.144,'Streetcar',angle)
    const p=v(-1.772,6.419,0).applyMatrix4(g.frame)
    land.addBox(p.x,p.z,1.316,.708,p.y,origin.y+4.42,'Collector',angle)
  })
  land.cladding(first,batch(e,g,'A stalled streetcar'))
}

export function droop(g,a,b,sag,width,p=wheel,n=12){
  let u=a
  for(let i=1;i<=n;i++){
    const t=i/n,point=a.clone().lerp(b,t)
    point.y-=4*t*(1.-t)*sag
    g.rod(u,point,width,p,width>.08?7:4)
    u=point
  }
}

function stop(ward,z){
  const {e,land,env,loc,yaw}=ward
  const r=rng(51475)
  const g=new Forge()
  const first=land.solids.length
  const origin=loc(0,0,z)
  g.at(origin,[0,yaw,0],()=>{
    for(const [x,width,span] of [[-46,20,12.98],[-63.62,15.24,4.12],[-76.543,5.04,4.12]]){
      const p=v(x,0,0).applyMatrix4(g.frame)
      const pad=land.addBox(p.x,p.z,width*.5,span*.5,p.y,p.y-1.49,'Terminus',yaw)
      land.terrace(pad,(u,b)=>abs(abs(b)-.964)<.085?.137:0.)
      g.box(x,-.472,0,width,.884,span,stone)
      g.box(x,-1.104,0,width-.077,.481,span-.641,grit)
      for(let i=0;i<width;i+=1.17){
        const off=i-width*.5,l=min(1.17,width-i)
        g.box(x+off+l*.5,-.11,0,l-.029,.216,span+.016,r()<.37?limestone:stone)
      }
      for(let s of sides){
        g.box(x,-.792,s*span*.5,width,.164,.187,green)
        g.box(x,-1.426,s*(span*.5-.79),width,.318,.713,iron)
      }
    }
    for(const d of [-40,-53,-59,-69,-76]){
      const wide=d>-56
      const p=v(d,-1.312,0).applyMatrix4(g.frame)
      const a=wide?4.4:1.28,b=wide?2:1.23
      land.addBox(p.x,p.z,b,a,p.y,-6,'Terminus pier',yaw)
      const drop=p.y+6
      g.box(d,-drop*.5-1.128,0,b*2,drop,a*2,grit)
      g.box(d,-1.672,0,b*2+.541,.724,a*2+.873,bronze)
      for(let s of sides){
        const sign=s*a
        g.beam([d,-5.76,sign*.746],[d+3.847*s,-1.092,sign*.746],.646,.692,jade)
        g.box(d,-drop*.5,sign,1.166,drop,.813,stone)
        g.box(d,-drop*.5,sign*1.046,.638,drop,.933,iron)
        g.box(d,-drop*.5,sign*1.055,.164,drop,.968,brass)
        const top=v(d,0,sign*(wide?1.466:1.646)).applyMatrix4(g.frame)
        env.vine(top.x,top.y,top.z,r.range(2.2,7.5),r.range(1.715,4.749),yaw+(s>0?0:PI))
      }
    }
    for(let s of sides){
      g.beam([-71.216,-.192,s*1.183],[-72.946,-.433,s*1.244],.193,.162,rust)
      g.beam([-73.27,.177,s*.844],[-74.39,-.204,s*1.309],.246,.146,iron)
      g.beam([-55.93,.39,s*5.769],[-36.02,.39,s*5.769],.116,.139,green)
      for(let i=0;i<9;i++){
        const x=-55.78+2.422*i
        g.box(x,.317,s*5.762,.099,.672,.091,bronze)
        if(r()<.512){
          const p=v(x,.03,s*6.142).applyMatrix4(g.frame)
          env.plants.push([p,v(0,0,s).transformDirection(g.frame),r.range(1.111,1.677),r()<.5?1:0])
        }
      }
    }
  })
  land.cladding(first,batch(e,g,'South platform'))
  car(ward,-45.766,z,.118,0,true)
}

export function street(ward,transfer=false){
  const {land,e,env,yaw,loc}=ward
  const z=transfer?0:-4.419,g=new Forge()
  if(transfer)car(ward,34.57,z,.118,0,false)
  else stop(ward,z)
  const begin=transfer?-17.257:-71.056,end=transfer?52.213:38.975
  const first=land.solids.length
  g.at(loc(0,0,z),[0,yaw,0],()=>{
    // The tram rail runs continuously from the platform into the rockfall.
    for(let s of sides){
      for(let i=begin;i<end-.12;i+=7.16){
        const l=min(end-i,7.16)
        const a=i+l*.5
        g.box(a,.061,s*.964,l-.017,.134,.114,wheel)
        g.box(a,.118,s*.964,l-.014,.039,.129,bronze)
        g.box(a,.009,s*.964,l-.017,.061,.312,iron)
        for(let j=0;j<6;j++){
          const x=i+.731+1.165*j
          if(x>end-.138)break
          g.box(x,.044,s*.951,.221,.087,.573,green)
          g.box(x,.077,s*1.123,.074,.084,.082,brass)
        }
      }
      if(transfer){
        for(let x of [begin+.177,end-.176]){
          g.beam([x,.046,s*.966],[x,.942,s*.966],.245,.321,rust)
          g.box(x,.884,s*.577,.534,.319,1.269,green)
          g.box(x,.887,s*.579,.567,.131,1.172,brass)
        }
      }else{
        g.beam([-79.75,-2.476,1.07*s],[-77.27,.08,.955*s],.127,.136,rust)
        g.beam([-77.27,.08,.955*s],[-74.29,.072,.955*s],.127,.136,rust)
      }
    }
    let prev=null
    let index=0
    const posts=transfer?[-16.21,1.46,17.45,30.71,45.147,51.113]:[-68.264,-54.531,-37.,-19.588,-7.366,14.85,34.536]
    for(let x of posts){
      const side=index<3?-1:index%2===1?-1:1
      const b=side*(index===0?1.776:2.593)
      const ht=index<1?6.374:7.346
      const y=ht-.124
      g.rod([x,.034,b],[x,ht+.724,b],.127,green,10,.086)
      g.rod([x,.027,b],[x,1.034,b],.266,iron,10,.195)
      for(let yy of [.277,1.024,y-1.374,y,y+.416]){
        g.rod([x,yy-.041,b],[x,yy+.036,b],yy>3?.152:.28,bronze,9)
      }
      g.rod([x,y,b],[x,y,-side*.684],.074,bronze,8)
      g.rod([x,y-1.346,b],[x,y,side*.33],.061,iron,6)
      const a=v(x,y-.148,0)
      if(prev){
        droop(g,prev,a,index===1?2.78:.681,.032)
        droop(g,prev.clone().add(v(0,.309,.414)),a.clone().add(v(0,.309,.414)),.529,.023,bronze)
        if(index===1){
          droop(g,prev,prev.clone().add(v(4.15,-3.21,1.04)),.91,.056,iron)
        }
      }
      g.rod([x,y-.226,0],[x,y+.123,0],.104,iron,7)
      const base=v(x,.03,b).applyMatrix4(g.frame)
      const top=v(x,y+.611,b).applyMatrix4(g.frame)
      land.addRail(base,top,.156)
      if(index!==0){
        g.rod([x,y-.289,-side*.49],[x,y+.044,-side*.49],.114,green,7)
        g.rod([x,y-.574,-side*.49],[x,y-.243,-side*.49],.25,goldTrace,7,.162)
        g.rod([x,y-.648,-side*.49],[x,y-.566,-side*.49],.257,iron,7)
        env.lamps.push({p:v(x,y-.841,-side*.49).applyMatrix4(g.frame),hot:true})
      }
      prev=a;index++
    }
  })
  land.cladding(first,batch(e,g,'Catenaries and lamps',2))
}
