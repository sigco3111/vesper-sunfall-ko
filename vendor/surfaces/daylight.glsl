// Diffuse irradiance over pi, three bands of spherical harmonics. Ground bounce
// is separate from the disk, which is handled by the cascaded shadow light.
vec3 skyIrradiance(vec3 n){
    return max(vec3(.043),
      vec3(0.315315,0.348308,0.410095)
      +vec3(-0.110247,-0.098405,-0.059270)*n.x
      +vec3(0.139582,0.173656,0.262846)*n.y
      +vec3(-0.127341,-0.134121,-0.134769)*n.z
      +vec3(-0.074468,-0.068384,-0.046035)*n.x*n.y
      +vec3(-0.072497,-0.077856,-0.085824)*n.y*n.z
      +vec3(0.101881,0.098313,0.078302)*n.z*n.x
      +vec3(-0.031635,-0.037137,-0.039382)*(3.*n.y*n.y-1.)
      +vec3(-0.030482,-0.030159,-0.024587)*(n.x*n.x-n.z*n.z));
}
