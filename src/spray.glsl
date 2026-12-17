in vec4 info;
in vec4 impact;
in vec4 water;
uniform sampler2D uSceneDepth;
uniform mat4 uInvProj;
uniform vec2 uPixel;
out vec4 frag;
void main(){
    vec2 st=info.xy;
    float radius=dot(st,st);
    if(radius>=1.)discard;
    float type=info.w;
    vec3 p=impact.xyz;
    float direct=water.x;
    float a=info.z;
    float s=1.-radius;
    float grain=1.;
    if(type<2.5){
      vec2 q=st*vec2(.221,.253)+water.yz;
      vec2 speed=vec2(.043,.117)*water.w;
      vec3 cloud=texture(uNoise,q+speed).rgb;
      vec3 beads=texture(uNoise,2.331*q-speed+.032*cloud.xz).rgb;
      float grainA=cloud.r*.68+cloud.z*.32;
      float grainB=beads.r*.71+beads.z*.29;
      grain=.647*grainA+.353*grainB;
      if(type<.5){
        a*=s*smoothstep(.388,.791,grain);
      }else{
        a*=s*smoothstep(.391,.727,grain+.14*(grainB-.5));
        a*=smoothstep(.0,.331,1.-abs(st.x));
      }
      // Fade the cloud against solid objects along the viewing ray.
      float d=textureLod(uSceneDepth,gl_FragCoord.xy*uPixel,0.).x;
      float distance=1./max(.0002,uInvProj[2].w*(2.*d-1.)+uInvProj[3].w);
      a*=smoothstep(0.,.064+.86*impact.w,distance-1./gl_FragCoord.w);
    }else a*=s;
    if(a<.002)discard;
    float back=pow(sat(dot(normalize(p-cameraPosition),uSun)),6.);
    vec3 c=mix(vec3(.298,.483,.53),vec3(1.34,1.454,1.488),.62*direct+.31*grain);
    c+=vec3(.814,.523,.28)*back*(.214+.93*direct);
    if(type>2.5)c*=1.692;
    if(type<.5)c*=.697+.319*grain;
    c*=mix(vec3(1.),vec3(.044,.139,.294),uNight);
    frag=vec4(fogged(c,p),a);
}
