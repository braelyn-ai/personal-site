uniform highp sampler2D poses;
attribute vec4 skinIndex,skinWeight;
#if !defined(VISITOR) && !defined(MONITORS)
attribute vec4 gesture; // left grip, right grip, braid displacement in XZ
uniform float time;
attribute float _fabric, glance;
attribute vec3 _detail; // strand guide or displacement of an eyelid
varying vec3 finish;
varying vec2 hair;
varying vec3 fibreAxis;
varying vec3 cornea;
#endif
varying vec3 world, face, paint, rest;
varying float energy;
#ifdef MONITORS
attribute float _socket;
#endif
#ifdef VISITOR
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
    rest=position;
#ifdef VISITOR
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
    float kind=floor(_fabric+.5);
    if(kind==8.){
        float interval=2.6+2.7*fract(.3559*float(actor));
        float t=mod(time+float(actor)*1.247+.41,interval);
        float blink=smoothstep(0.,.068,t)*(1.-smoothstep(.082,.201,t));
        float relax=(.09+.22*fract(float(actor)*.772))*(1.-smoothstep(0.,.6,glance));
        vertex+=_detail*mix(relax,1.,blink);
    }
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
        // The long ends rest on the shoulders when a dancer glances back.
        // The neck pivot is common to the spine and head matrices.
        pose+=.74*tail*(joint(1,actor)-pose);
        vertex.z-=.14*tail;
        vertex.xz+=tail*gesture.zw;
        vertex.y+=.21*tail*dot(gesture.zw,gesture.zw);
    }
#endif
    vec3 local=vec4(vertex,1.)*pose;
#ifdef MONITORS
    // The DJ moves in place. The far end of the coiled lead and plug
    // remain in booth space while the head and shoulders move above it.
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
#ifndef MONITORS
    // Per-person dyes stay constant when switching to the far rig. Colour
    // and finish are separate so a cuff or a print can catch a white light.
    float dye=fract(.618034*float(actor)+tone*.356);
    vec3 cloth=dye<.19 ? vec3(1.27,.55,.57) : dye<.37 ? vec3(.54,.77,1.15) :
               dye<.56 ? vec3(.82,.93,.69) : dye<.73 ? vec3(.46,.43,.48) :
               dye<.87 ? vec3(1.32,1.24,1.14) : vec3(.94,.68,1.11);
    finish=vec3(0.);
    hair=vec2(0.);
    fibreAxis=vec3(0.);
    cornea=vec3(0.);
    if(kind==1.) paint*=cloth;
    if(kind==2.){
        paint*=mix(vec3(1.),cloth,.48);
        finish.x=1.;
    }
    if(kind==3.) finish.y=1.;
    if(kind==4.) finish.z=1.;
    if(kind==5.) paint*=mix(vec3(.87),cloth.bgr,.45);
    if(kind==6.) paint*=mix(vec3(1.),cloth,.52);
    if(kind==7.){
        paint*=mix(vec3(.51,.48,.42),vec3(1.83,1.26,.94),fract(dye*2.9));
        hair=vec2(1.,_detail.x);
        // Unfold the octahedral guide vector before interpolation. It
        // follows the same blended head and spine pose as the hair.
        vec3 guide=vec3(_detail.yz,1.-abs(_detail.y)-abs(_detail.z));
        guide.xy-=max(-guide.z,0.)*(2.*step(0.,guide.xy)-1.);
        fibreAxis=mat3(instanceMatrix)*(vec4(normalize(guide),0.)*pose);
    }
    if(kind==9.){
        // The eyes arrive first, then recentre as the head catches up.
        // Only a small remaining angle can be tracked without turning.
        vec3 look=normalize(mat3(pose)*((cameraPosition-world)*mat3(instanceMatrix)));
        vec2 shift=clamp(look.xy,vec2(-.29,-.18),vec2(.29,.18));
        shift*=.103*smoothstep(0.,.44,glance)*smoothstep(-.5,.15,look.z);
        vec2 centre=vec2(sign(position.x)*.255,12.737);
        cornea=vec3(position.xy-centre-shift,1.);
    }
#endif
#endif
    energy=instanceColor.b;
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}
