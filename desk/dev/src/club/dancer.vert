uniform highp sampler2D poses;
attribute vec4 skinIndex,skinWeight;
varying vec3 world, face, paint;
varying float energy;
mat3x4 joint(int i,int actor) {
    return mat3x4(texelFetch(poses,ivec2(i*3,actor),0),
                  texelFetch(poses,ivec2(i*3+1,actor),0),
                  texelFetch(poses,ivec2(i*3+2,actor),0));
}
void main() {
    int actor=int(instanceColor.r);
    mat3x4 pose=joint(int(skinIndex.x),actor);
    if(skinWeight.y>.001) pose=pose*skinWeight.x+joint(int(skinIndex.y),actor)*skinWeight.y;
    vec3 local=vec4(position,1.)*pose;
    world=(instanceMatrix*vec4(local,1.)).xyz;
    face=mat3(instanceMatrix)*(vec4(normal,0.)*pose);
    float tone=instanceColor.g;
    paint=color.rgb*mix(vec3(.57,.63,.94),vec3(1.13,.91,.68),tone);
    energy=instanceColor.b;
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}
