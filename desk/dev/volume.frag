varying vec2 vUv;
uniform sampler2D depthMap,grain;
uniform mat4 unproject;
uniform vec3 eye,spill,cue;
uniform float time,door,kick,clubTime,showClub;

float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
float cone(vec3 q,vec3 axis,float width){
    float t=dot(q,axis);
    float r2=max(.0,dot(q,q)-t*t);
    float w=.20+width*max(0.,t);
    float f=max(0.,1.-r2/(w*w));
    return f*f*step(0.,t);
}
// Interpolate between slices of a noise volume, packed into the grain map.
// Fixed LOD keeps the layers stable as we look up from the floor.
float mist(vec3 p){
    vec3 cell=floor(p);
    vec3 f=fract(p);
    f=f*f*(3.-2.*f);
    vec2 shift=vec2(37.,17.);
    vec2 uv=cell.xy+shift*cell.z+f.xy+.5;
    return mix(textureLod(grain,uv/256.,0.).r,textureLod(grain,(uv+shift)/256.,0.).r,f.z);
}
float smoke(vec3 p){
    vec3 q=p*vec3(.096,.169,.087)+vec3(.15,-.084,.062)*clubTime;
    float a=mist(q);
    float b=mist(q.zyx*2.7+vec3(a,-a,a)*.88-vec3(.23,.05,-.27)*clubTime);
    return .34+.94*smoothstep(.09,.91,a)+.47*b;
}
// Integrate a tapered shaft at the ray's closest approach to its axis. The
// depth test clips it around silhouettes, even at quarter resolution.
vec3 beams(vec3 dir,float depth){
    vec3 light=vec3(0.);
    for(int i=0;i<4;i++){
        vec3 axis=aim[i], q=eye-source[i].xyz;
        float c=dot(dir,axis);
        vec3 d=dir-axis*c;
        float den=max(.003,dot(d,d));
        float t=clamp(-dot(q,d)/den,0.,depth);
        vec3 p=q+t*dir;
        float h=dot(p,axis);
        float w=.78+max(h,0.)*source[i].w;
        float across=length(p-axis*h)/w;
        float shape=1.-smoothstep(.35,1.05,across);
        float soft=exp(-1.85*across);
        float limit=smoothstep(-.4,.4,h)*smoothstep(0.,w,t)*smoothstep(.0,w*1.1,depth-t+w*.5);
        float falloff=exp(-t*.012)/(1.+max(0.,h)*.03);
        float forward=1.+1.4*pow(max(0.,-c),8.);
        if (across>3.5 || limit<=0.) continue;
        float air=smoke(eye+t*dir);
        float energy=(.32*shape+.184*soft)*limit*falloff*forward*air*min(2.4,inversesqrt(den));
        energy+=.021*limit*air*soft*forward*falloff;
        light+=radiance[i]*energy*mix(.19,1.,visibility(i,p,h));
    }
    return light;
}

void main(){
    float z=texture2D(depthMap,vUv).r;
    vec4 point=unproject*vec4(vUv*2.-1.,z*2.-1.,1.);
    vec3 ray=point.xyz/point.w-eye;
    vec3 dir=normalize(ray);
    float ds=min(length(ray),132.)/float(STEPS);
    float jitter=hash(gl_FragCoord.xy);
    vec3 fog=vec3(0.);
    float trans=1.;
    for(int j=0;j<STEPS;j++){
        float t=(float(j)+jitter)*ds;
        vec3 p=eye+dir*t;
        if(p.z< -4.){
            float dust=.8+.14*sin(p.x*1.6+p.z*.8+time*.38)+.12*sin(p.y*2.1-p.x+time*.47);
            fog+=trans*spill*.00049*dust*ds;
        }
        if(door>0. && p.z>11.){
            vec3 q=p-vec3(0.,7.55,14.4);
            fog+=ds*(vec3(.83,.90,1.)*.016*cone(q,normalize(vec3(0.,-1.,-.51)),.52)
                +spill*.009*exp(-abs(p.z-12.)*1.8-abs(abs(p.x)-4.33)*2.));
        }
        if(showClub>.5 && p.z>19.){
            float side=abs(p.x);
            float bay=abs(mod(p.z-7.+12.,24.)-12.);
            float air=smoke(p);
            float low=1.-smoothstep(-15.,12.,p.y);
            float density=(.0085+.022*low)*smoothstep(19.,42.,p.z)*air;
            float transmission=exp(-density*ds);
            float wash=exp(-abs(p.z-92.)*.041);
            vec3 color=vec3(.007,.009,.017)+cue*(.028+.052*wash+.008*kick);
            // Indirect light in the smoke around the booth, floor and windows.
            color+=vec3(.19,.32,.6)*.52*exp(-bay*.25-abs(side-44.+(12.-p.y)*.45)*.15);
            color+=vec3(.28,.047,.013)*exp(-abs(p.y+14.)*.19-abs(side-31.)*.29);
            float bank=length(vec2(side-15.,p.z-92.));
            color+=vec3(.175,.053,.019)*exp(-bank*.097-abs(p.y+7.)*.073);
            fog+=color*trans*(1.-transmission);
            trans*=transmission;
        }
    }
    if(showClub>.5 && max(eye.z,eye.z+ray.z)>25.){
        float decks=smoothstep(82.,94.,eye.z)*smoothstep(.2,.6,-dir.y);
        fog+=beams(dir,length(ray))*(1.-.94*decks);
    }
    gl_FragColor=vec4(fog,trans);
}
