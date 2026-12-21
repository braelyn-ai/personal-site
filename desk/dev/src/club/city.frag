// The volume inside the hall stops at the glass. Beyond it is an
// independent, much cooler pool of light with rain and sodium vapour.
varying vec3 world, face, paint;
uniform sampler2D grain;
uniform float time;
uniform int finish;

const vec3 amber=vec3(1.,.298,.062);
const vec3 blue=vec3(.29,.54,1.);
float hash(vec2 p){return texture2D(grain,p/256.).r;}
float square(float x){return x*x;}
float pool(vec3 r,float radius){return 1./(1.+dot(r,r)/(radius*radius));}
float lampDistance(vec3 q, vec3 ray){
    return length(q-ray*clamp(dot(q,ray)/dot(ray,ray),0.,1.));
}
void main() {
    // The enclosed service bridge crosses the west access lane.
    if(world.x< -49. && world.x> -74.4 && world.y< -10. && abs(world.z-79.)<5.3) discard;
    vec3 n=normalize(face);
    vec3 p=vec3(abs(world.x),world.yz);
    vec3 eye=vec3(cameraPosition.x*sign(world.x),cameraPosition.yz);
    vec3 ray=p-eye;
    vec3 dir=normalize(ray);
    n.x*=sign(world.x);
    vec2 uv=abs(n.y)>.6 ? p.xz : (abs(n.z)>.6 ? p.xy : p.zy);
    float t=time;
    float grit=hash(uv*16.);
    float worn=hash(uv*1.6)*.35+grit*.17+hash(uv*.43)*.48;
    float z=12.+48.*floor((p.z+12.)/48.);
    vec3 lamp=vec3(69.,5.2,z);
    vec3 light=lamp-p;
    vec3 sky=blue*(.083+max(n.y,0.)*.29+.055*max(-n.x,0.));
    float warm=pool(light,12.)*(.6+.95*max(dot(n,normalize(light)),0.));
    vec3 c=paint;

    if(finish==0){
        // Wet brick, picked out in horizontal courses.
        vec2 brick=uv*vec2(.47,1.35);
        brick.x+=step(.5,fract(brick.y*.5))*.5;
        float weathering=hash(floor(brick)*7.);
        vec2 edge=abs(fract(brick)-.5);
        float mortar=smoothstep(.444,.493,max(edge.y,edge.x));
        c*=.39+.67*worn+.38*weathering;
        c=mix(c,vec3(.15,.125,.11),mortar*.54);
        float leak=hash(vec2(uv.x*2.7,uv.y*.046));
        c*=.59+.42*leak;
        // A little light bounces back from the yard and the loading bays.
        float service=abs(mod(p.z-19.-(world.x<0.?8.:0.)+22.,44.)-22.);
        c*=sky+2.35*warm*amber+vec3(.16,.33,.41)*exp(-service*.15-abs(p.y+14.)*.24);
    }else if(finish==1){
        c*=sky+amber*warm*2.9;
        vec3 h=normalize(normalize(light)-dir);
        c+=amber*warm*(.038+.38*pow(max(0.,dot(n,h)),29.))*(.36+worn);
        c*=.55+.67*worn;
    }else if(finish==2){
        // The flats have different colour temperatures and curtains.
        float lit=smoothstep(.08,.44,max(paint.r,paint.b));
        vec2 pane=fract((p.zy+vec2(4.,10.))/vec2(11.,16.));
        float curtain=.79+.095*cos(uv.x*6.)+.095*cos(uv.x*1.9);
        float blind=.93+.07*cos(uv.y*11.);
        float shade=.4+.6*smoothstep(.05,.81,pane.y);
        float silhouette=smoothstep(-.05,.03,hash(vec2(floor(uv.x*1.5),floor(p.y/16.))*.31)*.17-pane.y);
        c*=mix(blue*.79,vec3(.88),lit)*curtain*shade*blind*(1.-.56*silhouette);
        c+=blue*.012;
    }else if(finish==3){
        vec2 grid=uv/vec2(3.21,4.35);
        vec2 tile=fract(grid);
        float lightOn=hash(floor(grid)*3.+.4);
        float on=step(.49,tile.x)*step(.49,tile.y)*step(.78,lightOn);
        c=vec3(.006,.011,.032)+on*mix(blue,amber,step(.91,lightOn))*.38;
    }else if(finish==4){
        float pulse=paint.g<.12 ? .13+2.6*smoothstep(.48,.99,sin(t*2.15+p.z*.1)) : 3.9;
        c*=pulse;
    }else if(finish==5){
        // Broken ribbons of warm light across the wet service lane.
        float puddle=smoothstep(.37,.69,worn);
        float ripple=hash(uv*vec2(8.,1.7))-.5;
        float flare=0.;
        vec3 mirror=vec3(dir.x,-dir.y,dir.z);
        vec2 at=uv+mirror.xz*32.2/max(.02,mirror.y);
        at.y+=ripple*(5.-3.*puddle);
        float dz=mod(at.y+12.,48.)-24.;
        flare=exp(-abs(dz)*.53-abs(at.x-69.)*.088)*(.16+.96*puddle);
        float lampPool=exp(-abs(light.z)*.061-abs(light.x)*.094);
        c=amber*(.13*lampPool+.71*flare)*(.16+grit)+blue*(.012+.036*puddle);
        float stripe=step(abs(p.x-64.8),.22)*step(.52,worn);
        c+=stripe*warm;
    }else{
        float cloud=hash(dir.xz*9.)*.33+.53*hash(dir.xz*21.+dir.y*4.+t*.029);
        c=mix(vec3(.051,.083,.167),vec3(.007,.009,.038),smoothstep(.0,.54,dir.y))*(.56+.62*cloud);
    }

    // Outside fog is cooler than the haze in the room. Keep distant
    // windows in the same pool of rain as the yard below.
    float distanceToGlass=max(0.,(p.x-49.)/max(.01,dir.x));
    float haze=1.-exp(-.0052*distanceToGlass);
    c=mix(c,vec3(.027,.047,.099)*(.94-.49*max(dir.y,0.)),haze*.74);
    // View-dependent aureole around the nearest street light, clipped by
    // solid geometry. Its projection also lights up the falling rain.
    if(dir.x>.015 && p.x>57.){
        float zRay=eye.z+dir.z*(69.-eye.x)/dir.x;
        lamp.z=12.+48.*floor((zRay+12.)/48.);
        float d=lampDistance(lamp-eye,ray);
        float air=exp(-d*.095);
        vec2 r=vec2(zRay,eye.y+dir.y*(69.-eye.x)/dir.x);
        r.x+=r.y*.053;
        float rain=hash(r*vec2(6.7,.45)+vec2(.03,t*10.));
        c+=amber*(.12*air+1.6/(1.+square(d*1.13)));
        c+=(amber*air*.15+blue*.014)*smoothstep(.73,.97,rain);
    }
    gl_FragColor=vec4(c,1.);
}
