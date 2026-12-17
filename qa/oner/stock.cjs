// Film-only look development. Work on the floating-point scene buffer before
// display encoding. Keep saturated reflections separated through the shoulder.
module.exports=function stock(intensity=1){
 const {e}=qa
 e.u.uStock={value:intensity}
 for(const mat of [e.portrait,e.finish]){
   mat.fragmentShader=mat.fragmentShader.replace('vec3 tonemap(vec3 v){',`
   uniform float uStock;
   vec3 daylightPrint(vec3 v,float d,vec3 ray){
     vec3 lum=vec3(.237,.687,.076);
     float day=1.-uNight;
     float beyond=smoothstep(16.,202.,d);
     float summit=smoothstep(.047,.43,ray.y);
     float sky=smoothstep(1022.,1660.,d);
     float polarize=day*sky*(1.-smoothstep(.86,.994,dot(ray,uSun)));
     v*=mix(vec3(1.),vec3(.552,.786,1.065),polarize*(.52+.48*summit));
     // Polarized air in the far valley, with the sun still warm.
     v*=mix(vec3(1.),vec3(.814,1.04,1.152),day*beyond*.74);
     v*=uExposure*mix(vec3(1.32,1.26,1.29),vec3(1.124,1.075,.978),day);
     float energy=dot(v,lum);
     vec3 diff=v-vec3(energy);
     vec3 ds=log2(max(vec3(.000015),v*.917+vec3(energy)*.083)/.182);
     vec3 c=1./(1.+exp(-ds*clamp(.815+ds*.031,.526,.967)));
     float y=dot(c,lum);
     vec3 delta=c-y;
     float chroma=max(max(c.r,c.g),c.b)-min(min(c.r,c.g),c.b);
     float mild=1.-smoothstep(.09,.647,chroma);
     float act=min(1.,day+.16);
     float moss=smoothstep(.004,.077,c.g-max(c.r,c.b));
     float teal=smoothstep(.017,.2,min(c.b,c.g)-c.r);
     float red=smoothstep(.039,.391,c.r-max(c.g,c.b));
     float warm=smoothstep(.012,.123,c.r-c.b);
     float mid=smoothstep(.01,.354,y)*(1.-smoothstep(.676,.991,y));
     float region=1.-smoothstep(.89,1.,y);
     float saturation=mix(1.086,1.29,day)+mild*.499*act+polarize*.36;
     c+=delta*(saturation-1.)*region;
     c+=mid*(moss*vec3(.041,.078,-.013)+teal*vec3(-.031,.064,.068));
     c+=mid*warm*vec3(.042,.017,-.021);
     c+=red*vec3(.062,.011,.022);
     // Split-tone shadows and a restrained amber rim. Protect bright metals.
     float low=(1.-smoothstep(.199,.607,y))*(.31+.69*smoothstep(.0,.103,y));
     c+=vec3(-.024,.021,.045)*low*mix(.56,1.,day);
     c+=vec3(.035,.006,-.022)*smoothstep(.5,.994,y)*(.8+.2*warm);
     c+=vec3(.011,.012,.019)*exp(-8.*y);
     vec3 positive=max(vec3(0.),c-.891);
     c=min(c,vec3(.891))+.109*(1.-exp(-positive*9.174));
     return clamp(c,0.,1.);
   }
   vec3 tonemap(vec3 v){`)
   .replace('source=source*(1.-cover*volume.z)+cover*light;',`
     float clarity=clamp(uStock,0.,1.);
     float veil=1.-.27*clarity*(1.-uNight);
     source=source*(1.-cover*veil*volume.z)+veil*cover*light;
   `)
   .replace('vec3 hdr=tonemap(max(vec3(0.),source));',`
     vec3 hdr=tonemap(max(vec3(0.),source));
     hdr=mix(hdr,daylightPrint(max(vec3(0.),source),d,ray),uStock*mix(.869,.97,uNight));
   `)
   mat.needsUpdate=true
 }
}
