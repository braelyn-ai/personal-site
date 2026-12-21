varying vec3 world,face,paint,rest;
uniform sampler2D ink;
uniform vec3 cue;
uniform float kick;

void main(){
    vec3 n=normalize(face);
    vec3 eye=normalize(cameraPosition-world);
    vec3 key=normalize(vec3(.38,1.,-.66));
    float bounce=.5+.5*dot(n,key);
    float edge=pow(1.-clamp(dot(n,eye),0.,1.),3.);
    vec3 c=paint;
    float skin=step(.51,c.r)*step(.15,c.r-c.b);
    if(skin>.5 && abs(rest.x)>1.5 && rest.y>5.8 && rest.y<9.){
        float h=rest.y-6.52;
        vec2 centre=vec2(2.,.38)-vec2(.057,.124)*max(0.,h);
        vec2 radial=vec2(abs(rest.x),rest.z)-centre;
        float a=atan(radial.y,radial.x);
        vec2 uv=vec2(.5*(fract(a/6.283185+.25)+step(0.,rest.x)),(rest.y-5.8)/3.2);
        vec2 marks=texture2D(ink,uv).rg;
        // The curled thumb overlaps the heel of the palm in this projection.
        // Confine the branches below the wrist to the outer thumb surface.
        if(rest.x<0. && h<0.) {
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
        float gloss=smoothstep(.03,.055,c.b);
        float strip=pow(max(0.,1.-abs(reflect(-eye,n).z-.43)),mix(4.,13.,gloss));
        float roll=pow(max(0.,dot(n,normalize(vec3(.25,.55,1.)+eye))),8.+23.*gloss);
        rgb+=c*(.39+.32*bounce)+cool*(.013+.091*gloss)*(roll+.76*strip);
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
    gl_FragColor=vec4(rgb,1.);
}
