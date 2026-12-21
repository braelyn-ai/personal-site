varying vec3 world, face, paint;
uniform int finish;
uniform sampler2D grain;
uniform sampler2D signature;
uniform float time,kick;
const vec3 green=vec3(.55,.91,.89), red=vec3(1.,.026,.004);
float noiseAt(vec2 x){return texture2D(grain,x/256.).r;}
float band(float x, float width){return exp(-abs(x)/width);}
float pool(vec3 r,float radius){return 1./(1.+dot(r,r)/(radius*radius));}

// Finite fluorescent strips reflected in brushed steel and wet enamel.
float reflection(vec3 r,vec3 toward,float lengthX,float gloss){
    vec3 miss=toward-r*max(0.,dot(r,toward));
    miss.x=max(0.,abs(miss.x)-lengthX);
    return exp(-length(miss)*gloss);
}
void main(){
    vec3 n=normalize(face);
    vec3 v=normalize(cameraPosition-world);
    vec3 p=vec3(abs(world.x),world.yz);
    vec2 uv=abs(n.y)>.62 ? world.xz : (abs(n.x)>.62 ? world.zy : world.xy);
    float grit=noiseAt(uv*16.);
    float stain=.31*noiseAt(uv*1.6)+.22*grit+.47*noiseAt(uv*.53);
    float leak=noiseAt(uv*vec2(4.,.23));
    float edge=pow(1.-clamp(dot(n,v),0.,1.),3.);
    vec3 normal=vec3(n.x*sign(world.x),n.yz);
    vec3 view=vec3(v.x*sign(world.x),v.yz);
    vec3 r=reflect(-view,normal);
    vec3 tube=vec3(8.,-9.83,121.61)-p;
    vec3 booth=vec3(p.x>8. ? 16. : 0.,-6.72,157.)-p;
    vec3 exitLamp=vec3(40.85,-8.6,130.3)-p;
    float ceiling=pool(booth,7.5);
    float sink=pool(tube,6.8);
    float door=pool(exitLamp,7.3);
    float grazing=.39+.61*max(normal.y,0.);
    float flicker=.95+.05*kick;
    vec3 low=green*(.018+.046*max(normal.y,0.));
    low+=red*(.18+.1*kick)*band(p.z-121.,11.)*band(p.x-40.,9.);
    low+=.11*red*band(p.z-164.,11.)*band(p.x-38.,8.);
    vec3 poolLight=green*(.53*sink*(.26+.74*max(0.,dot(normal,normalize(tube))))+
                  .36*ceiling*(.3+.7*max(0.,dot(normal,normalize(booth)))))*flicker;
    poolLight+=red*(door*.58*grazing);
    float wet=smoothstep(.22,.74,stain);
    vec3 c=paint*(low+poolLight);
    if(finish==0){
        vec2 tiles=uv/(abs(n.y)>.68 ? 2.46 : 1.61);
        vec2 f=abs(fract(tiles)-.5);
        float grout=1.-smoothstep(.457,.496,max(f.x,f.y)+grit*.025);
        float shade=noiseAt(floor(tiles)*5.62);
        c*=grout*(.29+shade*.45+.58*stain)*(.47+.65*leak);
        float grime=1.-smoothstep(-27.,-19.,p.y);
        float flush=smoothstep(.0,.11,shade);
        c*=mix(vec3(.32,.23,.17),vec3(.95),smoothstep(.19,.59,stain+.15*leak))*mix(.56,1.,flush);
        // A second pass with the marker, above the left end of the trough.
        if(abs(world.z-120.12)<.04 && n.z>.9) {
            vec2 at=mat2(.997,.074,-.074,.997)*(world.xy-vec2(-7.6,-14.1));
            float ink=texture2D(signature,.5+at/vec2(4.87,5.13)).a;
            c*=1.-ink*(.73+.24*grit)*(.71+.29*grout);
        }
        if(n.y>.9){
            r.xz+=.18*vec2(grit-.5,leak-.5);
            c+=green*.099*reflection(r,tube,5.,.53)*wet;
            c+=green*.046*reflection(r,booth,4.,.47)*wet;
            c+=red*.21*reflection(r,exitLamp,2.,.38)*wet;
            c*=.39+.61*wet;
            c*=.38+.62*smoothstep(0.,4.,abs(p.z-125.)+max(0.,p.x-13.));
            c*=.21+.79*smoothstep(0.,3.1,length(vec2(abs(p.x-11.)-5.5,p.z-164.)));
        }else{
            c+=green*.037*reflection(r,tube,5.,.69)*wet;
            c*=1.-grime*.72;
        }
    }else if(finish==1 || finish==3){
        float polish=noiseAt(uv*vec2(2.5,89.));
        float hairline=clamp(.65+.25*polish+.2*grit,0.,1.);
        float lip=abs(r.y);
        vec3 env=vec3(.014,.028,.03)*(.43+edge+lip);
        env+=green*(.05+.47*sink+.25*ceiling)*band(r.y-.51,.135);
        env+=green*.11*band(r.y+.57,.16);
        env+=green*1.24*reflection(r,tube,5.4,.84);
        env+=green*.69*reflection(r,booth,4.,1.);
        env+=red*.83*reflection(r,exitLamp,3.,.46);
        env+=red*band(abs(r.x)-.79,.09)*(.012+.23*door);
        env*=hairline*(.39+.78*wet);
        if(finish==1) {
            float streak=smoothstep(.58,.8,.44*leak+.38*stain+.18*grit);
            c=(c*.52+env*min(vec3(1.),paint*2.7+.05))*(1.-streak*.4);
            // Narrow white reflection on the rolled lips of the bowls
            // and the top edge of the trough.
            float glint=band(r.y-.51,.044)+band(r.y+.57,.061);
            c+=glint*vec3(.65,.86,.96)*(.074+sink*.24+ceiling*.16)*wet;
        }
        else c=paint*vec3(1.33,1.,.4)*(.16+.96*sink)+env*(.07+.66*edge);
        c+=edge*(.037*green+.33*poolLight);
    }else if(finish==2){
        float scratch=smoothstep(.73,.88,noiseAt(uv*vec2(.4,14.))*.61+grit*.39);
        c*=.34+stain*.96;
        c+=green*.017*scratch;
        c+=green*edge*.013;
        if(p.z<126. && p.y< -23.) c+=paint*green*.11;
    }else{
        c=paint*(p.z<129. ? 1.38 : .79)*flicker;
    }
    if(p.z>119.) c*=.73+.27*smoothstep(0.,.77,stain);
    gl_FragColor=vec4(c,1.);
}
