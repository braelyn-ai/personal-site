uniform highp sampler2D poses;
attribute vec4 skinIndex,skinWeight;
varying vec3 world, face, paint;
varying float energy;
#ifdef VISITOR
varying vec3 rest;
attribute float _shade;
varying float contact;
uniform float beat,dance;
#endif
mat3x4 joint(int i,int actor) {
    return mat3x4(texelFetch(poses,ivec2(i*3,actor),0),
                  texelFetch(poses,ivec2(i*3+1,actor),0),
                  texelFetch(poses,ivec2(i*3+2,actor),0));
}
void main() {
    int actor=int(instanceColor.r);
    mat3x4 pose=joint(int(skinIndex.x),actor);
    if(skinWeight.y>.001) pose=pose*skinWeight.x+joint(int(skinIndex.y),actor)*skinWeight.y;
    vec3 vertex=position, direction=normal;
#ifdef VISITOR
    rest=position;
    contact=_shade;
    // The scan and the lofted forearm share one smooth cuff normal.
    if (color.r>.51 && color.r-color.b>.15 && abs(position.x)>1.5 && position.y>6.51 && position.y<6.96) {
        vec2 r=vec2(abs(position.x),position.z)-vec2(2.,.38)+vec2(.057,.124)*(position.y-6.52);
        vec3 cuff=normalize(vec3(sign(position.x)*r.x,dot(vec2(.057,.124),r),r.y*.72));
        float w=smoothstep(6.51,6.69,position.y)*(1.-smoothstep(6.8,6.96,position.y));
        direction=normalize(mix(direction,cuff,w));
    }
    // Let the fingertips close on the off-beat. The base of each finger,
    // the thumb and the rings stay on the unmodified hand.
    float reach=5.56-position.y;
    if(reach>0. && (skinIndex.x==8.||skinIndex.x==14.)){
        float side=sign(position.x);
        float bend=.34+dance*(.29*sin(beat*1.5708+side*2.+position.z*3.)+.19*sin(beat*3.1416-side));
        float a=-side*bend*reach*1.48;
        mat2 fold=mat2(cos(a),sin(a),-sin(a),cos(a));
        vec2 knuckle=vec2(1.91*side,5.56);
        vertex.xy=knuckle+fold*(position.xy-knuckle);
        direction.xy=fold*fold*direction.xy;
    }
#endif
    vec3 local=vec4(vertex,1.)*pose;
    world=(instanceMatrix*vec4(local,1.)).xyz;
    face=mat3(instanceMatrix)*(vec4(direction,0.)*pose);
    float tone=instanceColor.g;
#ifdef VISITOR
    paint=color.rgb;
#else
    paint=color.rgb*mix(vec3(.57,.63,.94),vec3(1.13,.91,.68),tone);
#endif
    energy=instanceColor.b;
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}
