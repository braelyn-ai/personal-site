varying vec3 world, point, face, paint;
varying vec2 surface;
#ifdef SOLID
varying vec2 machinedUV;
#endif
uniform sampler2D grain, sunlight, atlas, contact, deck;
uniform sampler2D gate;
uniform mat4 toSun;
uniform float time, spin, lightSize, lock, height, fridgeLight, headlights, rpm;
uniform vec3 sunDirection;
uniform vec2 shelfGap, gauges;
const vec3 warmth=vec3(1.,.51,.19);
const vec3 skylight=vec3(.69,.85,1.04);
float noise2(vec2 uv){return texture2D(grain,uv/256.).r;}
float sq(float v){return v*v;}
float diffuse(vec3 n,vec3 l){return .15+.85*max(0.,dot(n,l));}
float pool(vec3 r,float w){return 1./(1.+dot(r,r)/(w*w));}
float softLight(vec3 r,vec3 n,float radius){
    float incidence=-dot(n,r)*inversesqrt(dot(r,r)+.06);
    return pool(r,radius)*(.19+.99*max(.0,incidence));
}
float rect(vec2 p,vec2 span){return 1.-smoothstep(-.05,.05,max(abs(p.x)-span.x,abs(p.y)-span.y));}

vec3 carpet(vec3 p) {
    // Two kilims share the weave and border, with different dyes.
    bool upper=p.y>2.;
    vec2 uv=upper?(p.xz+vec2(4.267,15.661))/vec2(1.6935,1.487)
                 :(p.xz+vec2(5.906,3.181))/vec2(1.997,1.948);
    if(upper) {
        vec3 charcoal=vec3(.063,.036,.053), madder=vec3(.331,.073,.054);
        vec3 sand=vec3(.518,.358,.232);
        float edge=max(abs(uv.x),abs(uv.y));
        float along=abs(uv.x)>abs(uv.y)?uv.y:uv.x;
        // The small paired lozenges at the foot continue up both sides.
        float diamond=abs(edge-.858)+abs(fract(along*6.5+.5)-.5)*.136;
        float aa=max(.002,fwidth(edge)*.67);
        vec2 tile=abs(fract(uv*vec2(2.,1.667)+.5)-.5);
        vec3 field=mix(sand,madder,.24+.46*(1.-smoothstep(.17,.24,tile.x+tile.y)));
        vec3 motif=mix(sand,madder,smoothstep(.014,.028,diamond));
        vec3 border=mix(motif,charcoal,smoothstep(.057-aa,.057+aa,diamond));
        vec3 col=mix(field,border,smoothstep(.745-aa,.745+aa,edge));
        col=mix(col,madder,smoothstep(.945-aa,.945+aa,edge));
        float band=min(min(abs(edge-.769),abs(edge-.937)),.984-edge);
        return mix(sand,col,smoothstep(.009-aa,.009+aa,band));
    }
    vec3 indigo=vec3(.024,.068,.071);
    vec3 dye=vec3(.51,.095,.032);
    vec3 yarn=vec3(.73,.567,.362);
    float edge=max(abs(uv.x),abs(uv.y));
    vec2 stitch=abs(fract(uv*vec2(2.25,2.25)+.5)-.5);
    float diamond=stitch.x+stitch.y;
    vec3 base=diamond<.32?indigo:dye;
    if(diamond<.11 || abs(diamond-.33)<.023 || abs(diamond-.83)<.041) base=yarn;
    if(edge>.817) {
        float u=max(abs(uv.x),abs(uv.y))==abs(uv.x)?uv.y:uv.x;
        base=(edge>.97 || edge<.833 || abs(edge-.937)<.009) ? yarn : indigo;
        if(abs(edge-.889)+abs(fract(u*10.)-.5)*.081<.039) base=dye*1.35;
    }
    return base;
}

float sunVisibility(vec3 n, float incidence){
    // PCF in the light's reference frame. Offset along the surface so
    // near-parallel faces and thin steel do not shadow themselves.
    vec3 at=(toSun*vec4(world+vec3(n.z,n.y,-n.x)*.14,1.)).xyz;
    if(min(at.x,at.y)<0. || max(at.x,at.y)>1. || incidence<=0.)return 0.;
    float depth=at.z-.0004;
    float total=0.;
    vec2 shift=vec2(.386,.579);
    for(int i=0;i<9;i++){
        vec2 uv=at.xy+shift*lightSize;
        total+=smoothstep(depth-.00032,depth+.00020,texture2D(sunlight,uv).r);
        shift=mat2(-.87,.79,-.79,-.87)*shift;
    }
    return total/9.;
}
vec3 sky(vec3 d){
    float horizon=1.-smoothstep(.0,.6,max(0.,d.y));
    return mix(vec3(.67,1.46,2.52),vec3(3.67,4.35,4.87),horizon)
        +vec3(8.5,6.54,4.0)*pow(max(0.,dot(d,sunDirection)),19.);
}

