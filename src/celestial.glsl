// Stereographic coordinates avoid a discontinuity in the stars at the zenith.
// Keep a star's total energy nearly constant when viewed on a small screen.
vec3 stars(vec2 p,float layer){
    vec3 seed=fract(vec3(floor(p).xyx)*vec3(.1031,.1030,.0973));
    seed+=dot(seed,seed.yxz+33.33);
    vec3 h=fract((seed.xxy+seed.yzz)*seed.zyx);
    vec2 offset=fract(p)-.114-.772*h.xy;
    float size=.014+.017*pow(h.z,11.);
    float f=max(.00001,length(fwidth(p))*.319);
    float diam=size*size+f*f;
    float star=exp(-dot(offset,offset)/diam)*(size*size)/diam;
    float shimmer=.917+.083*sin(h.y*72.+uTime*(.7+2.*h.x));
    vec3 tone=mix(vec3(1.,.637,.389),vec3(.567,.848,1.),h.x);
    return tone*shimmer*star*pow(h.z,9.)*layer;
}
// The moon has a spherical terminator. Use a warped relief map for the maria
// and a few discrete impact basins, all fixed in lunar coordinates.
vec3 moon(vec3 ray){
    vec3 x=normalize(cross(uSun,vec3(0.,1.,0.)));
    vec3 y=cross(x,uSun);
    vec2 uv=vec2(dot(ray,x),dot(ray,y))/.068;
    float r2=dot(uv,uv);
    float outside=smoothstep(.958,1.038,r2);
    if(r2>1.05||dot(ray,uSun)<0.)return vec3(0.);
    vec3 normal=vec3(uv,sqrt(max(0.,1.-r2)));
    vec2 p=uv*.159+normal.z*vec2(.087,.024);
    vec4 mare=textureLod(uNoise,p+.312,1.);
    vec4 basins=textureLod(uRock,p*1.527,1.);
    vec4 detail=textureLod(uNoise,p*4.63,1.);
    float relief=(mare.r-.491)+.551*(basins.b-.541)+.481*(detail.r-.5);
    float mask=smoothstep(-.183,.11,relief);
    float light=smoothstep(-.012,.31,dot(normal,normalize(vec3(-.82,.36,.493)))+.236*relief);
    float facet=mix(.417,.851,mask)*(.90+.208*detail.x+.914*relief);
    float impact=1.-smoothstep(.004,.022,abs(length(uv-vec2(-.31,-.422))-.122));
    facet+=.106*impact;
    vec3 c=vec3(1.716,2.123,2.484)*light*facet+vec3(.017,.031,.083);
    return (1.-outside)*(c-vec3(.046,.084,.157)*(1.-light));
}
// Drifting curtains seen lengthwise. Each strand follows a slightly different
// arc of the ionized veil. The shorter green emissions end below the violet.
vec3 veil(vec3 dir){
    vec2 around=normalize(dir.xz+vec2(.0001));
    float phi=atan(around.x,-around.y);
    float h=asin(clamp(dir.y,0.,1.));
    float t=uTime*.063;
    vec3 c=vec3(0.);
    for(int i=0;i<3;i++){
        float k=float(i);
        float a=phi+.053*sin(phi*3.+t)+.055*k+t*(.031+.006*k);
        float rise=.325+.128*sin(2.*a+.476*t)+.079*sin(5.*a+.74*t+.24*k);
        float wave=.039*sin(9.*a-t-.71*k)+.018*sin(16.*a+2.*t+.16*k);
        vec2 arc=vec2(cos(a),sin(a));
        float shape=textureLod(uNoise,arc*.365+vec2(k*.143,t*.037),1.).r;
        float above=h-rise-wave-.047*k-.089*(shape-.49);
        vec2 sv=arc*(1.+.013*above)+vec2(t*.037,.36*k);
        vec3 warp=textureLod(uNoise,sv*1.128,1.).rgb;
        vec3 ion=textureLod(uNoise,sv*6.71+.099*t,1.2).rgb;
        float rays=.39+1.41*pow(ion.x,1.431)+.479*warp.z;
        float fold=smoothstep(.26,.643,shape+.092*(warp.x-.48));
        float intensity=exp(-max(0.,above)*6.46)*smoothstep(-.077,.024,above)*(.427+.383*warp.x);
        float base=exp(-abs(above)*41.)*.26;
        vec3 shade=mix(vec3(.023,.461,.336),vec3(.203,.094,.431),smoothstep(.013,.283,above+.052*k));
        c+=shade*(intensity+base)*rays*fold*(.718-.186*k);
    }
    return c*(1.-smoothstep(.837,1.45,h));
}
vec3 nightDetail(vec3 ray){
    vec2 pos=ray.xz/(max(ray.y,0.)+1.);
    float clouds=textureLod(uCloud,pos*.5+.5+vec2(uTime*.00018,0.)*ray.y,.789).a;
    float clear=smoothstep(.032,.143,ray.y)*(1.-.75*clouds);
    vec3 field=stars(pos*57.76,6.81)+stars(pos*116.96,3.316);
    float d=length(ray-uSun);
    float occult=smoothstep(.068,.072,d);
    vec3 curtain=veil(ray);
    return clear*(field+curtain)*occult+moon(ray)*(1.-.178*clouds);
}
