// Constrain an internal ray against the same pair of truncated pyramids
// used for each cut crystal. The two tests on each azimuth share the
// horizontal dot product. The return normal is in lens coordinates.
flat in mat3 opticalFrame;
vec4 exitFace(vec3 p,vec3 ray,int sides){
    float stepAngle=6.283185307/float(sides);
    float inset=cos(.5*stepAngle);
    float rise=(.427-.018)/.844*inset;
    vec2 direction=vec2(cos(.5*stepAngle),sin(.5*stepAngle));
    float s=sin(stepAngle),c=cos(stepAngle);
    mat2 turn=mat2(c,s,-s,c);
    vec3 n=vec3(0.,ray.y>0.?1.:-1.,0.);
    float t=(.844-dot(p,n))/max(abs(ray.y),.0001);
    for(int i=0;i<8;i++){
      if(i>=sides)break;
      float r=.427*inset-dot(p.xz,direction);
      float along=dot(ray.xz,direction);
      for(int j=-1;j<=1;j+=2){
        float dy=rise*float(j);
        float facing=along+ray.y*dy;
        float k=r-p.y*dy;
        if(facing>.0001&&k<facing*t){
           t=max(.0001,k/facing);
           n=vec3(direction.x,dy,direction.y);
        }
      }
      direction=turn*direction;
    }
    return vec4(normalize(n),t);
}
vec3 lensLight(vec3 p,vec3 world,int sides){
    vec3 normal=normalize(cross(dFdx(p),dFdy(p)));
    vec3 view=normalize(transpose(opticalFrame)*(cameraPosition-world));
    if(dot(normal,view)<0.)normal=-normal;
    float glare=pow(1.-sat(dot(normal,view)),3.42);
    float eta=1.542;
    vec3 ray=refract(-view,normal,1./eta);
    vec3 mirror=opticalFrame*reflect(-view,normal);
    vec3 spark=skyLight(mirror,.547)*(.069+.826*glare);
    vec3 fire=vec3(1.,.474,.102);
    vec3 filterRay=vec3(1.);
    float strength=.471+.047*sin(uTime*1.536);
    for(int i=0;i<3;i++){
        vec4 hit=exitFace(p,ray,sides);
        vec3 face=hit.xyz;
        float t=hit.w;
        vec3 nearest=p+ray*clamp(-dot(ray,p),0.,t);
        float radius=length(nearest*vec3(1.,.491,1.));
        float caustic=1./(.036+radius*radius*53.);
        float edge=1.-sat(dot(ray,face));
        vec3 exitRay=refract(ray,-face,eta);
        float internal=step(dot(exitRay,exitRay),.001);
        float fresnel=mix(.093+.764*pow(edge,4.),1.,internal);
        float flecks=textureLod(uNoise,nearest.xy*1.243+nearest.z*.317+.004*uTime,1.).r;
        vec3 scintillation=mix(fire,vec3(1.16,1.491,1.213),.56*pow2(smoothstep(.516,.686,flecks)));
        spark+=filterRay*scintillation*(.147+t*.286+(.821+1.047*flecks)*caustic)*strength;
        spark+=filterRay*vec3(1.78,1.441,.646)*smoothstep(.69,.747,flecks);
        filterRay*=exp(-vec3(.384,1.371,3.816)*t);
        if(internal<.5){
           vec3 beam=opticalFrame*exitRay;
           vec3 back=skyLight(normalize(vec3(beam.x,abs(beam.y),beam.z)),1.73);
           vec3 ground=mix(vec3(.124,.247,.241),vec3(.782,.613,.337),flecks);
           spark+=filterRay*(1.-fresnel)*mix(ground,back,smoothstep(-.164,.151,beam.y));
        }
        filterRay*=fresnel;
        p+=ray*(t-.0001);
        ray=reflect(ray,face);
    }
    return spark+fire*filterRay*.386;
}
