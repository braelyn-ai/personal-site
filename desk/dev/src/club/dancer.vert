uniform highp sampler2D poses;
attribute vec4 skinIndex,skinWeight;
#if !defined(VISITOR) && !defined(MONITORS)
attribute vec4 gesture; // left grip, right grip, braid displacement in XZ
#endif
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
    if(driving>.5 && skinIndex.x==14.){
        // Wrap each finger along a circular arc around the lower rim.
        // Preserve the length of the finger and the thickness of the nail.
        vec3 t=clamp((position.zzz-vec3(.076,.306,.62))/vec3(.23,.314,.284),0.,1.);
        float rate=3.8866+dot(vec3(-.004,-.6252,-.2077),t);
        float base=1.91+dot(vec3(.015,.009,-.054),t);
        float a=rate*max(0.,5.64-position.y);
        float x=position.x-base+1./rate;
        vertex.xy+=vec2(x*(cos(a)-1.),a/rate-x*sin(a));
        direction.xy=mat2(cos(a),-sin(a),sin(a),cos(a))*direction.xy;
        float thumb=(1.-smoothstep(1.542,1.79,position.x))*smoothstep(.69,.86,position.z);
        vertex-=thumb*vec3(.0239,.063,.0374);
    }else if(reach>0. && (skinIndex.x==8.||skinIndex.x==14.)){
        float side=sign(position.x);
        float bend=.34+dance*(.29*sin(beat*1.5708+side*2.+position.z*3.)+.19*sin(beat*3.1416-side));
        if(driving>.5) {
            // Different grip radii at each finger, from pinkie to index.
            vec4 curl=vec4(1.538,1.222,1.013,.929);
            vec3 t=clamp((position.zzz-vec3(.076,.306,.62))/vec3(.23,.314,.284),0.,1.);
            bend=curl.x+dot(curl.yzw-curl.xyz,t);
        }
        float a=-side*bend*reach*1.48;
        mat2 fold=mat2(cos(a),sin(a),-sin(a),cos(a));
        vec2 knuckle=vec2(1.91*side,5.56);
        vertex.xy=knuckle+fold*(position.xy-knuckle);
        direction.xy=fold*fold*direction.xy;
    }
#elif !defined(MONITORS)
    // Close the fingers around two knuckles. The thumb and wristband
    // keep their original shape. Each hand can release independently.
    if(position.y<5.78 && (skinIndex.x==8. || skinIndex.x==14.)){
        float side=sign(position.x);
        float bend=(side<0. ? gesture.x : gesture.y)*(1.-smoothstep(.73,.88,position.z));
        float a=bend*(1.-smoothstep(5.31,5.48,position.y));
        float b=bend*1.12*(1.-smoothstep(5.59,5.78,position.y));
        vec2 p=vec2(side*position.x,position.y);
        vec2 end=vec2(1.81,5.39),base=vec2(1.92,5.69);
        mat2 distal=mat2(cos(a),-sin(a),sin(a),cos(a));
        mat2 knuckle=mat2(cos(b),-sin(b),sin(b),cos(b));
        p=end+distal*(p-end);
        p=base+knuckle*(p-base);
        vertex.xy=vec2(side*p.x,p.y);
        direction.x*=side;
        direction.xy=knuckle*distal*direction.xy;
        direction.x*=side;
    }else if(skinIndex.x==2. && position.y<12.67 && position.z<-.38){
        float tail=smoothstep(.38,1.08,-position.z)*smoothstep(0.,2.05,12.67-position.y);
        vertex.xz+=tail*gesture.zw;
        vertex.y+=.21*tail*dot(gesture.zw,gesture.zw);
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
