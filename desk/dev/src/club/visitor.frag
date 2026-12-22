varying vec3 world,face,paint,rest;
varying float contact,arm;
uniform sampler2D ink;
uniform sampler2D sunlight;
uniform mat4 toSun;
uniform vec3 cue;
uniform float kick,daylight,driving;

void main(){
    vec3 n=normalize(face);
    vec3 eye=normalize(cameraPosition-world);
    vec3 key=normalize(vec3(.38,1.,-.66));
    float bounce=.5+.5*dot(n,key);
    float edge=pow(1.-clamp(dot(n,eye),0.,1.),3.);
    vec3 c=paint;
    float skin=step(.51,c.r)*step(.15,c.r-c.b);
    // Sample in the garment's rest coordinates, so the weave and the
    // grain of the leather stay attached through flexion of the joints.
    vec2 weave=vec2(rest.x+.463*rest.z,rest.y-.677*rest.z);
    float grain=texture2D(ink,fract(weave*.112)).b-.5;
    c*=1.+grain*(skin>.5?.176:.47);
    bool rightArm=rest.x<0.;
    if(skin>.5 && arm>.35 && rest.y>5.8 && rest.y<(rightArm?11.4:9.)){
        float h=rest.y-6.52;
        vec2 centre=vec2(2.,.38)-vec2(.057,.124)*max(0.,h);
        // Continue round the bend of the elbow and follow the taper of
        // the deltoid. Coordinates stay attached when the wrist rolls.
        if(rightArm && rest.y>8.6){
            float t=rest.y-8.6;
            centre=vec2(1.881-.113*t,.122-.011*t)-vec2(.055,.087)*smoothstep(1.,2.3,t);
        }
        vec2 radial=vec2(abs(rest.x),rest.z)-centre;
        float a=atan(radial.y,radial.x);
        vec2 uv=vec2(.5*(fract(a/6.283185+.25)+step(0.,rest.x)),(rest.y-5.8)/(rightArm?5.8:3.2));
        vec2 marks=texture2D(ink,uv).rg;
        // The curled thumb overlaps the heel of the palm in this projection.
        // Confine the branches below the wrist to the outer thumb surface.
        if(rightArm && h<0.) {
            float thumb=smoothstep(.15,.255,radial.y+min(h*1.03,0.)*.6);
            marks.r*=mix(thumb,1.,smoothstep(-.12,0.,h));
        }
        c=mix(c,vec3(.23,.092,.057),marks.g*.42);
        c=mix(c,vec3(.039,.042,.049),marks.r*.979);
    }
    vec3 cool=vec3(.56,.71,1.);
    vec3 beam=lightAt(world,n);
    float sheen=pow(max(0.,dot(n,normalize(key+eye))),33.);
    vec3 base=vec3(.047,.048,.067)+cool*.13*bounce*bounce;
    vec3 light=base+cue*(.06+.34*max(0.,n.z))*(.87+.28*kick)+beam*1.4;
    vec3 rgb=c*light+cool*(edge*.059+sheen*.027)+edge*cue*.23;
    if(skin<.5 && c.b<.14 && abs(rest.x)<1.86) {
        // A broad softbox on the woven panels, a much narrower reflection
        // on the raised welts, quilted leather and toes of the boots.
        float gloss=smoothstep(.021,.048,paint.b);
        float strip=pow(max(0.,1.-abs(reflect(-eye,n).z-.43)),mix(4.,13.,gloss));
        float roll=pow(max(0.,dot(n,normalize(vec3(.25,.55,1.)+eye))),8.+23.*gloss);
        rgb+=c*(.39+.32*bounce)+cool*(.013+.079*gloss)*(roll+.76*strip)*(1.+grain*.51);
    }
    if(c.b>.14 && skin<.5){
        // Narrow strips of overhead and stage light reflected in the
        // silver. Reflections follow each bead as the wrist turns.
        vec3 r=reflect(-eye,n);
        float rail=pow(max(0.,1.-abs(r.y-.5)),19.);
        float truss=pow(max(0.,1.-abs(r.x+.58)),37.);
        float white=pow(max(dot(r,key),0.),25.);
        rgb=c*(.015+.22*edge+.08*bounce+cue*(.21+max(r.z,0.)*1.2)
            +cool*(rail*2.7+truss*.77)+white*2.8+beam*3.);
    }
    if(daylight>0.){
        vec3 sun=normalize(vec3(-.35,.577,-1.));
        vec3 sampleAt=(toSun*vec4(world,1.)).xyz;
        float lit=0.;
        vec2 shift=vec2(.00039,.00028);
        for(int i=0;i<8;i++){
            float dist=texture2D(sunlight,sampleAt.xy+shift).r;
            lit+=.125*smoothstep(sampleAt.z-.002,sampleAt.z,dist);
            shift=mat2(-.87,.79,-.79,-.87)*shift;
        }
        float window=max(0.,dot(n,sun))*lit;
        float specular=pow(max(0.,dot(reflect(-eye,n),sun)),24.);
        vec3 ambient=vec3(.33,.31,.29)+vec3(.34,.4,.48)*(.5+.5*n.y);
        vec3 warm=vec3(1.,.72,.46);
        vec3 day=c*(ambient+warm*(window*.79))+edge*vec3(.063,.087,.11);
        day+=warm*specular*lit*(skin>.5 ? .14 : .43);
        if(c.b>.14 && skin<.5)day+=c*(.08+1.74*edge+3.1*specular*lit);
        // Inside the FC the soft fill comes through the open driver's
        // window. The footwell is shaded by the dash.
        if(driving>.5) {
            vec3 side=normalize(vec3(.82,.48,-.57));
            float indirect=.27+.35*max(0.,dot(n,side))+.13*max(n.y,0.);
            float footwell=.31+.69*smoothstep(-5.4,-2.31,world.y-cameraPosition.y);
            float polish=pow(max(0.,dot(reflect(-eye,n),side)),9.);
            day=day*(indirect+.44*window)*footwell
                +vec3(.69,.77,1.)*(skin>.5 ? .042 : .167)*polish*footwell;
        }
        rgb=mix(rgb,day,daylight);
    }
    // Diffuse bounce softens the shadows on skin. Keep a little light in
    // the recessed metalwork and the overlapping straps, even at night.
    rgb*=mix(vec3(.09,.08,.096)+skin*vec3(.16,.054,.03),vec3(1.),contact*contact);
    gl_FragColor=vec4(rgb,1.);
}
