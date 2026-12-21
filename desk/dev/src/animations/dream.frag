// Am Wriezener Bahnhof's soft lens and highlight trails. The history
// receives light before the final grade so the haze cannot feed back.
varying vec2 vUv;
uniform sampler2D room, previous;
uniform vec2 pixel;
uniform float time, trail, count, live, pulse;
void main(){
    vec2 p=vUv-.5;
    float rim=smoothstep(.04,.31,dot(p,p));
    float path=.5+.5*sin(count*1.14);
    float radius=(2.3+3.*path+5.*rim+11.*(1.-live))*min(1.42,.00165/pixel.y);
    vec3 clear=texture2D(room,vUv).rgb;
    vec3 fog=vec3(0.);
    for(int i=0;i<12;i++){
        float a=float(i)*2.399963;
        vec2 delta=vec2(cos(a),sin(a))*sqrt((float(i)+.5)/12.);
        fog+=texture2D(room,vUv+pixel*delta*radius).rgb;
    }
    fog/=12.;
    vec3 diffuse=mix(clear,fog,.31+.29*rim+.26*(1.-live))+fog*(.27+.11*pulse);
    vec2 slip=vec2(sin(count*.58),.43*cos(count*2.7))*vec2(.007,.009);
    vec3 last=texture2D(previous,vUv+slip).rgb;
    float bright=max(last.r,max(last.g,last.b));
    float keep=mix(.12,1.,smoothstep(.056,.76,bright))*trail;
    vec3 c=mix(diffuse,min(last,diffuse+vec3(.69)),keep);
    gl_FragColor=vec4(c,1.);
}
