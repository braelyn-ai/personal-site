uniform highp sampler2D poses;
uniform float time, density, pulse;
attribute vec3 rest, bodyNormal;
attribute vec4 joints;
varying vec3 tint;
mat3x4 joint(int bone,int actor) {
    return mat3x4(texelFetch(poses,ivec2(bone*3,actor),0),
                  texelFetch(poses,ivec2(bone*3+1,actor),0),
                  texelFetch(poses,ivec2(bone*3+2,actor),0));
}
mat2 turn(float a) { return mat2(cos(a),sin(a),-sin(a),cos(a)); }
void main(){
    float t=time, seed=joints.w;
    float echo=float(gl_InstanceID);
    float signum=mod(echo,2.)<.5?-1.:1.;
    float layer=ceil(echo*.5);
    float ph=6.2831853*seed;
    vec3 n=normal;
    vec3 pos=position;
    // A cold scan peels off the real worktop, fleck by fleck.
    float opacity=1.-smoothstep(3.1,4.76,t);
    float disperse=smoothstep(.72,4.5,t);
    float lift=pow(seed,4.)*disperse;
    pos+=lift*vec3(1.75*sin(t+position.x*2.),3.+2.*sin(t+position.z),1.+sin(ph))*disperse;
    float body=0.;
    float dust=0.;
    if (t>5.3) {
        float echoOut=smoothstep(9.,12.8,t)*(1.-smoothstep(14.5,17.4,t));
        float phase=t-.17*layer;
        float age=phase-5.3;
        float unspool=smoothstep(14.8,18.,phase);
        float resume=smoothstep(17.,20.6,phase);
        float gather=smoothstep(.75,4.15,age);
        mat3x4 skin=joint(int(joints.x),gl_InstanceID)*(1.-joints.z)
                    +joint(int(joints.y),gl_InstanceID)*joints.z;
        vec3 pose=vec4(rest,1.)*skin;
        vec3 facing=vec4(bodyNormal,0.)*skin;
        pose.y-=7.1;
        float azimuth=-1.68+.46*(phase-7.)+.78*echoOut+.29*signum*layer;
        mat2 spin=turn(azimuth+1.5*unspool);
        pose.xz=spin*pose.xz;
        facing.xz=spin*facing.xz;
        pose*=.61+.03*sin(age*1.41)+.018*pulse;
        pose.z-=15.*(1.-smoothstep(.2,4.4,age));
        // Out-of-phase echoes fan out on either side of the central figure.
        pose.x+=signum*layer*(.29+3.1*echoOut);
        pose.z-=layer*(.87+.67*echoOut);
        pose.y+=.36*sin(phase*1.42+layer*.8)+layer*.45*echoOut;
        vec3 diff=vec3(sin(ph*31.),cos(ph*67.),sin(ph*109.));
        float radius=1.6+7.6*fract(seed*47.);
        float angle=ph+phase*(.42+.37*fract(seed*11.))+.56*rest.y;
        vec3 orbit=vec3(radius*cos(angle),radius*sin(angle),21.*fract(seed*419.)-13.);
        float unstuck=clamp(1.-gather+unspool,0.,1.);
        float spiral=smoothstep(.16,.83,unstuck+.33*(seed-.5));
        pose.xz=turn(spiral*(1.+ph)*.53)*pose.xz;
        pose=mix(pose,orbit,spiral);
        // Keep a small number of fragments in orbit during the solo.
        pose+=diff*(.013*sin(t*3.+ph)+pow(seed,16.)*(1.09+.22*pulse));
        vec3 desk=position;
        desk.y-=.53;
        desk.xz=turn(-4.*(1.-resume))*desk.xz;
        desk.yz=turn(1.17*(1.-resume))*desk.yz;
        desk.y+=.53;
        float settle=smoothstep(.0,.84,resume-.16*seed);
        pos=mix(pose,desk,settle);
        n=mix(facing,normal,settle);
        body=1.-settle;
        dust=spiral*body;
        opacity=smoothstep(.02,1.56,age);
        if(echo>0.) opacity*=echoOut*(.44-.075*layer);
    }
    vec4 view=viewMatrix*vec4(pos,1.);
    float d=-view.z;
    vec3 eye=normalize(cameraPosition-pos);
    float edge=pow(1.-min(1.,abs(dot(n,eye))),2.);
    float lit=.15+.85*abs(dot(n,normalize(vec3(-.5,.75,.49))));
    float scan=sin(26.*pos.y+seed*.8-t*3.1)*.5+.5;
    float flare=pow(max(0.,cos(pos.y*1.33-t*2.35)),18.);
    float detail=.14+lit*.22+1.36*edge+flare*.36;
    float sparks=step(.992,fract(seed*276.))*3.3;
    vec3 ice=mix(vec3(.09,.86,.61),vec3(.69,1.,1.),edge+.38*flare);
    float hot=smoothstep(10.,15.2,t)*(1.-smoothstep(17.4,20.9,t));
    vec3 pearl=mix(vec3(.29,.42,1.),vec3(.87,.86,1.),.24+edge+.34*lit);
    vec3 rust=mix(vec3(1.,.049,.009),vec3(1.,.67,.43),.17+edge*.63+.26*lit);
    if(echo>0.) pearl=signum>0.?vec3(.21,.32,1.):vec3(.62,.09,.92);
    vec3 ink=mix(ice,mix(pearl,rust,hot),body);
    tint=ink*opacity*(detail+sparks)*(.36+.52*scan)*(.12+.18*seed+.03*pulse);
    tint*=1.-.78*body*(1.-dust);
    tint*=mix(.45+.55*smoothstep(-3.,.5,position.y),1.,body);
    tint*=mix(1.,.72,smoothstep(9.,19.,d));
    gl_PointSize=clamp(density*(1.55+1.26*seed+sparks*.87)/max(1.,d*.1),1.,7.);
    gl_Position=projectionMatrix*view;
}
