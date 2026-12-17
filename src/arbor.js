import {v,TAU,sin,cos,abs,max,min} from './math.js'
import {shade,paint} from './forge.js'

// Red stores pigment. Green and blue hold tangent orientation. All three
// are coverage weighted so a distant leaf remains bright in coarse mips.
export function leafPaint(hex,type=0,ao=1){
  return paint(hex,0,.798,type+1,ao)
}
export function card(g,a,b,width,normal,p,ao=.648){
  const i=g.vertex(a.clone().sub(width),normal,shade(p,ao),0,0)
  g.vertex(a.clone().add(width),normal,shade(p,ao),1,0)
  g.vertex(b.clone().add(width),normal,p,1,1)
  g.vertex(b.clone().sub(width),normal,p,0,1)
  g.index.push(i,i+1,i+2,i,i+2,i+3)
}

// Parallel-transport the surface frame along a growth line. Ridges wrap
// around the whole branch without resetting at the next bend. UVs measure
// turns and metres, so the grain runs along roots and forks as well.
export function grow(g,nodes,paint,segments,phase){
  if(segments>7||nodes.length===5){
    // Corner cutting at the forks keeps the centre line continuous without
    // ringing on the short sections where the branch changes direction.
    const line=[nodes[0]]
    for(let i=1;i<nodes.length;i++){
      const [p,r]=nodes[i-1],[q,t]=nodes[i]
      for(const s of [.238,.762])line.push([p.clone().lerp(q,s),r+(t-r)*s])
    }
    line.push(nodes[nodes.length-1])
    nodes=line
  }
  let u,dist=0
  const stride=segments+1
  const depth=segments>12?.106:segments>6?.058:.033
  for(let i=0;i<nodes.length;i++){
    const [p,rad]=nodes[i]
    const [a,r0]=nodes[max(0,i-1)]
    const [b,r1]=nodes[min(nodes.length-1,i+1)]
    const tangent=b.clone().sub(a)
    const slope=(r0-r1)/max(.001,tangent.length())
    tangent.normalize()
    if(!u)u=abs(tangent.x)<.8?v(1,0,0):v(0,0,1)
    u.addScaledVector(tangent,-u.dot(tangent)).normalize()
    const w=v().crossVectors(tangent,u)
    dist+=a.distanceTo(p)
    const offset=phase+dist*.51
    const start=g.count
    for(let j=0;j<=segments;j++){
      const f=j/segments,angle=f*TAU,c=cos(angle),s=sin(angle)
      const lobe=angle*5+offset,notch=angle*8-offset*.42
      const h=1.+depth*(sin(lobe)+.581*sin(notch)+.432*cos(angle*2+phase))
      const steep=depth*(3.21*cos(lobe)+2.712*cos(notch)-.74*sin(angle*2+phase))
      const q=p.clone().addScaledVector(u,c*rad*h).addScaledVector(w,s*rad*h)
      const normal=u.clone().multiplyScalar(c+s*steep).addScaledVector(w,s-c*steep).addScaledVector(tangent,slope)
      const colour=shade(paint,.937+(h-1.)*.893+.054*sin(phase*4.3+dist*2.2))
      g.vertex(q,normal,colour,f+phase,.3*phase+dist)
      if(i&&j){
        const left=start+j-1,prev=left-stride
        g.index.push(prev,prev+1,left+1,prev,left+1,left)
      }
    }
  }
  // Close the end under the next fork or whorl of leaves.
  const start=g.count-stride
  for(let j=1;j<segments-1;j++)g.index.push(start,start+j,start+j+1)
}

export function broadleaf(g,crook,height,colour,simple,seed){
  const centre=t=>v(sin(3*t)*.39+crook*3*t+.126*sin(10*t+seed)*t,height*t,cos(3.2*t)*.44+.152*sin(7.3*t+seed*2)*t)
  const points=[[v(0,-1.46,0),.59]]
  const slices=simple?5:16
  for(let i=0;i<=slices;i++){
    const t=i/slices
    // The flared buttress narrows into the trunk by the first fork.
    points.push([centre(t),.427-.216*t+.238*Math.exp(-11*t)+.023*sin(13*t)])
  }
  const top=centre(1.)
  points.push([top.clone().add(v(-.16,.73,-.044)),.157],[top.clone().add(v(-.37,1.98,.22)),.025])
  grow(g,points,colour,simple?7:32,seed)
  if(!simple)for(let i=0;i<7;i++){
    const a=TAU*i/7+seed*.384
    const length=1.497+.642*sin(i*2.93+seed)
    const at=(r,h,b)=>centre(h/height).add(v(r*cos(a+b),0,r*sin(a+b)))
    grow(g,[[at(.105,1.117,0),.191],[at(.357,.621,.122),.239],
            [at(.689,.229,.07),.271],[at(1.021,.084,-.062),.142],
            [at(1.358,-.035,-.163),.073],[at(length+.79,-.322,.11),.019]],colour,10,a)
  }
  return centre
}

// Bent foliage sprays are lit with a volume normal. In particular, avoid
// a flat, dark underside when looking straight up into a backlit crown.
export function spray(g,start,end,width,axis,paint,phase,rows=2){
  const i=g.count
  const cols=2
  const reach=width.length()
  const spoke=width.clone().normalize()
  const radial=end.clone().sub(start).normalize()
  const down=v().crossVectors(spoke,radial).normalize()
  if(down.y>0)down.negate()
  const twirl=.436*sin(phase+start.x*3.14)
  for(let row=0;row<=rows;row++){
    const t=row/rows
    const middle=start.clone().lerp(end,t)
    middle.y+=reach*sin(t*3.14159)*(.32+.197*sin(phase))
    const along=axis.clone()
    along.y+=(t-.5)*.68
    for(let j=0;j<=cols;j++){
      const u=j/cols,x=2*u-1
      const p=middle.clone().addScaledVector(width,x*(.742+.286*sin(t*2.234)))
      const angle=x*x*(.241+.169*sin(phase))+x*twirl*(2*t-1.)
      p.addScaledVector(down,reach*angle).addScaledVector(radial,-reach*x*x*.111)
      const normal=along.clone().addScaledVector(spoke,x*.628)
      g.vertex(p,normal,shade(paint,.718+t*.384),u,t)
      if(row&&j){
        const k=i+row*(cols+1)+j
        g.index.push(k-4,k-3,k,k-4,k,k-1)
      }
    }
  }
}
