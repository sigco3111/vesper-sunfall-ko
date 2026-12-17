in vec4 source;
in vec4 seed;
uniform vec4 uFalls[8];
uniform float uQuality;
uniform mat4 uSun1;
uniform mat4 uSun2;
uniform float uTime;
uniform vec3 uSun;
uniform sampler2D uSlipMap;
uniform float uSlipActive;
uniform vec2 uPixel;
out vec4 info;
out vec4 impact;
out vec4 water;

float sunlight(vec3 pos){
  vec3 q=(uSun1*vec4(pos,1.)).xyz;
  float sun=1.;
  if(max(abs(q.x-.5),abs(q.y-.5))<.494)sun=step(q.z,rayDepth(uCaster1,q.xy));
  else{
    q=(uSun2*vec4(pos,1.)).xyz;
    sun=max(step(q.z,rayDepth(uCaster2,q.xy)),smoothstep(.435,.504,max(abs(q.x-.5),abs(q.y-.5))));
  }
  return sun;
}
void main(){
  int idx=int(source.x);
  float type=source.y;
  vec4 base=uFalls[idx];
  float top=base.y;
  float span=(base.w-1.69)/.729;
  float rate=sqrt(4.905/top);
  float u=source.z,warp=source.w;
  float side=u-.5;
  vec3 p=vec3(base.x+side*span,0.,base.z);
  float flow=fract(seed.x+uTime*rate);
  float t=flow;
  float phase=seed.y*6.283185;
  vec2 radial=vec2(sin(phase),cos(phase));
  float size=.1;
  float alpha=0.;
  vec3 vel=vec3(0.);
  float roll=0.;
  float stretch=1.;
  if(type<.5){
    // Air carried under the falling water rises in rolling billows.
    t=fract(seed.x+uTime*(.083+seed.z*.169));
    p.x+=side*span*.32+t*radial.x*(4.33+seed.z*6.2);
    p.z+=1.19+2.04*seed.z+t*(4.22+5.32*radial.y);
    p.y+=.3+(5.+14.1*seed.w)*t*(1.86-1.22*t);
    size=(1.24+2.4*seed.z)*(1.+1.11*t);
    roll=phase+t*(1.1-2.2*seed.z);
    alpha=.128*(.36+.64*seed.z)*sin(t*3.141593);
  }else if(type<1.5){
    // The edges fray in gusts and smaller banks separate from the column.
    float f=flow;
    float c=1.-min(1.,f/.29);
    p.x+=side*span*f*(.214+.39*seed.z)+f*(warp*.559+radial.x*(.164+seed.w*1.421));
    p.z+=-10.55+5.818*(1.-c*c)+4.73*f+warp*(.521+f*1.351)+f*(.801+seed.z*1.848);
    p.y=top-2.759-top*f*f+seed.w*.216;
    vel=vec3(radial.x,-2.*top*f*rate,rate*(4.73+40.124*c));
    size=(.047+seed.z*seed.z*.324)*(.487+1.016*f);
    stretch=1.4+3.73*seed.y;
    alpha=smoothstep(.0,.136,f)*(1.-smoothstep(.927,1.,f))*(.161+.246*seed.z);
    if(uSlipActive>.5){
      vec2 at=vec2((source.x+u)*.125,seed.x);
      alpha*=1.-.976*textureLod(uSlipMap,at,0.).r;
    }
  }else{
    // Fine droplets and larger groups leave the pool on different
    // ballistic arcs. The smaller droplets are optically stretched along
    // projected velocity, even when viewed from directly overhead.
    float high=seed.w*seed.w;
    float launch=type>2.5?3.21+7.51*high:2.77+5.131*high;
    float cycle=2.*launch/9.81;
    t=fract(seed.x+uTime/cycle);
    vec2 horizontal=radial*(1.14+seed.z*5.271);
    p.x+=side*span*.251+horizontal.x*(.17+cycle*t);
    p.z+=1.03+seed.z*3.17+horizontal.y*cycle*t;
    p.y=.128+launch*cycle*t*(1.-t);
    vel=vec3(horizontal.x,launch*(1.-2.*t),horizontal.y);
    if(type>2.5){
      size=.0037+.014*seed.z*seed.z;
      stretch=1.+.96*length(vel)*.228;
      alpha=.741*(1.-t*t);
    }else{
      size=(.074+.49*seed.z*seed.z)*(.45+t*1.23);
      alpha=.413*(1.-t*t);
      stretch=1.522;
    }
  }
  vec3 v=(viewMatrix*vec4(p,1.)).xyz;
  float z=-v.z;
  float dist=length(v);
  float range=type>2.5?67.:type>1.5?175.:type>.5?267.:496.;
  range*=min(1.,uQuality+.133);
  alpha*=1.-smoothstep(.63*range,range,dist);
  alpha*=smoothstep(size*.486,size*1.62+.52,dist);
  if(alpha<.002||z<.017||seed.y>min(1.,uQuality+.139)){
    gl_Position=vec4(2.,2.,2.,1.);
    return;
  }
  vec3 speed=mat3(viewMatrix)*vel;
  vec2 along=type<.5?vec2(sin(roll),cos(roll)):normalize(speed.xy+speed.z*v.xy/z+vec2(0.,.002));
  vec2 across=vec2(along.y,-along.x);
  float footprint=uPixel.y*z/projectionMatrix[1][1];
  float width=max(size,footprint*.856);
  alpha*=min(1.,size/width);
  v.xy+=across*position.x*width+along*position.y*stretch*width;
  gl_Position=projectionMatrix*vec4(v,1.);
  info=vec4(position.xy,alpha,type);
  impact=vec4(p,size);
  water=vec4(sunlight(p),seed.x+seed.w,phase*.159154943,t);
}
