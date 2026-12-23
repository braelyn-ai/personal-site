varying vec2 vUv;
uniform sampler2D depthMap,grain;
uniform sampler2D sunlight;
uniform mat4 toSun;
uniform vec3 sunDirection;
uniform mat4 unproject;
uniform vec3 eye,spill,cue;
uniform float time,door,clubTime,showClub;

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
    vec3 q=p*vec3(.068,.103,.057)+vec3(.092,-.041,.033)*clubTime;
    return .77+.46*mist(q);
}
// Closest approach in the rotating shutter's coordinates. The two
// refracted images diverge from the same aperture, even in a side view.
float scatter(int i,vec3 dir,float depth,mat2x3 lens,float offset) {
    vec3 axis=aim[i], q=eye-source[i].xyz;
    float c=dot(dir,axis), origin=dot(q,axis);
    vec2 ro=q*lens, rd=dir*lens;
    float spread=source[i].w;
    float width=1.+3.8*optics[i].w;
    ro.x=(ro.x-offset*(.56+origin*spread))*width;
    rd.x=(rd.x-offset*c*spread)*width;
    float den=max(.001,dot(rd,rd));
    float t=clamp(-dot(ro,rd)/den,0.,depth);
    float h=origin+t*c;
    float w=.56+max(h,0.)*spread;
    float d=length(ro+rd*t)/w;
    if(d>3.4 || h<0.) return 0.;
    float core=1.-smoothstep(.35,1.04,d);
    float soft=exp(-1.26*d)*(1.-smoothstep(2.5,3.4,d));
    float limit=smoothstep(.03,.6,h)*smoothstep(0.,w,t)*smoothstep(0.,w,depth-t+w*.47);
    float falloff=exp(-t*.014)/(1.+h*.035);
    // A shaft seen from behind scatters little light back into the lens.
    float forward=1.-.78*smoothstep(-.06,.92,c)+1.4*pow(max(0.,-c),8.);
    vec3 hit=eye+t*dir;
    float air=smoke(hit);
    // Fine, turbulent eddies are visible only where a head cuts through.
    float curl=mist(hit.yzx*.34+air+vec3(-.14,.28,.036)*clubTime);
    float energy=(.31*core+.314*soft)*limit*falloff*forward*air*(.66+.68*curl);
    // A wide shaft seen end-on should fall off before filling the frame.
    energy*=mix(.33,1.,smoothstep(.0,2.1,t/w));
    energy*=clamp(inversesqrt(den),.52,2.1);
    return energy*mix(.09,1.,visibility(i,q+t*dir,h));
}

vec3 beams(vec3 dir,float depth){
    vec3 light=vec3(0.);
    for(int i=0;i<4;i++){
        mat2x3 lens=lensPlane(i);
        float beam=scatter(i,dir,depth,lens,0.);
        float prism=optics[i].w;
        if(prism>.015){
            beam+=prism*(scatter(i,dir,depth,lens,-.72)+scatter(i,dir,depth,lens,.72));
        }
        light+=radiance[i]*beam;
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
    if(eye.x< -61.){
        // Integrate light scattering through the same depth map used by
        // the floor, so every mullion and leaf interrupts the shafts.
        ds=min(length(ray),186.)/float(STEPS);
        vec3 sun=vec3(sunDirection.z,sunDirection.y,-sunDirection.x);
        float forward=.49+1.16*pow(max(0.,dot(dir,sun)),6.);
        for(int j=0;j<STEPS;j++){
            float t=(float(j)+jitter)*ds;
            vec3 p=eye+dir*t;
            if(p.x> -74.)continue;
            vec3 q=(toSun*vec4(p,1.)).xyz;
            float lit=step(q.z,texture2D(sunlight,q.xy).r);
            float scatter=ds*.00088*(.7+.61*mist(p*.16));
            fog+=scatter*(vec3(.118,.142,.163)+vec3(1.44,1.19,.81)*lit*forward);
            trans*=1.-scatter;
        }
        gl_FragColor=vec4(fog,trans);
        return;
    }
    for(int j=0;j<STEPS;j++){
        float t=(float(j)+jitter)*ds;
        vec3 p=eye+dir*t;
        if(p.z< -4.){
            float dust=.8+.14*sin(p.x*1.6+p.z*.8+time*.38)+.12*sin(p.y*2.1-p.x+time*.47);
            fog+=trans*spill*.00049*dust*ds;
        }
        if(door>0. && p.z>door-1.){
            vec3 q=p-vec3(0.,7.55,door+2.4);
            fog+=ds*(vec3(.83,.90,1.)*.016*cone(q,normalize(vec3(0.,-1.,-.51)),.52)
                +spill*.009*exp(-abs(p.z-door)*1.8-abs(abs(p.x)-4.33)*2.));
        }
        if(showClub>.5 && p.z>19. && p.z<119. && abs(p.x)<49.){
            float side=abs(p.x);
            float bay=abs(mod(p.z-7.+12.,24.)-12.);
            // A thin layer of smoke scatters the practical light. The four
            // moving heads supply the strong changes in brightness.
            float low=1.-smoothstep(-15.,12.,p.y);
            float density=(.018+.009*low)*smoothstep(19.,37.,p.z);
            float transmission=exp(-density*ds);
            vec3 color=vec3(.011,.013,.015)+cue*.011;
            color+=vec3(.018,.021,.024)*exp(-bay*.25-abs(side-44.+(12.-p.y)*.45)*.15);
            color+=vec3(.061,.010,.005)*exp(-abs(p.y+14.)*.19-abs(side-31.)*.29);
            float bank=length(vec2(side-15.,p.z-92.));
            color+=(stage*.033+vec3(.022,.016,.011))*exp(-bank*.089-abs(p.y+7.)*.094);
            color+=stage*.119*exp(-abs(p.z-108.)*.144-abs(p.y+6.)*.059-side*.047);
            fog+=color*trans*(1.-transmission);
            trans*=transmission;
        }
    }
    if(showClub>.5 && max(eye.z,eye.z+ray.z)>25. && min(eye.z,eye.z+ray.z)<119.){
        float decks=smoothstep(82.,94.,eye.z)*smoothstep(.2,.6,-dir.y);
        fog+=beams(dir,length(ray))*(1.-.94*decks);
    }
    gl_FragColor=vec4(fog,trans);
}
