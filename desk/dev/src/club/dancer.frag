varying vec3 world, face, paint;
varying float energy;
uniform vec3 cue;
uniform float time,kick;
void main(){
    vec3 n=normalize(face);
    vec3 eye=normalize(cameraPosition-world);
    float edge=pow(1.-clamp(dot(n,eye),0.,1.),3.);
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
        vec3 c=paint*ambient+edge*(green*.079*bounce+ember*.22*fan);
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
    float side=max(dot(n,normalize(vec3(sign(world.x),.4,-.23))),0.);
    vec3 red=vec3(1.,.049,.011), cold=vec3(.39,.55,1.);
    vec3 ambient=vec3(.012,.012,.021)+cue*.047+cold*.034*max(0.,n.y);
    vec3 contour=cue*rear*.47+cold*.094*side+red*.062*side;
    float sheen=pow(max(0.,dot(n,normalize(rim+eye))),18.);
    float fibre=.92+.08*sin(world.y*169.+world.x*15.);
    vec3 c=paint*(ambient+contour+light*2.7)*fibre;
    c+=light*(edge*.18+.055);
    c+=(edge*.53+sheen*.13)*contour*(.83+.24*energy+.16*kick);
    // Narrow highlights pick out jewellery and the grain of black leather.
    float glint=pow(max(0.,dot(n,normalize(eye+vec3(.83,.57,.21)))),43.);
    c+=glint*(.027+.48*smoothstep(.16,.42,paint.b))*cold;
    c*=.14+.86*height;
    // Warm practicals under the side galleries catch a back or a wrist
    // between sweeps of the four stage lights.
    if(abs(world.x)>29. && world.z<96.){
        vec3 lamp=vec3(sign(world.x)*41.,-11.45,world.z<68.?56.:80.)-world;
        float pool=smoothstep(29.,36.,abs(world.x))/(1.+.014*dot(lamp,lamp));
        float lit=max(0.,dot(n,normalize(lamp)));
        c+=vec3(1.,.43,.18)*pool*((.19+.65*lit)*paint+(.04+.25*lit)*edge);
    }
    if(world.y>-9.){
        // A thin blue edge against the clerestory. Leave the underside
        // of a forearm dark where it folds over the rail.
        vec3 window=normalize(vec3(world.x*.035,.35,-.84));
        float wash=max(0.,dot(n,window));
        c+=cold*(paint*(.093+.49*wash)+edge*(.031+.24*wash));
    }
    if(world.z>99. && world.y<-9.){
        // The small work lamps on the decks catch the mixer, hands and
        // bottom of the headphones, even between sweeps of the rig.
        vec3 lamp=vec3(sign(world.x)*7.9,-13.31,101.)-world;
        c+=paint*vec3(.69,.46,.32)*(.25+.75*max(0.,dot(n,normalize(lamp))))/(1.+dot(lamp,lamp)*.014);
        c+=vec3(.15,.16,.2)*(.09+edge*.2)*max(0.,n.y);
    }
    gl_FragColor=vec4(c,1.);
}
