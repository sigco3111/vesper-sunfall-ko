invariant gl_Position;
in vec3 aPaint;
#ifdef PRISM
flat out mat3 opticalFrame;
#endif
in vec4 aSurface;
#if defined(CRAG) && defined(USE_INSTANCING)
in vec4 aBed;
in vec3 aPlane;
#endif
#ifdef FLOCK
in vec3 aStroke;
#endif
#ifdef RIG
in float aJoint;
uniform highp sampler2D uJoints;
uniform float uPartBase;
flat out float previousPart;
#endif
#if defined(MOUNT) || defined(WARDEN)
out float wet;
flat out mat3 partFrame;
out vec3 partNormal;
#endif
#ifdef STREAM
uniform sampler2D uSlipMap;
uniform float uSlipActive;
uniform vec4 uFalls[8];
out float parcel;
#endif
uniform vec3 uPlayer;
uniform vec3 uSpeed;
uniform float uTime;
uniform vec4 uPulse;
uniform float uMeadowRadius;
uniform float uPasture;
uniform vec4 uTracks[8];
#ifdef WATER
uniform vec4 uFalls[8];
uniform vec4 uPaws[4];
// Height, x tilt, z tilt of a deep-water gravity wave.
vec3 swell(vec2 p,vec2 k,float a,float phase){
    float rad=dot(k,p)-sqrt(9.81*length(k))*uTime+phase;
    return vec3(sin(rad),-k*cos(rad))*a;
}
vec3 basin(vec2 p,float extent){
    float fade=1.-smoothstep(20.,43.,extent);
    float macro=1.-smoothstep(23.,67.,extent);
    if(macro<.001)return vec3(0.);
    vec3 h=(swell(p,vec2(.632,.449),.044,.41)+swell(p,vec2(-.284,1.373),.026,2.287))*macro;
    h+=swell(p,vec2(2.166,-1.391),.016,.4)*fade;
    for(int i=0;i<8;i++){
        vec4 f=uFalls[i];
        vec2 delta=p-f.xz;
        if(dot(delta,delta)<7.3*f.w*f.w){
            vec2 d=vec2(sign(delta.x)*max(0.,abs(delta.x)-.392*f.w),1.146*(delta.y-.883));
            float r=length(d)+.0001;
            vec2 dir=d/r;
            float pool=1.-smoothstep(f.w*.49,2.21*f.w,r);
            float boiling=1.-smoothstep(.3,7.761,r);
            float scatter=1.31*sin(.698*p.x+.36*p.y+1.18*uTime)+.705*cos(1.416*p.y-.853*p.x-1.894*uTime);
            float ring=3.715*r-5.819*uTime+.768*sin(p.x*2.168+uTime)+scatter;
            float crossing=2.281*length(d+vec2(.43*f.w,.717))-4.83*uTime+1.299*scatter;
            float wave=(.093*sin(ring)+.061*sin(crossing))*pool;
            float rd=r-3.24+scatter*.397;
            float breakwater=.324*exp(-.447*rd*rd);
            vec2 slope=dir*((.298*cos(ring)+.107*cos(crossing))*pool-.69*breakwater*rd);
            float whirl=.15*sin(3.274*p.x+1.811*uTime)*sin(p.y*2.417-uTime*5.);
            h+=vec3(wave+breakwater+boiling*(whirl-.116),-slope)*fade;
        }
        vec4 track=uTracks[i];
        vec2 dx=p-track.xz;
        if(track.w>.01&&track.y<1.12&&dot(dx,dx)<24.){
            float r=length(dx);
            float age=1.-track.w;
            float amp=track.w*exp(-abs(r-4.721*age)*1.517);
            float phase=r*8.716-age*45.61;
            h+=vec3(.176*sin(phase),-.468*dx*cos(phase)/max(.019,r))*amp*fade;
        }
    }
    if(length(p-uPlayer.xz)<6.27&&uPlayer.y<1.79){
      for(int i=0;i<4;i++){
        vec4 paw=uPaws[i];
        vec2 delta=p-paw.xz;
        float r=length(delta);
        float crest=exp(-2.184*r)*paw.w;
        h.x+=crest*(.137*sin(r*9.176-uTime*7.13+float(i)*1.394)-.123);
      }
    }
    return h;
}
#endif
out vec3 wPos;
out vec3 wNorm;
out vec3 color;
out vec4 props;
out vec2 tex;
out vec3 local;
#ifdef FOLIAGE
out float leafType;
uniform int uCanopyCount;
uniform vec3 uCanopyHit[6];
uniform vec3 uCanopyPush[6];
#endif
void main() {
    mat4 m=modelMatrix;
    #ifdef USE_INSTANCING
      m=m*instanceMatrix;
    #endif
    #ifdef RIG
      int id=int(aJoint+.5);
      previousPart=aJoint+uPartBase;
      m=mat4(texelFetch(uJoints,ivec2(0,id),0),texelFetch(uJoints,ivec2(1,id),0),
             texelFetch(uJoints,ivec2(2,id),0),texelFetch(uJoints,ivec2(3,id),0));
      #if defined(MOUNT) || defined(WARDEN)
      wet=m[0].w;
      m[0].w=0.;
      #endif
    #endif
    vec3 modelPosition=position,modelNormal=normal;
    #ifdef PRISM
      opticalFrame=mat3(m);
    #endif
    props=aSurface;
    #if defined(CRAG) && defined(USE_INSTANCING)
      float collapse=instanceMatrix[0].w;
      m[0]=modelMatrix*vec4(instanceMatrix[0].xyz,0.);
      modelPosition=mix(position,aBed.xyz,collapse);
      modelNormal=mix(normal,aPlane,collapse);
      props.w=mix(props.w,aBed.w,collapse);
    #endif
    vec3 p=(m*vec4(modelPosition,1.)).xyz;
    wNorm=normalize(mat3(m)*modelNormal);
    #ifdef USE_INSTANCING
      mat3 im=mat3(m);
      wNorm=normalize(im*(modelNormal/vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2]))));
    #endif
    #ifdef RIG
      wNorm*=sign(determinant(mat3(m)));
      #if defined(MOUNT) || defined(WARDEN)
        // Moving pistons, the rider's coat and the vanes can have a
        // non-uniform stretch. Transport normals by the reciprocal frame.
        mat3 b=mat3(m);
        vec3 scale=max(vec3(length(b[0]),length(b[1]),length(b[2])),vec3(.00001));
        partFrame=mat3(b[0]/scale.x,b[1]/scale.y,b[2]/scale.z);
        partNormal=normalize(modelNormal/scale);
        wNorm=partFrame*partNormal*sign(determinant(b));
      #endif
    #endif
    tex=uv; local=position;
    #ifdef RUIN
      if(uv.x>=64.99&&uv.x<=66.01&&aSurface.z>.46&&aSurface.z<.48){
        float l=uv.x-65.;
        float lift=cos(3.14159*(l-.5))*uv.y*uv.y;
        float phase=p.z*.636+p.x*.581-uTime*1.674;
        p.y+=lift*(.115*sin(phase)+.062*sin(phase*2.37+l*8.615));
      }
    #endif
    color=aPaint;
    #ifdef USE_INSTANCING_COLOR
      color*=instanceColor;
    #endif
    #if defined(USE_INSTANCING) && (defined(BARK) || (defined(FOLIAGE) && !defined(MEADOW)))
      // The trunk, branches and the base of each shoot share the same
      // slow bending field. Tips can respond separately to a passing wing.
      float stiffness=smoothstep(.36,9.,position.y);
      vec2 rooted=m[3].xz;
      float sway=sin(.126*rooted.x+.094*rooted.y-uTime*.812);
      sway+=.47*sin(.119*p.z+.32*p.x+.245*p.y-uTime*1.313);
      p.xz+=vec2(.083,.043)*sway*stiffness;
    #endif
    #ifdef FLOCK
      vec3 wing=position;
      float reach=abs(wing.x);
      if(reach>.097&&wing.z<.46){
        float a=aStroke.x;
        float b=a+aStroke.y;
        vec2 joint=vec2(cos(a),sin(a))*min(.37,reach-.092);
        vec2 tip=vec2(cos(b),sin(b))*max(.0,reach-.462);
        wing.x=sign(wing.x)*(.092+joint.x+tip.x);
        wing.y+=joint.y+tip.y;
        float angle=reach>.462?b:a;
        wNorm=normalize(mat3(m)*vec3(-sign(wing.x)*sin(angle),cos(angle),0.));
      }
      props.z+=aStroke.z*.236;
      p=(m*vec4(wing,1.)).xyz;
    #endif
    #ifdef FOLIAGE
      leafType=aSurface.z;
      props.z=0.;
      float strength=uv.y;
      float wind=sin(p.x*.59+p.z*.4-uTime*1.53)*.37+sin(p.z*.86-uTime*2.35)*.3+sin(p.x*.24+p.z*.13-uTime*.79)*.5;
      #ifdef MEADOW
        vec3 root=m[3].xyz;
        vec3 delta=root-uPlayer;
        float fade=smoothstep(uMeadowRadius*.672,uMeadowRadius,length(delta.xz));
        fade=max(fade,smoothstep(23.,47.,abs(delta.y)));
        if(aSurface.x>.91){
          props.x=0.;
          float away=smoothstep(uPasture*.684,uPasture,length(delta.xz));
          float high=smoothstep(73.,164.,abs(delta.y));
          float overlap=1.-smoothstep(.32,.88,fade);
          fade=max(max(away,high),overlap);
        }
        float push=0.,pressure=0.;
        vec2 bend=vec2(0.);
        if(dot(delta,delta)<19.){
          pressure=1.-smoothstep(.726,2.681,length(delta*vec3(1.,.618,1.)));
          bend=delta.xz*inversesqrt(.24+dot(delta.xz,delta.xz))*pressure;
        }
        if(dot(delta,delta)<481.){
          for(int i=0;i<8;i++){
            vec4 mark=uTracks[i];
            vec3 dif=root-mark.xyz;
            float f=clamp(1.-dot(dif,dif)*.635,0.,1.)*mark.w;
            bend+=dif.xz*f*.653;
            pressure=max(pressure,f);
          }
          push=(1.-smoothstep(0.,2.,abs(length(root-uPulse.xyz)-uPulse.w)))*step(.1,uPulse.w);
        }
        float h=max(0.,p.y-root.y);
        float tip=smoothstep(-.062,.735,h);
        vec2 tilt=vec2(.241,.118)*wind*(.439+.619*tip);
        tilt+=bend*(.764+.156*tip)+push*(root.xz-uPulse.xz)/max(1.,uPulse.w);
        float influence=min(1.,length(tilt));
        float theta=1.286*influence;
        vec2 angle=normalize(tilt+vec2(.0001))*sin(theta);
        p.xz+=angle*h;
        p.y-=h*min(.849,1.-cos(theta)+.204*pressure);
        wNorm=normalize(wNorm+vec3(angle.x,.13*pressure,angle.y)*.363);
        p=mix(p,root-vec3(0.,.061,0.),fade);
      #else
        float layer=floor(leafType*16.-.5);
          if(leafType<.02)strength=uv.x< -126.?0.:smoothstep(.0,2.,position.y);
        if(layer==2.)strength=1.-strength;
        float response=layer>6.5?.18:layer==2.?.611:.432;
        if(aSurface.x>.587&&aSurface.x<.671){
          // The trailing runner is pulled only below its anchorage.
          // All of the leaves on a length share its bending field.
          float sway=smoothstep(-.034,3.84,-local.y);
          wind=mix(wind,sin(p.x*.157+p.z*.217-uTime*1.38+p.y*.286),.837);
          response=.919;
          strength=.18*strength*step(.01,leafType)+sway;
          props.x=0.;
        }
        p.xz+=vec2(.143,.071)*wind*strength*response;
        p.y+=strength*response*(.041*sin(uTime*2.+p.z)+.017*sin(p.x*14.+p.y*5.+uTime*4.1));
        vec3 gust=p-uPlayer-vec3(0.,2.31,0.);
        float pressure=(1.-smoothstep(.862,4.633,length(gust)))*strength;
        p+=normalize(gust+vec3(.013,.21,.005))*(.254+.022*min(31.,length(uSpeed)))*pressure;
        for(int i=0;i<uCanopyCount;i++){
          vec3 pull=p-uCanopyHit[i];
          float weight=1.-smoothstep(.16,16.,dot(pull,pull));
          p+=uCanopyPush[i]*weight*strength;
        }
      #endif
    #endif
    #ifdef STREAM
       float fall=max(0.,uv.y);
       float rate=sqrt(4.905/uFalls[int(props.x*8.)].y);
       parcel=uv.y-uTime*rate;
       float a=parcel*20.31+local.x*.638;
       float churn=sin(a*1.34+local.x*1.13)+.47*sin(a*3.249+local.x*4.4);
       p.y+=(1.-smoothstep(.0,.081,fall))*(.042*sin(uv.y*73.-uTime*6.1+local.x*.867)+.019*churn);
       p.x+=fall*(churn*.139+.278*sin(parcel*43.41+local.x*.443)*fall);
       p.z+=fall*(.299*sin(a*1.612+local.x*.39)+.105*churn);
       if(uSlipActive>.5&&fall>.025){
         // Stored in the moving coordinates of the stream, so the opening
         // keeps moving after a wing has passed through it.
         vec2 at=vec2((floor(props.x*8.)+clamp(uv.x,.022,.978))*.125,parcel);
         vec2 side=vec2(.0025,0.);
         float flow=textureLod(uSlipMap,at,0.).r;
         float split=textureLod(uSlipMap,at-side,0.).r-textureLod(uSlipMap,at+side,0.).r;
         p.x+=split*.406;
         p.z+=flow*(.415+.274*churn);
       }
    #endif
    #ifdef WATER
        vec2 target=cameraPosition.xz-vec2(viewMatrix[0][2],viewMatrix[2][2])*10.;
        p.xz+=target;
        vec3 relief=basin(p.xz,max(abs(local.x),abs(local.z)));
        p.y=relief.x;
        wNorm=vec3(relief.y,1.,relief.z);
    #endif
    wPos=p;
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}