// Mirror the industrial window grids in polished metal and the floor.
vec3 windowLight(vec3 p,vec3 r,float rough){
    if((r.x<=0. && r.z>=0.) || p.z< -13.) return vec3(0.);
    float side=(9.4-p.x)/max(.001,r.x);
    vec3 a=p+r*side;
    float back=(13.+p.z)/max(.001,-r.z);
    vec3 b=p+r*back;
    bool right=r.x>0. && (r.z>=0. || side<back);
    vec2 uv=right ? vec2(a.z+13.,a.y) : b.xy+vec2(.77,0.);
    float span=right ? 13. : 10.21;
    float glow=rect(uv-vec2(span*.5,4.),vec2(span*.5,2.93));
    vec2 grid=abs(fract(uv/vec2(right?.724:.851,.75))-.5);
    float bar=smoothstep(.367,.493,max(grid.x,grid.y));
    float pillar=smoothstep(.413,.49,abs(fract(uv.x/(right?4.334:5.1))-.5));
    float frame=mix((1.-bar*.77)*(1.-pillar*.92),.78,smoothstep(.17,.61,rough));
    return skylight*glow*frame*(.69+max(0.,r.y)*1.6);
}

// Low-frequency reflection for chrome, curved body panels and glass.
// The roof trusses, wood mezzanine and concrete are below the brightness
// of the windows. The tight coat on the FC catches a second, sharper lobe.
vec3 shop(vec3 p,vec3 r){
    vec3 ceiling=p+r*max(0.,7.41-p.y)/max(r.y,.04);
    vec2 grid=abs(fract(ceiling.xz/vec2(2.33,4.33))-.5);
    float truss=smoothstep(.425,.49,max(grid.x,grid.y));
    vec3 ceilingTone=mix(vec3(.325,.283,.265),vec3(.07,.058,.052),truss);
    vec3 glow=vec3(.33,.282,.242)*(1.-smoothstep(-.47,-.08,r.y));
    glow+=vec3(.13,.135,.145)+vec3(.2,.14,.08)*smoothstep(.0,.075,r.y);
    return mix(glow,ceilingTone,smoothstep(.19,.42,r.y));
}

float tyreBlocks(vec3 p) {
    vec2 axles=mat2(.57352,-.81919,.81919,.57352)*(p.xz-vec2(2.26,-5.75));
    vec2 side=vec2(axles.y-(axles.y<0.?-1.243:1.212),p.y-height-.317);
    float across=abs(abs(axles.x)-.752);
    float turn=atan(side.x,side.y)*7.63944;
    float sipes=abs(fract(turn+across*(4.+91.*across))-.5);
    float grooves=abs(fract(across*27.7778)-.5);
    float profile=max(1.-smoothstep(.011,.082,sipes),1.-smoothstep(.029,.119,grooves));
    return profile*smoothstep(.293,.309,length(side))*smoothstep(.002,.012,across);
}

// Mirrored shield. The gold coating turns pale green at grazing
// incidence. Reflect the window bars and the trusses overhead.
vec3 visor(vec3 p,vec3 n,vec3 v){
    vec3 r=reflect(-v,n);
    float rim=1.-clamp(dot(n,v),0.,1.);
    vec3 metal=mix(vec3(.77,.332,.022),vec3(.95,.693,.086),smoothstep(-.34,.34,r.y));
    vec3 tint=mix(metal,vec3(.18,.79,.64),smoothstep(.28,.88,rim+.39*r.y));
    vec3 ceiling=p+r*max(0.,7.41-p.y)/max(r.y,.02);
    vec2 grid=abs(fract(ceiling.xz/vec2(2.33,4.33))-.5);
    float roof=1.-smoothstep(.431,.493,max(grid.x,grid.y));
    float value=.14+smoothstep(-.49,.42,r.y)*.43+smoothstep(-.22,.04,r.y)*.34;
    value*=1.-smoothstep(.19,.42,r.y)*(.74-.39*roof);
    // Break the band of amber along the horizon with the uprights
    // and dark lower bays opposite the bike.
    float bay=abs(fract(1.95*atan(r.x,r.z)+p.x*.22)-.5);
    float horizon=1.-smoothstep(.05,.34,abs(r.y+.04));
    value*=1.-horizon*(.17+.59*smoothstep(.34,.39,bay));
    value+=horizon*(1.-smoothstep(.012,.036,abs(bay-.316)))*.5;
    // A row of short clerestory lights should end at each column.
    float lamp=(1.-smoothstep(.012,.036,abs(r.y-.17)))*(1.-smoothstep(.258,.315,bay));
    value+=.65*lamp;
    vec3 panes=windowLight(p,r,.29);
    vec3 sun=vec3(3.,2.8,2.4)*pow(max(0.,dot(r,sunDirection)),165.);
    return tint*(value+1.49*panes)+.119*panes+sun+vec3(.01,.048,.069)*rim;
}

