// Unfiltered depth in metres can be compared to nearby light-space depths
// for a physical penumbra or for tests inside the volume. Hardware-filtered
// depth remains available separately for the final visibility samples.
uniform sampler2D uCaster0;
uniform sampler2D uCaster1;
uniform sampler2D uCaster2;
float rayDepth(sampler2D map,vec2 at){
  vec3 z=textureLod(map,at,0.).rgb;
  return dot(z,vec3(1.,1./255.,1./65025.));
}
