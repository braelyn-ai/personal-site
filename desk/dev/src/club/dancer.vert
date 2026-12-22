uniform highp sampler2D poses;
attribute vec4 skinIndex,skinWeight;
varying vec3 world, face, paint;
varying float energy;
#ifdef MONITORS
attribute float _socket;
varying vec3 rest;
#endif
#ifdef VISITOR
varying vec3 rest;
attribute float _shade;
varying float contact,arm;
uniform float beat,dance,driving;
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
    // Both arms share the body's skin colour. Select by joint so ink
    // can wrap round the shoulder without bleeding onto the torso.
    vec2 upper=step(vec2(6.),skinIndex.xy)-step(vec2(9.),skinIndex.xy)+step(vec2(12.),skinIndex.xy);
    arm=dot(upper,skinWeight.xy);
    contact=_shade;
    // Let the fingertips close on the off-beat. The base of each finger,
    // the thumb and the rings stay on the unmodified hand.
    float reach=5.56-position.y;
    if(reach>0. && (skinIndex.x==8.||skinIndex.x==14.)){
        float side=sign(position.x);
        float bend=.34+dance*(.29*sin(beat*1.5708+side*2.+position.z*3.)+.19*sin(beat*3.1416-side));
        if(driving>.5) {
            // Different grip radii at each finger, from pinkie to index.
            vec4 curl=side>0. ? vec4(1.5381,1.8002,1.6293,1.1398) : vec4(1.538,1.222,1.013,.929);
            vec3 t=clamp((position.zzz-vec3(.076,.306,.62))/vec3(.23,.314,.284),0.,1.);
            bend=curl.x+dot(curl.yzw-curl.xyz,t);
        }
        float a=-side*bend*reach*1.48;
        mat2 fold=mat2(cos(a),sin(a),-sin(a),cos(a));
        vec2 knuckle=vec2(1.91*side,5.56);
        vertex.xy=knuckle+fold*(position.xy-knuckle);
        direction.xy=fold*fold*direction.xy;
    }
#endif
    vec3 local=vec4(vertex,1.)*pose;
#ifdef MONITORS
    // The DJ moves in place. The far end of the coiled lead and plug
    // remain in booth space while the head and shoulders move above it.
    rest=position;
    local=mix(local,position,_socket);
#endif
    world=(instanceMatrix*vec4(local,1.)).xyz;
    face=mat3(instanceMatrix)*(vec4(direction,0.)*pose);
#ifdef MONITORS
    face=mix(face,mat3(instanceMatrix)*direction,_socket);
#endif
    float tone=instanceColor.g;
#ifdef VISITOR
    paint=color.rgb;
#else
    paint=color.rgb*mix(vec3(.57,.63,.94),vec3(1.13,.91,.68),tone);
#endif
    energy=instanceColor.b;
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}
