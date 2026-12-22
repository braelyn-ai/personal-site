varying vec2 vUv;
uniform sampler2D room, memory;
uniform float time, amount, portal, pulse, still, onset;
uniform float live, count, lid;
uniform vec2 pixel, shutter;
// Dissolve between nested, fixed grids. A continuously changing cell
// size would appear to slide across the desk, especially on a phone.
vec3 cell(vec2 uv, vec2 size, float width) {
    vec2 sampleAt=(floor(uv*size/width)+.5)*width/size;
    return texture2D(room,sampleAt).rgb;
}
vec3 develop(vec2 uv,vec3 roomColor){
    vec2 size=vec2(textureSize(room,0));
    float level=onset*clamp(log2(min(size.x,size.y)*.019),3.,4.7);
    float width=exp2(floor(level));
    vec3 blocks=mix(cell(uv,size,width),cell(uv,size,width*2.),smoothstep(.12,.95,fract(level)));
    vec3 c=mix(roomColor,blocks,smoothstep(0.,.21,onset));
    float luminance=dot(c,vec3(.29,.57,.14));
    // Bleach the highlights first. Keep a little shape in the desk
    // as white fog fills the shadows before the first blink.
    float bleach=smoothstep(.06,.68,onset);
    float paper=1.48*luminance+.24*sqrt(max(luminance,0.))+.18*onset;
    return mix(c,vec3(paper),bleach);
}
// A slow bank of smoke that picks up the colour of the nearest light.
float veil(vec2 p,float t){
    float fold=sin(4.6*p.y+sin(p.x*3.1+t*.66)-t*.55);
    return .46+.26*fold+.18*cos(p.x*6.8+1.41*fold-t*.49)+.1*sin(p.y*18.+3.*fold+t);
}
void main(){
    vec2 p=vUv-.5;
    float t=time;
    float radius=dot(p,p);
    float wave=sin(p.y*10.+t*.73+sin(p.x*7.+t*.87));
    if(live>0.){
        float fog=veil(p,count*.65);
        vec2 slip=p*(.007+.035*lid+.021*radius);
        vec3 dance=vec3(texture2D(room,vUv-slip).r,texture2D(room,vUv).g,texture2D(room,vUv+slip).b);
        vec3 tint=mix(vec3(.07,.17,.4),vec3(.39,.085,.029),fog);
        dance+=tint*(.16+radius*.48+.11*lid)*(.25+.75*smoothstep(.016,.44,length(dance)));
        gl_FragColor=vec4(dance,1.);
        return;
    }
    float drift=(1.-still)*max(amount,.43*onset)*(1.-portal);
    vec2 uv=.5+p*(1.-drift*.28*radius)+vec2(.011*wave,.012*sin(p.x*6.+t)) * drift;
    vec2 fringe=drift*(.026*p+vec2(.004*wave,0.));
    vec3 plate=vec3(0.);
    if(portal<1.){
        plate=vec3(texture2D(room,uv+fringe).r,texture2D(room,uv).g,texture2D(room,uv-fringe).b);
        if(onset>0.) plate=develop(uv,plate);
        if(drift>0.){
            vec3 smoke=vec3(0.);
            vec2 smear=shutter+drift*p*(.13+.084*lid);
            for(int i=1;i<=6;i++){
                smoke+=texture2D(room,uv-smear*(float(i)/6.)).rgb;
            }
            vec3 trail=smoke/6.;
            trail=mix(trail,vec3(dot(trail,vec3(.29,.57,.14))),onset);
            plate=mix(plate,trail,.59*drift);
            plate+=vec3(.065)*drift*(.48+veil(p,onset*4.));
        }
        // Keep the shapes moving in the whiteout. Only push the entire
        // frame above bloom threshold as the eyelids seal on the cut.
        float bank=veil(.86*p,onset*6.+t*.67);
        float field=pow(onset,5.)*(.205+.31*bank);
        plate+=vec3(field+1.09*smoothstep(.1,.61,onset)*smoothstep(.02,.44,amount));
        if(amount<=0.){
            gl_FragColor=vec4(plate,1.);
            return;
        }
        plate*=1.-.6*amount;
    }
    vec2 offset=(1.-still)*vec2(.00067+.00064*sin(t*.71),.00029)*portal;
    vec3 echo=vec3(texture2D(memory,vUv+offset).r,texture2D(memory,vUv).g,texture2D(memory,vUv-offset).b);
    // Pool light along a short curved path through the tunnel. Keep
    // a crisp core on each point while its trail lengthens near the rim.
    vec3 blur=vec3(0.);
    float clouds=veil(p,t);
    vec2 sweep=(p*.106+vec2(-p.y,p.x)*.062*sin(t*.95))*(.58+clouds+.96*lid);
    for(int i=0;i<8;i++) {
        float a=float(i)*2.399963;
        float age=float(i)/7.;
        vec2 radiusPx=pixel*vec2(cos(a),sin(a))*(1.+(15.-7.*still)*age);
        blur+=texture2D(memory,vUv+radiusPx-age*sweep*(1.-still)).rgb;
    }
    echo=(echo+blur*(.11+.045*portal*(1.-still)))*(.74+.10*still+.104*pulse);
    vec3 vapor=mix(vec3(.13,.25,.56),vec3(.69,.21,.089),smoothstep(10.,15.2,t));
    // Two crossing banks of vapour diffuse the colour of the passing
    // rings. This stays outside the history buffer so it cannot build up.
    float mist=veil(p.yx*1.83-.48,-t*.54);
    float haze=.009+.046*clouds*clouds+.054*lid;
    haze+=(1.-still)*(.012+.123*clouds*mist+.089*radius);
    echo+=vapor*haze*portal+blur*.035*clouds*portal*(1.-still);
    vec3 c=plate*(1.-portal)+echo*amount;
    gl_FragColor=vec4(c,1.);
}
