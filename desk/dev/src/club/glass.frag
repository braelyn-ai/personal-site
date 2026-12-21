varying vec3 world, face, paint;
uniform sampler2D grain;
uniform float time;
uniform vec3 cue;

float noiseAt(vec2 x){return texture2D(grain,x/256.).r;}
void main(){
    vec2 uv=world.zy;
    float frame=abs(fract(uv.x*.5)-.5);
    float stain=noiseAt(uv*vec2(3.8,.24))*.44+noiseAt(uv*1.8)*.26+noiseAt(uv*17.)*.3;
    float run=noiseAt(uv*vec2(13.,.58));
    float dust=smoothstep(.44,.8,stain);
    float rim=pow(1.-abs(normalize(world-cameraPosition).x),3.);
    vec2 q=uv*vec2(9.,6.4);
    q.y+=noiseAt(vec2(floor(q.x),.5))*12.;
    vec2 bead=fract(q)-.5;
    float seed=noiseAt(floor(q)*7.1);
    float dew=step(.54,seed)*(1.-smoothstep(.01,.21,length(bead)));
    float sharp=1.-smoothstep(.7,4.1,fwidth(q.x)+fwidth(q.y));
    float drip=smoothstep(.86,.99,noiseAt(uv*vec2(19.,.5)+vec2(0.,time*.79)));
    float halo=dew*sharp*max(0.,-bead.y*7.)+drip*.52;
    float opacity=.076+dust*.29+run*run*.081+rim*.27+.15*smoothstep(.405,.495,frame);
    vec3 tint=vec3(.026,.034,.052)+cue*(.027+.17*rim);
    gl_FragColor=vec4(tint+halo*vec3(.19,.28,.46),min(.68,opacity+halo*.22));
}