#ifdef CAMERA
varying vec3 localBody;
// At arm's length the grain needs to follow the object through a turn.
// The front elements also catch a dim, offset copy of the window grid
// in the coating on the inside of the glass.
vec3 cameraFinish(vec3 p,vec3 n,vec3 v,int kind) {
    float facing=clamp(dot(n,v),0.,1.);
    vec3 r=reflect(-v,n);
    vec3 cool=vec3(.78,.89,1.);
    vec3 warm=vec3(1.,.85,.68);
    vec3 panes=windowLight(p,r,.15);
    if(kind==17){
        vec3 ghost=windowLight(p,normalize(r+vec3(.36,-.18,.19)),.21);
        float fringe=pow(1.-facing,1.4);
        vec3 coat=mix(vec3(.115,.23,.36),vec3(.38,.115,.31),fringe);
        return paint*.46+coat*(.035+panes*.94+fringe*.45)+vec3(.14,.28,.16)*ghost*.58;
    }
    float ao=.21+.79*surface.y;
    float grainScale=kind==33 ? 1.85 : 5.2;
    vec2 leather=vec2(localBody.x+.56*localBody.z,localBody.y+.91*localBody.z);
    float grain=noise2(leather*grainScale)-.5;
    float bump=kind==33 ? .49 : .11;
    float key=diffuse(n,vec3(.62,.67,-.41));
    float fill=diffuse(n,vec3(-.72,.38,-.58));
    vec3 base=paint*(cool*(.3+.64*key)+warm*(.22+.26*fill))*(1.+grain*bump);
    float sheen=pow(max(0.,dot(r,vec3(.68,.57,-.46))),7.);
    float rim=pow(max(0.,dot(r,vec3(-.87,.46,.17))),13.);
    if(kind==1 || kind==2 || kind==37){
        // Brushed top plates catch a broad strip of skylight across the
        // satin silver. The little chrome parts reflect it more sharply.
        float brush=noise2(leather*vec2(.16,3.8))-.5;
        float strip=1.-smoothstep(.0,.28,abs(r.x+.085+.12*r.y));
        vec3 trim=shop(p,r)*.42+panes*.51+cool*.52*sheen+warm*.8*rim;
        trim+=cool*(.28*strip+.105*max(0.,n.y)+.11*pow(1.-facing,2.));
        if(kind==2) trim*=1.43;
        return ao*(base*.48+trim*sqrt(paint)*(1.+brush*.24));
    }
    float gloss=kind==8 ? .32 : kind==33 ? .60 : kind==29 ? 1.6 : 1.;
    vec3 spec=cool*(.006+.012*key+.106*sheen)+warm*(.008*fill+.15*rim);
    spec+=panes*.067+cool*.056*pow(1.-facing,2.);
    return ao*(base+spec*gloss*(1.+grain*bump*2.));
}
#endif

