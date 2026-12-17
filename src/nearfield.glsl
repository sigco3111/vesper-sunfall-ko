// Integrate a projected hemisphere on both sides of a view-aligned slice.
// The horizon bounds the directly visible sector. Keep the contribution
// of the nearby material that obstructed the rest of the sector.
float projectedArea(vec2 n,float horizon) {
    float sine=sqrt(max(0.,1.-horizon*horizon));
    return .5*(n.x*sine*sine+n.y*(acos(horizon)-sine*horizon));
}

float viewZ(vec2 st){
    float depth=textureLod(uDepth,st,0.).x;
    return -1./max(.000276,uInvProj[2].w*(2.*depth-1.)+uInvProj[3].w);
}

// Fill the gap left by the slope bias on sub-texel objects such as
// shutters, claws, grass tips and cylinder sleeves. Limit travel to a
// few centimetres around the rider, and never shade an existing umbra.
float sunContact(vec3 p,vec3 normal,vec2 uv,float noise){
    vec3 L=uSun*mat3(uWorld);
    float cosine=dot(normal,L);
    if(cosine<.083||p.z< -49.)return 0.;
    vec3 world=mat3(uWorld)*p+uWorld[3].xyz;
    vec3 light=(uSun0*vec4(world+.0067*mat3(uWorld)*normal,1.)).xyz;
    if(max(abs(light.x-.5),abs(light.y-.5))>.49)return 0.;
    if(rayDepth(uCaster0,light.xy)+.000007<light.z)return 0.;
    float unit=-2.*p.z*uInvProj[1][1]*uPixel.y;
    float stride=clamp(.149*-p.z,.052,.387);
    vec3 end=p+L*stride;
    vec2 xy=(end.xy/end.z-p.xy/p.z)*(-.5/vec2(uInvProj[0][0],uInvProj[1][1]));
    float len=length(xy/uPixel);
    if(len<2.)return 0.;
    float block=0.;
    float t0=1.013/len;
    float slope=abs(normal.z);
    float bias=unit*(.329+.23/max(slope,.175));
    float depth=2.62*unit+.031*stride;
    for(int i=0;i<9;i++){
      float r=(float(i)+noise)/9.;
      float t=mix(t0,1.,r*(.314+.686*r));
      vec2 coord=uv+xy*t;
      if(max(abs(coord.x-.5),abs(coord.y-.5))>=.499)break;
      float expected=p.z*end.z/mix(end.z,p.z,t);
      float dz=viewZ(coord)-expected;
      float hit=smoothstep(bias,1.327*bias,dz)*(1.-smoothstep(depth,depth*2.64,dz));
      block=max(block,hit*(1.-t*t));
    }
    return block*smoothstep(.082,.37,cosine)*(1.-smoothstep(17.,49.,-p.z));
}

float nearField(float spin,out vec4 light){
    vec2 uv=(floor(coord/uPixel)+.5)*uPixel;
    vec3 p=eye(uv);
    vec2 ox=vec2(uPixel.x,0.);
    vec2 oy=vec2(0.,uPixel.y);
    vec3 ax=eye(uv+ox)-p,ay=eye(uv+oy)-p;
    vec3 bx=p-eye(uv-ox),by=p-eye(uv-oy);
    vec3 n=cross(abs(ax.z)<abs(bx.z)?ax:bx,abs(ay.z)<abs(by.z)?ay:by);
    light=vec4(0.);
    if(dot(n,n)<1e-21)return 1.;
    n=normalize(n);
    vec3 V=normalize(-p);
    float nv=max(.001,dot(n,V));
    int slices=uQuality>1.042?3:2;
    int taps=uQuality>1.042?6:5;
    float stepAngle=3.14159265/float(slices);
    vec2 scale=-.5/(p.z*vec2(uInvProj[0][0],uInvProj[1][1]));
    float radius=clamp(-p.z*.181,.291,5.416);
    vec3 bounce=vec3(0.);
    float lost=0.;
    float jitter=fract(spin*3.137+mathNoise(gl_FragCoord.yx));
    for(int i=0;i<slices;i++){
      float angle=(float(i)+spin)*stepAngle;
      vec2 dir=vec2(cos(angle),sin(angle));
      vec3 plane=normalize(cross(V,vec3(dir,0.)));
      vec3 axis=cross(plane,V);
      float nt=dot(n,axis);
      float span=length(vec2(nv,nt));
      for(int j=-1;j<=1;j+=2){
        float signX=float(j);
        vec2 projection=vec2(nv,nt*signX);
        float base=-projection.y/span;
        float horizon=base;
        vec3 reflection=vec3(0.);
        float seen=.00001;
        for(int k=0;k<taps;k++){
          float r=(float(k)+jitter)/float(taps);
          float extent=radius*(.017+r*(.097+.886*r));
          vec2 at=uv+dir*signX*scale*extent;
          if(max(abs(at.x-.5),abs(at.y-.5))>.499)break;
          vec2 key=(floor(at/uPixel)+.5)*uPixel;
          vec3 v=eye(key)-p;
          float d2=dot(v,v);
          if(d2<.0000001||d2>radius*radius)continue;
          float inv=inversesqrt(d2);
          float cosine=dot(v,V)*inv;
          float cap=cosine-.023-.009*inv*min(.411,-.04*p.z);
          float near=1.-smoothstep(.072,1.,d2/(radius*radius));
          cap=mix(base,cap,near);
          if(cap<=horizon)continue;
          float rise=cap-horizon;
          horizon=cap;
          float facing=max(0.,dot(n,v)*inv);
          float area=rise*(.347+.653*facing);
          vec3 sampleColor=textureLod(uFrame,key,0.).rgb;
          reflection+=min(vec3(2.413),sampleColor)*area;
          seen+=area;
        }
        jitter=fract(jitter+.381966);
        float area=max(.0,projectedArea(projection,base)-projectedArea(projection,horizon));
        lost+=area;
        bounce+=area*reflection/seen;
      }
    }
    float average=1./float(slices);
    light=vec4(min(vec3(1.),bounce*average),sunContact(p,n,uv,jitter));
    return max(.116,1.-lost*average);
}
