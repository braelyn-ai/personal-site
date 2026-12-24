varying vec3 world, face, paint, rest;
varying float energy;
#ifndef MONITORS
varying vec3 finish; // gloss, hardware, mesh
varying vec2 hair; // coverage, distance across a lock in the rest pose
varying vec3 fibreAxis;
varying vec3 cornea;
// Wrap a diamond knit around the limbs in the bind pose. Fade each thread
// direction to its average coverage once it is smaller than a pixel.
float fishnet(vec3 p){
    float arm=step(1.435,abs(p.x));
    vec2 leg=vec2(1.04-.194*smoothstep(3.,6.,p.y),.204*exp(-pow(abs(p.y-4.)*1.52,2.)));
    vec2 sleeve=vec2(2.-.103*(p.y-6.5),.38-.093*(p.y-6.5));
    vec2 radial=vec2(abs(p.x),p.z)-mix(leg,sleeve,arm);
    vec2 grid=atan(radial.x,radial.y)*mix(12.,9.,arm)/6.283185+p.y*vec2(3.43,-3.43);
    vec2 a=fwidth(grid);
    vec2 width=clamp(a*.49,.015,.48);
    vec2 distance=abs(fract(grid+.5)-.5);
    vec2 net=smoothstep(.086-width,.086+width,distance);
    net=mix(net,vec2(.828),smoothstep(.15,.83,a));
    return net.x*net.y;
}
#endif
uniform vec3 cue;
uniform float time,kick;
void main(){
    vec3 n=normalize(face);
    vec3 eye=normalize(cameraPosition-world);
    float edge=pow(1.-clamp(dot(n,eye),0.,1.),3.);
    vec3 base=paint;
#ifndef MONITORS
    if(finish.z>.001) base*=mix(1.,.026+.52*fishnet(rest),finish.z);
    float width=fwidth(hair.y);
    float grain=0.;
    if(cornea.z>.5){
        float d=length(cornea.xy);
        vec3 iris=mix(vec3(.067,.029,.015),vec3(.039,.075,.08),fract(energy*37.));
        iris*=smoothstep(.018,.026,d)*(1.-smoothstep(.036,.045,d));
        base=mix(iris+.006,base,smoothstep(.04,.053,d));
        base+=.61*(1.-smoothstep(.003,.014,length(cornea.xy-vec2(.014,.017))));
    }
    if(hair.x>.01){
        edge*=1.-.4*hair.x;
        float u=hair.y*137.+.42*sin(rest.y*4.6+rest.z*5.);
        float fade=1.-smoothstep(.7,3.15,137.*width);
        grain=fade*(.26*cos(u)+.18*sin(1.51*u)+.1*sin(2.36*u));
        base*=1.+grain*hair.x;
    }
#endif
    if(world.z>119.){
        // The masonry shields this corner from all four moving heads.
        // A red fan light comes through the grille and the nearest strip
        // picks out the key, the bridge of a nose and the wet tile.
        float back=smoothstep(150.,161.,world.z);
        float mirror=1.-smoothstep(127.,140.,world.z);
        vec3 trough=vec3(sign(world.x)*8.,-9.83,121.61);
        vec3 ceiling=vec3(clamp(round(world.x/16.),-1.,1.)*16.,-6.46,157.);
        vec3 strip=normalize(mix(mix(ceiling,trough,mirror)-world,vec3(9.,6.,-.6),back));
        float bounce=max(0.,dot(strip,n));
        float fan=max(0.,dot(n,normalize(vec3(-.14,.42,1.))))*(.18+.82*back);
        vec3 green=vec3(.39,.73,.75), ember=vec3(1.,.04,.013);
        vec3 ambient=green*(.024+.16*bounce+(.057+.23*bounce)*(1.-back))+ember*.38*fan;
        vec3 c=base*ambient+edge*(green*.079*bounce+ember*.22*fan);
        float metal=smoothstep(.15,.43,paint.b);
        c+=green*pow(max(0.,dot(normalize(eye+strip),n)),25.)*(.018+1.23*metal);
        c+=metal*green*(.2+.49*edge);
        gl_FragColor=vec4(c*mix(.22*(1.-back),1.,smoothstep(-27.6,-17.,world.y)),1.);
        return;
    }
    vec3 light=lightAt(world,n);
    // Edge light on shoulders, cheekbones and the upper edges of clothing.
    // Keep silhouettes in the gaps between sweeps.
    float height=smoothstep(-26.,-14.,world.y);
    vec3 rim=normalize(vec3(-world.x*.027,.5,1.));
    float rear=max(dot(n,rim),0.);
    float lateral=smoothstep(-3.,3.,world.x);
    float side=mix(max(0.,dot(n,normalize(vec3(-1.,.4,-.23)))),
                   max(0.,dot(n,normalize(vec3(1.,.4,-.23)))),lateral);
    vec3 red=vec3(1.,.049,.011), cold=vec3(.39,.55,1.);
    vec3 ambient=vec3(.010,.010,.015)+cue*.051+cold*.021*max(0.,n.y);
    vec3 contour=cue*rear*.4+cold*.115*side+red*.06*side;
    vec3 key=backlight(world);
    vec3 lamps=normalize(vec3(mix(-14.6,14.6,lateral),16.75,world.z+7.)-world);
    vec3 fill=vec3(.21,.32,.50)*max(0.,dot(n,lamps));
    contour+=key*(.27+1.44*rear)+fill*.13;
    float sheen=pow(max(0.,dot(n,normalize(rim+eye))),18.);
    vec3 c=base*(ambient+contour+light*2.7)*.91;
    c+=light*(edge*.18+.055);
    c+=(edge*1.03+sheen*.17)*contour*(.83+.24*energy+.16*kick);
    // Narrow highlights pick out jewellery and the grain of black leather.
    float glint=pow(max(0.,dot(n,normalize(eye+vec3(.83,.57,.21)))),43.);
    c+=glint*(.027+.48*smoothstep(.16,.42,paint.b))*cold;
    float reflected=pow(max(dot(n,normalize(lamps+eye)),0.),31.);
    c+=vec3(.47,.67,1.)*reflected*(.029+.019*energy)*(.34+.68*edge);
#ifndef MONITORS
    // Short, directional reflections on vinyl, chain links and boot buckles.
    c+=(contour+light)*finish.x*(.14*sheen+.11*edge+.24*reflected);
    c+=finish.y*(cue+light+key)*(.15+.45*edge+.93*glint+.72*reflected);
    if(hair.x>.01){
        vec3 strand=fibreAxis*inversesqrt(max(1.e-6,dot(fibreAxis,fibreAxis)));
        vec3 halfVector=normalize(eye+lamps);
        float cosine=dot(strand,halfVector);
        float gloss=exp2(-26.*cosine*cosine)*max(0.,dot(n,halfVector));
        // Break up the band of light across a curved lock. The fine
        // highlights resolve to their average on the distant models.
        vec3 reflection=(.023*cold+.14*contour+.187*light)*gloss;
        c+=hair.x*(reflection*(.71+grain)+(.16+.27*grain)*edge*(contour+light));
    }
#endif
    c+=key*edge*(.31+rear*.76);
    c*=.14+.86*height;
    // Warm practicals under the side galleries catch a back or a wrist
    // between sweeps of the four stage lights.
    if(abs(world.x)>29. && world.z<96.){
        vec3 lamp=vec3(sign(world.x)*41.,-11.45,world.z<68.?56.:80.)-world;
        float pool=smoothstep(29.,36.,abs(world.x))/(1.+.014*dot(lamp,lamp));
        float lit=max(0.,dot(n,normalize(lamp)));
        c+=vec3(1.,.43,.18)*pool*((.19+.65*lit)*base+(.04+.25*lit)*edge);
    }
    if(world.y>-9.){
        // A thin blue edge against the clerestory. Leave the underside
        // of a forearm dark where it folds over the rail.
        vec3 window=normalize(vec3(world.x*.035,.35,-.84));
        float wash=max(0.,dot(n,window));
        c+=cold*(base*(.093+.49*wash)+edge*(.047+.28*wash));
        vec3 behind=normalize(vec3(sign(world.x)*2.,.83,1.4));
        c+=vec3(.98,.44,.17)*(.19*base+.17*edge)*max(0.,dot(n,behind));
    }
    if(world.z>99. && world.y<-9.){
        // The small work lamps on the decks catch the mixer, hands and
        // bottom of the headphones, even between sweeps of the rig.
        for(int i=0;i<2;i++){
            vec3 lamp=vec3(i==0 ? -10.14 : 10.14,-13.46,101.15)-world;
            c+=paint*vec3(1.,.77,.57)*(.24+.87*max(0.,dot(n,normalize(lamp))))/(1.+dot(lamp,lamp)*.014);
        }
        c+=vec3(.15,.16,.2)*(.07+edge*.17)*max(0.,n.y);
    }
#ifdef MONITORS
    // Machined edges catch narrow strips of light. The dark surfaces
    // have a much broader response and fine grain stable in rest space.
    float machined=smoothstep(.047,.23,paint.b);
    vec3 r=reflect(-eye,n);
    float line=smoothstep(.77,1.,r.y)*.65+pow(max(0.,1.-abs(r.y-.13)),18.);
    vec3 incident=mix(vec3(.44,.55,.72),vec3(.97,.79,.64),.5+.5*r.x);
    vec3 seed=fract(rest*vec3(57.16,49.19,42.41));
    seed+=dot(seed,seed.yzx+19.49);
    float grain=fract((seed.x+seed.y)*seed.z)-.5;
    c+=incident*(.019+.21*machined)*line*(.35+edge);
    c+=cue*(.11+.22*machined)*pow(max(0.,dot(n,normalize(vec3(-.2,.9,-.3)+eye))),62.);
    c*=1.+grain*.103*(1.-smoothstep(.004,.016,length(fwidth(rest))));
#endif
    gl_FragColor=vec4(c,1.);
}