void main(){
    vec3 p=point;
    vec3 n=normalize(face)*(gl_FrontFacing?1.:-1.);
    vec3 delta=cameraPosition-world;
    vec3 v=normalize(vec3(-delta.z,delta.y,delta.x));
    float edge=pow(1.-clamp(dot(n,v),0.,1.),4.);
    int kind=int(floor(surface.x*64.));
    #ifdef CAMERA
        gl_FragColor=vec4(cameraFinish(p,n,v,kind),1.);
        return;
    #endif
    #ifdef EXTERIOR
        gl_FragColor=vec4(sky(-v),1.);
        return;
    #endif
    #ifdef OUTSIDE
        vec3 exterior=paint*(skylight*1.14+vec3(2.7,2.14,1.35)*max(0.,dot(n,sunDirection)));
        gl_FragColor=vec4(mix(exterior,sky(-v),smoothstep(4.,65.,length(p.xz))* .73),1.);
        return;
    #endif
    #ifdef GLASS
        if(kind==38){
            // Thin voile gets darker as the view passes through the folds.
            float graze=abs(dot(n,v));
            float thread=noise2(vec2((p.x+p.z)*373.,p.y*95.));
            float opacity=1.-exp(-.263/max(.18,graze));
            float sheen=.014+.018*abs(n.y)+.015*thread;
            gl_FragColor=vec4(paint*.52+vec3(.94,.77,.94)*sheen,opacity);
            return;
        }
        vec3 reflected=reflect(-v,n);
        vec3 glass=windowLight(p,reflected,.09);
        vec2 car=mat2(.57352,-.81919,.81919,.57352)*(p.xz-vec2(2.26,-5.75));
        if(abs(car.x)<.8 && abs(car.y)<2. && p.y-height<1.32){
            // Tint the laminated windshield. The rear hatch has a fine
            // heating grid. Stay clear looking out from the driver's seat.
            float hatch=1.-step(-.9,car.y);
            float outside=step(.02,dot(n,vec3(0.,1.,0.)));
            float trace=abs(fract(car.y*21.)-.5);
            float line=hatch*(1.-smoothstep(.007,.017+fwidth(car.y)*9.,trace));
            float tint=.108+.19*hatch+.35*edge;
            glass=glass*.85+paint*.26+shop(p,reflected)*(.44+.26*hatch);
            gl_FragColor=vec4(mix(glass,vec3(.113,.071,.047),line*.54),
                              mix(.067,tint+line*.168+glass.b*.09,outside));
        }else{
            gl_FragColor=vec4(paint*.48+glass,.061+.3*edge+glass.b*.045);
        }
        return;
    #endif
    #ifdef SOLID
        if(kind==23){
            gl_FragColor=vec4(visor(p,n,v),1.);
            return;
        }
    #endif
    vec3 col=paint;
    float ao=clamp(surface.y,.12,1.);
    if(kind==4 || kind==16 || kind==20){
        if(p.y<.021 && n.y>.91){
            vec2 uv=vec2(.5+p.x/19.,-p.z/19.);
            ao=texture2D(contact,uv,.75).r;
            if(height<.9){
                vec2 car=abs(mat2(.57352,-.81919,.81919,.57352)*(p.xz-vec2(2.26,-5.75)));
                vec2 wheel=(car-vec2(.77,1.228))*vec2(6.7,5.3);
                float tyre=exp(-dot(wheel,wheel));
                float sill=rect(car,vec2(.887,2.1));
                ao*=1.-(tyre*.61+sill*.285)*(1.-smoothstep(.0,.91,height));
            }
        }
    }
    #ifdef PRINT
        vec4 mark=texture2D(atlas,surface);
        if(mark.a<.39)discard;
        col*=mark.rgb;
        #ifndef DETAIL
        // The small return sign has a diffuser lit from behind.
        if(surface.x<.18 && surface.y>.604 && surface.y<.6667) {
            gl_FragColor=vec4(col*2.7,1.);
            return;
        }
        #endif
        ao=1.; kind=0;
        #ifdef DETAIL
        // Below the fridge labels the atlas mostly holds paintwork.
        if(surface.y>.18 && surface.y<.854) kind=7;
        if(surface.y>.858){
            // The ink is printed into the skin. The terminal is backlit.
            if(surface.x>.135 && surface.x<.612) {
                kind=34;
                col=mark.rgb;
                ao=paint.r;
            }
            if(surface.x>.729 && surface.x<.888) {
                gl_FragColor=vec4(col*1.12,1.);
                return;
            }
        }
        // LCDs behind the bike visors. Let the bezels catch the skylight
        // while keeping the speed and gear legible from the seated angle.
        if(surface.y>.607 && surface.y<.683 && surface.x>.265 && surface.x<.511) {
            gl_FragColor=vec4(col*.91,1.);
            return;
        }
        if(surface.y>.6045 && surface.y<.75 && surface.x>.52) {
            // Match the dial centres and ticks in details.ts. All three
            // needles move over the same immutable texture.
            vec2 cluster=surface*2048.-vec2(1068.,1244.);
            float aa=clamp(.42*length(fwidth(cluster)),.81,3.8);
            vec2 dial=cluster-vec2(350.,131.);
            bool tach=dot(dial,dial)<10609.;
            bool oil=cluster.y<133.;
            vec2 smallDial=cluster-vec2(70.,oil?80.:186.);
            if(tach || dot(smallDial,smallDial)<2401.) {
                // Both small dials pivot to the right of centre, pointing
                // towards ticks arranged along the opposite edge.
                float a=tach?-2.29+4.58*rpm/9000.:2.*(oil?gauges.x:gauges.y)-1.;
                vec2 pivot=vec2(24.,2.);
                vec2 hand=tach?dial:smallDial-pivot;
                vec2 reach=tach?vec2(sin(a),-cos(a))*96.:-44.*vec2(cos(a),sin(a))-pivot;
                float span=length(reach);
                vec2 dir=reach/span;
                float along=dot(hand,dir);
                float across=dot(hand,vec2(dir.y,-dir.x));
                float edge=abs(across)-3.4+2.35*along/span;
                float blade=1.-smoothstep(-aa,aa,max(edge,max(-4.-along,along-span)));
                float shadow=max(abs(across+2.)-3.1+2.*along/span,max(-4.-along,along-span));
                col*=.6+.4*smoothstep(-aa-1.,aa+1.,shadow);
                // Light the last thousand on the dial with the piezo buzzer.
                if (tach && rpm>=8000.) {
                    float arc=smoothstep(61.,97.,length(dial)) * smoothstep(.65,.91,dial.x/103.);
                    col+=vec3(.44,.033,.005)*arc*(.43+.57*smoothstep(-3.,29.,dial.y));
                }
                col=mix(col,tach && rpm>=8000.?vec3(1.48,.33,.09):vec3(1.,.79,.54),blade);
                float r=length(hand);
                col=mix(col,vec3(.025,.025,.03),1.-smoothstep(9.-aa,9.+aa,r));
                col=mix(col,vec3(.28,.26,.24)*(.94-.063*hand.y),1.-smoothstep(6.6-aa,6.6+aa,r));
            }
            gl_FragColor=vec4(col*.76,1.);
            return;
        }
        #endif
    #endif
    vec2 uv=abs(n.y)>.68?p.xz:(abs(n.x)>.68?p.zy:p.xy);
    #ifdef SOLID
    if(kind==43)uv=machinedUV;
    #endif
    float detail=noise2(uv*282.);
    float fine=noise2(uv*62.);
    float medium=noise2(uv*9.);
    float cloud=noise2(uv*1.35);
    float patina=detail*.26+fine*.27+medium*.28+cloud*.19;
    float rough=.64;
    float reflectivity=.032;
    float metal=0.;
    if(kind==1||kind==2){
        metal=kind==1?.41:.87;
        rough=kind==1?.38:.153;
        reflectivity=kind==1?.18:.61;
        col*=.89+.19*patina;
    }else if(kind==43 || kind==44){
        // The rotor retains a thin film of oil. On the rough housing it
        // collects in pits and along the edges of the coolant passages.
        float grit=noise2(uv*975.);
        float wet=smoothstep(.27,.76,.44*fine+.36*detail+.20*medium);
        bool machined=kind==43;
        float film=machined ? .80+.19*wet : wet*wet*.87;
        col*=mix(vec3(.74,.72,.69),vec3(.45,.32,.145),film);
        col*=.56+.57*grit+.29*detail;
        rough=mix(.56,.115,film);
        metal=machined?.80:.55;
        reflectivity=.115+.32*film;
        n=normalize(n+vec3(detail-.5,grit-.5,fine-.5)*mix(.18,.024,film));
    }else if(kind==37){
        // Brushed titanium. Long soft reflections wrap the silencer,
        // with a finer band where the floor meets the right windows.
        metal=.67;
        rough=.32;
        reflectivity=.27;
        float brush=noise2(vec2(p.y*1027.-p.z*487.,p.x*63.));
        col*=.89+.16*brush+.08*detail;
    }else if(kind==3){
        if(abs(p.y-1.411)<.001 && p.z>-.226 && abs(p.x+4.505)<.624){
            vec2 shelf=vec2(p.x+5.125,-p.z-.009);
            float contactShade=texture2D(contact,(vec2(.4,8.)+shelf*13.)/19.,.5).g;
            // Fade only the footprint of the camera that has been picked up.
            float empty=shelfGap.y*(1.-smoothstep(.059,.086,abs(p.x-shelfGap.x)));
            ao=mix(contactShade,.93,empty);
        }
        vec2 grainDir=abs(n.y)>.7?uv:uv.yx;
        float fibres=noise2(grainDir*vec2(4.,128.)+medium*1.7);
        float rings=.5+.5*sin(grainDir.y*110.+3.*noise2(grainDir*vec2(.84,7.))+.4*fibres);
        col*=.6+.29*fibres+.18*rings+.3*patina;
        rough=.45;
    }else if(kind==4){
        vec2 cell=abs(fract(uv/2.75)-.5);
        float seam=smoothstep(.498,.4998,max(cell.x,cell.y));
        float aggregate=smoothstep(.76,.97,detail*.45+fine*.55);
        float stain=noise2(uv*2.35)*.32+patina*.5+noise2(uv*16.)*.18;
        col*=(.55+.81*stain+aggregate*.19)*(1.-.39*seam);
        rough=.36+.23*cloud;
        reflectivity=.10;
    }else if(kind==5 || kind==22){
        if(abs(p.z+.003)<.004 && abs(p.x+4.505)<.94 && p.y>.87 && p.y<2.05) {
            vec2 masonry=vec2(p.x+5.455,2.06-p.y);
            ao*=texture2D(contact,(vec2(9.2,11.3)+masonry*5.)/19.,.5).g;
        }
        vec2 brick=uv*vec2(3.61,11.31);
        brick.x+=step(.5,fract(brick.y*.5))*.5;
        float fired=noise2(floor(brick)*4.41);
        vec2 edgeDist=(.5-abs(fract(brick)))*vec2(2.9,1.);
        float joint=1.-smoothstep(.025,.079,min(edgeDist.x,edgeDist.y)+.04*fine);
        col*=mix(vec3(.66,.38,.26)*(.54+fired*.66+patina*.35),vec3(.85),joint);
        float wash=smoothstep(.22,.6,medium*.18+patina*.17+cloud*.35+.34*noise2(uv*.5));
        col=mix(col,paint*(.64+.66*patina),wash*.86);
        if(kind==22 && p.z<0.){
            // The aerosol shares the wall's lighting and mortar. Thin
            // paint catches on the high spots, leaving brick in the pits.
            vec2 wall=vec2(4.99-p.x,p.y-3.1)/vec2(6.72,4.48)+.5;
            vec4 spray=texture2D(gate,wall);
            float wear=smoothstep(.71,.95,medium*.36+fine*.41+detail*.23);
            vec3 pigment=spray.rgb*(.72+.38*patina+.14*fired)*(1.-.29*joint);
            col=mix(col,pigment,spray.a*(.984-.72*wear-.13*joint));
        }
    }else if(kind==6){
        col*=.7+.51*patina+.11*cloud;
        rough=.87;
    }else if(kind==7){
        rough=.126;
        reflectivity=.18;
    }else if(kind==39){
        // Moulded enduro plastics soften the individual window bars.
        rough=.41;
        reflectivity=.087;
        col*=.981+.038*detail;
    }else if(kind==28){
        rough=.116;
        reflectivity=.125;
        float facing=clamp(dot(n,v),0.,1.);
        float pearl=pow(1.-facing,1.3);
        col*=mix(vec3(.933,.894,.826),vec3(1.047,1.105,1.212),pearl);
        col*=.98+.042*detail;
    }else if(kind==29){
        col*=.81+.22*fine;
        rough=.18;
        reflectivity=.069;
    }else if(kind==30){
        gl_FragColor=vec4(col*(.14+headlights*1.15)+.15*windowLight(p,reflect(-v,n),.065),1.);
        return;
    }else if(kind==31){
        col*=(.86+.25*fine)*(1.-.78*tyreBlocks(p));
        rough=.68;
    }else if(kind==32){
        // Woven twill under clear resin. Attenuate the weave at distance.
        vec2 thread=vec2(uv.x+uv.y,uv.x-uv.y)*155.;
        float fade=1.-smoothstep(.27,1.4,length(fwidth(thread)));
        vec2 warp=fract(thread);
        float over=step(2.,mod(floor(thread.x)+floor(thread.y),4.));
        float twill=sin(3.141593*mix(warp.x,warp.y,over));
        col*=.74+fade*((1.5*over-.63)*twill-.17);
        rough=.23;
        reflectivity=.078+fade*twill*over*.043;
    }else if(kind==42){
        // Two angular coordinates around the leather and the wheel.
        // Fade the tiny perforations when a pixel spans a full row.
        vec2 car=mat2(.57352,-.81919,.81919,.57352)*(p.xz-vec2(2.26,-5.75))-vec2(.369,-.072);
        vec2 yz=mat2(.867819,-.49688,.49688,.867819)*vec2(p.y-height-.836,car.y);
        float u=atan(yz.x,abs(car.x)), w=atan(yz.y,length(vec2(car.x,yz.x))-.164);
        vec2 holes=vec2(u*44.,w*5.);
        float fade=1.-smoothstep(.42,1.2,max(fwidth(holes.x),fwidth(holes.y)));
        holes.x+=.5*mod(floor(holes.y),2.);
        float d=length(fract(holes)-.5);
        col*=(.73+.47*detail+.13*fine)*(1.-.88*fade*(1.-smoothstep(.12,.25,d)));
        rough=.49-.12*detail;
        reflectivity=.082;
    }else if(kind==33){
        col*=.75+.42*detail+.146*fine;
        col+=edge*.023;
        rough=.51;
        reflectivity=.068;
    }else if(kind==8){
        rough=.62;
        col*=.9+.2*fine;
    }else if(kind==34){
        col*=.972+.056*detail;
        reflectivity=.034;
        rough=.68;
        ao=mix(.53,1.,ao);
    }else if(kind==35){
        col*=.82+.24*detail+.12*medium;
        col+=edge*vec3(.044,.018,.012);
        rough=.53;
        reflectivity=.039;
    }else if(kind==36){
        float ribs=cos(1210.*(p.z+.025*sin(35.*p.y)));
        col*=.9+.16*detail+.21*ribs*(1.-smoothstep(.001,.005,fwidth(p.z)));
        rough=.9;
    }else if(kind==9){
        col*=.64+.57*detail+.13*medium;
        if(p.y>3.5 && p.z< -13.1) {
            col*=.88+.12*abs(n.y)+.1*cloud;
            col+=vec3(.076,.056,.054)*edge;
        }
        col+=edge*.023;
        rough=.96;
    }else if(kind==10){
        col*=.57+.7*patina+.25*max(0.,n.y);
        rough=.42;
        reflectivity=.087;
    }else if(kind==45){
        // A red bulb behind six pairs of pebbled glass panels. Light
        // falls away into both narrow ends and the recessed edges.
        vec3 bulb=p-vec3(-3.88,5.913,-14.36);
        vec2 pane=vec2(dot(bulb.xz,vec2(n.z,-n.x)),bulb.y);
        float glass=noise2(pane*516.)*.54+noise2(pane*114.)*.46;
        float hot=pool(bulb*vec3(.69,1.,.69),.132);
        float rim=smoothstep(.018,.06,abs(pane.x)+.094*abs(pane.y));
        vec3 light=mix(col*.085,vec3(3.15,.137,.063),hot*hot+.06);
        gl_FragColor=vec4(light*(.33+1.33*glass)*(1.-.53*rim)*(.64+.36*ao)+.058*edge,1.);
        return;
    }else if(kind==11 || kind==12 || kind==15){
        float power=kind==11?2.45:(kind==12?4.7:1.35);
        gl_FragColor=vec4(col*power,1.);
        return;
    }else if(kind==40){
        vec2 plate=vec2(-p.z-2.977,p.x+8.884);
        col=texture2D(deck,plate/vec2(.452,.352)+.5).rgb;
        rough=.46; reflectivity=.067;
    }else if(kind==41){
        vec2 rim=vec2(-p.z-2.931,p.x+8.884);
        float row=(p.y-.839)/.00325;
        float marks=(143.+7.*floor(row))*.159154943;
        float phase=(atan(rim.y,rim.x)+spin)*marks;
        // Measure the pixel footprint before the angle seam and row steps.
        float span=max(fwidth(row),length(fwidth(rim))*marks/max(.001,length(rim)));
        float dotSize=length((fract(vec2(phase,row))-.5)*vec2(1.7,1.));
        float fleck=mix(1.-smoothstep(.19,.42,dotSize),.18,smoothstep(.35,1.,span));
        col=vec3(.012+fleck*.55);
        col+=vec3(.83,.03,.008)*fleck*exp(-25.*length(rim-vec2(-.153,.104)));
        rough=.33; reflectivity=.12;
    }else if(kind==13){
        vec2 radial=p.xz-vec2(-8.884,-2.931);
        float rad=length(radial);
        float phase=rad*1717.;
        float groove=.5+.5*cos(phase)*(1.-smoothstep(1.5,3.2,fwidth(phase)));
        // Concentric grooves reflect the windows along two opposite radii.
        // Only the slight variation in the pressing turns with the label.
        vec2 spoke=radial/max(rad,.001);
        vec2 light=v.xz+sunDirection.xz;
        float alignment=dot(spoke,light)/max(.08,length(light));
        float pressing=dot(spoke,vec2(cos(spin),-sin(spin)));
        float sheen=pow(alignment*alignment,5.)*(.89+.11*pressing);
        col+=vec3(.039,.052,.066)*sheen*(.45+.55*groove);
        rough=.2; reflectivity=.17;
    }else if(kind==16){
        vec2 line=abs(fract(uv*3.)-.5);
        col*=.82+.31*patina-.44*smoothstep(.485,.5,max(line.x,line.y));
        rough=.28;
    }else if(kind==17){
        rough=.078;
        reflectivity=.32;
    }else if(kind==18){
        float stone=smoothstep(.71,.81,detail*.2+fine*.8);
        col*=.84+.27*patina-stone*vec3(.26,.36,.41);
        rough=.29;
        reflectivity=.109;
    }else if(kind==19){
        vec2 tile=uv*vec2(12.,4.7);
        float pigment=noise2(floor(tile)*7.137);
        float glaze=.66+.46*pigment+.27*patina;
        vec2 grout=(.5-abs(fract(tile)-.5))*vec2(1.,2.55);
        col=mix(col*glaze,vec3(.68,.59,.48),1.-smoothstep(.006,.029,min(grout.x,grout.y)));
        rough=.16;
        reflectivity=.16;
    }else if(kind==20){
        col=carpet(p)*(.57+.59*detail+.28*medium);
        rough=.98;
    }else if(kind==21){
        vec2 dotUV=fract(uv*28.)-.5;
        col*=.22+.78*smoothstep(.068,.161,length(dotUV));
        rough=.55;
        reflectivity=.082;
    }

    float rise=smoothstep(-13.1,-12.1,p.z);
    float openSpace=mix(.47,1.,rise);
    float right=exp(-max(0.,9.4-p.x)*.133);
    float north=exp(-max(0.,p.z+13.)*.18)*smoothstep(-2.,3.,p.x);
    float shade=clamp(.65+.35*n.y,.26,1.);
    vec3 ambient=skylight*(.26+.54*right*diffuse(n,vec3(.83,.56,.0))+.72*north*diffuse(n,vec3(.0,.4,-.92)))*openSpace*shade;
    ambient+=vec3(.345,.245,.178)*(.52+.3*n.y+.20*right)*(.75+.25*openSpace);
    ambient+=warmth*.68*pool(p-vec3(-4.9,2.49,-15.86),2.6);
    if(p.z < -13.1 && p.y<3.3) {
        vec3 counter=p-vec3(-4.55,1.63,-17.53);
        ambient+=warmth*1.06*pool(counter*vec3(.12,1.,1.),.62);
        vec3 island=p-vec3(-4.495,1.97,-15.35);
        ambient+=warmth*1.31*pool(island*vec3(.44,.81,1.),.78);
        vec3 fridge=p-vec3(-1.419,1.081,-17.29);
        ambient+=fridgeLight*vec3(1.37,1.48,1.57)*pool(fridge*vec3(1.28,.46,1.),.7);
    }
    ambient+=warmth*.36*pool(p-vec3(-8.14,2.12,-4.),1.81);
    ambient+=warmth*.86*pool(p-vec3(-5.62,1.51,-1.702),1.01);
    vec3 bench=p-vec3(6.13,2.18,-12.49);
    ambient+=vec3(.94,.73,.47)*pool(bench*vec3(.32,1.,1.4),.79);
    if(p.z < -13.08 && p.y>3.5 && p.x<-.8) {
        // Red lantern, soft bounce from the pastel plaster and
        // a cooler strip of daylight through the recessed rear window.
        vec3 pendant=p-vec3(-3.88,5.913,-14.36);
        ambient+=vec3(.35,.312,.322)*(.75+.19*n.y);
        ambient+=vec3(1.93,.185,.092)*softLight(pendant,n,1.48);
        vec3 shadeLight=p-vec3(-5.841,4.313,-17.208);
        ambient+=vec3(1.61,.841,.392)*softLight(shadeLight,n,.693);
        vec3 sill=p-vec3(-1.851,5.176,-17.968);
        ambient+=vec3(.76,.882,1.096)*softLight(sill,n,1.73);
        ambient+=vec3(1.84,1.27,.85)*softLight(p-vec3(-1.64,4.983,-15.03),n,.92);
        ambient+=vec3(.87,.86,.98)*softLight(p-vec3(-7.363,5.139,-17.644),n,1.19);
        // Light from the landing grazes the folds. Let the back of the
        // alcove fall into shadow behind the rail and under the shelf.
        if(p.x < -7.5) {
            vec3 opening=p-vec3(-6.43,5.53,-12.97);
            ambient+=vec3(.78,.76,.81)*softLight(opening,n,2.1);
            ao*=.69+.31*smoothstep(-9.28,-8.49,p.x);
        }
        // The same texture holds the upstairs bake in green. Only the
        // floor and walls need the higher resolution between vertices.
        if(p.y<3.56 && n.y>.9 && (kind==3 || kind==20)) {
            ao=texture2D(contact,vec2(9.5+p.x,-p.z)/19.,.5).g;
        }else if(kind==6) {
            float h=p.y-3.52;
            if(abs(p.x+9.29)<.005) ao=texture2D(contact,vec2(-p.z-3.,.3+h)/19.,.75).g;
            if(abs(p.x+.916)<.005) ao=texture2D(contact,vec2(28.+p.z,4.3+h)/19.,.75).g;
            if(abs(p.z+17.893)<.005) ao=texture2D(contact,vec2(9.5+p.x,.3+h)/19.,.75).g;
            if(abs(p.z+15.8995)<.005) ao=texture2D(contact,vec2(9.5+p.x,4.3+h)/19.,.75).g;
        }
    }
    ambient+=warmth*.21*pool(p-vec3(-8.86,3.54,-8.6),2.95);
    vec3 artwork=p-vec3(-9.17,3.83,-7.72);
    float pictureLight=(.76+.24*max(0.,n.x))*smoothstep(-.16,.11,-artwork.y);
    ambient+=vec3(.98,.86,.63)*pictureLight*pool(artwork*vec3(3.,.57,1.15),.62);
    ambient+=lock*vec3(8.,.14,.033)*pool(p-vec3(-7.872,4.694,-12.646),.133);
    float incidence=dot(n,sunDirection);
    float sun=sunVisibility(n,incidence);
    vec3 direct=vec3(4.35,3.33,2.29)*sun*max(0.,incidence);
    if(kind==34||kind==35||kind==36){
        // Warm bounce from the low reading light and cool fill from the laptop.
        ambient+=vec3(.48,.32,.227)*(.41+.59*max(0.,dot(n,vec3(-.34,.42,.84))));
        ambient+=vec3(.29,.41,.62)*pool(p-vec3(-5.434,.8,-3.14),.45)*max(0.,.31-n.x);
        if(kind==34) direct+=vec3(.7,.369,.239)*sun*max(0.,.46-abs(incidence));
    }
    if(kind==10 && incidence<0.)direct+=vec3(2.15,1.77,.67)*sunVisibility(-n,-incidence)*(-incidence);
    vec3 r=reflect(-v,n);
    float fresnel=reflectivity+(1.-reflectivity)*edge*.74;
    vec3 spec=windowLight(p,r,rough)*(1.-rough)*fresnel;
    if(kind==37){
        float broad=exp(-4.3*abs(r.y-.51))+.73*exp(-9.*abs(r.y+.65));
        spec+=vec3(.97,.89,.82)*(broad*.49+.2*max(0.,r.y))+.16*shop(p,r);
    }
    if(kind==28 || kind==2 || kind==29 || kind==32){
        spec+=shop(p,r)*fresnel*(kind==29 ? .33 : .91);
        if(kind==28){
            float flake=pow(max(0.,dot(r,sunDirection)),19.);
            spec+=sun*vec3(.67,.575,.452)*flake*(.61+.82*detail);
            spec+=sun*vec3(3.2,2.52,1.94)*pow(max(0.,dot(r,sunDirection)),333.);
        }
    }
    vec3 halfVector=normalize(v+sunDirection);
    float lobe=pow(max(0.,dot(n,halfVector)),mix(194.,8.,rough));
    spec+=direct*lobe*fresnel*(2.5-rough);
    spec+=skylight*(.009+fresnel*.108)*(1.-rough)*(.68+.32*r.y);
    if(kind==43){
        // Warm oil in the recesses, narrow vertical reflections on the journals.
        vec2 wall=r.xz/max(length(r.xz),.01);
        float glint=pow(max(0.,dot(wall,vec2(-.76,.65))),26.);
        glint+=.63*pow(max(0.,dot(wall,vec2(.15,.988))),78.);
        spec=spec*vec3(.54,.36,.19)+.21*fresnel*vec3(1.,.51,.18);
        spec+=glint*(1.-abs(n.y))*vec3(.82,.61,.41);
    }
    vec3 lit=col*(ambient*ao+direct*mix(.62,1.,ao))*(1.-metal*.4)+spec*ao*mix(vec3(1.),col,metal*.62);
    gl_FragColor=vec4(max(vec3(.001),lit),1.);
}
