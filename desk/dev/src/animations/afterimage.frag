varying vec2 vUv;
uniform sampler2D room, memory;
uniform float time, amount, portal, pulse, still, onset;
uniform float live, count;
uniform vec2 pixel;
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
    float blue=smoothstep(.22,.96,onset);
    // Take the reds down to indigo first, keeping the phosphor and
    // bright paper cyan while the shadows fill up with deep blue.
    vec3 printColor=vec3(.037,.29,2.74)*luminance + vec3(.001,.009,.071)*onset;
    printColor+=vec3(.044,.69,.78)*smoothstep(.12,.88,luminance);
    return mix(c,printColor,.95*blue);
}
void main(){
    vec2 p=vUv-.5;
    float t=time;
    float radius=dot(p,p);
    float wave=sin(p.y*10.+t*.73+sin(p.x*7.+t*.87));
    // The glass keeps the room's red and blue channels slightly behind
    // the green as the scan leaves the screen. No full-field flashes.
    float drift=(1.-still)*amount*(1.-portal);
    vec2 uv=.5+p*(1.-drift*.28*radius)+vec2(.011*wave,.012*sin(p.x*6.+t)) * drift;
    vec2 fringe=drift*(.026*p+vec2(.004*wave,0.));
    vec3 plate=vec3(0.);
    if(portal<1.){
        plate=vec3(texture2D(room,uv+fringe).r,texture2D(room,uv).g,texture2D(room,uv-fringe).b);
        if(onset>0.) plate=develop(uv,plate);
        if(amount<=0.){
            gl_FragColor=vec4(plate,1.);
            return;
        }
        vec3 smoke=vec3(0.);
        for(int i=1;i<=5;i++){
            smoke+=texture2D(room,uv-drift*p*.029*float(i)).rgb;
        }
        plate=mix(plate,smoke*.2,.36*drift);
        plate*=1.-.6*amount;
    }
    vec2 offset=(1.-still)*vec2(.00067+.00064*sin(t*.71),.00029)*portal;
    vec3 echo=vec3(texture2D(memory,vUv+offset).r,texture2D(memory,vUv).g,texture2D(memory,vUv-offset).b);
    // Pool phosphor light locally before the shared bloom and CRT passes.
    vec3 blur=vec3(0.);
    for(int i=0;i<6;i++) {
        float a=float(i)*2.399963;
        blur+=texture2D(memory,vUv+pixel*vec2(cos(a),sin(a))*(1.+float(i)*.67)).rgb;
    }
    echo=echo+blur*.12;
    echo*=.9+.09*pulse;
    echo+=.004*vec3(.23,.36,.78)*portal;
    vec3 c=plate*(1.-portal)+echo*amount;
    if(live>0.){
        // Two brief exposures from the dance floor. Drag the light at
        // the edges into the scan as the tunnel takes over again.
        float veil=.5+.23*sin(count*.85+p.y*4.)+.27*cos(p.x*3.-count*.31);
        vec2 slip=p*(.006+.026*(1.-live)+.017*radius);
        vec3 dance=vec3(texture2D(room,vUv-slip).r,texture2D(room,vUv).g,texture2D(room,vUv+slip).b);
        vec3 tint=mix(vec3(.08,.14,.32),vec3(.35,.069,.021),veil);
        dance+=tint*(.08+radius*.36)*(.23+.77*smoothstep(.016,.44,length(dance)));
        c=mix(c,dance,live);
    }
    gl_FragColor=vec4(c,1.);
}
