import * as T from 'three'

// Framed like the site's original k2.gif. Build each ring from four strips
// so the cost depends on the rim, not dozens of full-screen layers.
export function tunnel(uniforms: Record<string,T.IUniform>) {
    const shape = new T.InstancedBufferGeometry()
    const vertices: number[] = [], indices: number[] = []
    const corners = [[1,1],[-1,1],[-1,-1],[1,-1],[1,1]]
    for (let i=0; i<5; i++) {
        const [x,y] = corners[i]
        vertices.push(x,y,0,x,y,1)
        const a = i*2
        if (i<4) indices.push(a,a+1,a+2,a+2,a+1,a+3)
    }
    shape.setIndex(indices)
    shape.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    shape.instanceCount = 64
    const material = new T.ShaderMaterial({
        uniforms, transparent:true, depthWrite:false, depthTest:false, side:T.DoubleSide,
        blending:T.AdditiveBlending, forceSinglePass:true,
        vertexShader:`
            uniform float time, pulse;
            uniform vec3 steer;
            varying float side, opacity, depth;
            varying vec2 coord;
            void main(){
                float t=time-3.63;
                float age=t*.98+.64*sin(t*.71)+steer.z*.49;
                float index=mod(float(gl_InstanceID)-age*3.4,64.);
                float distance=1.44+index*(.43+.021*index);
                float offset=distance*.066;
                float twist=smoothstep(.04,4.,t);
                float turn=twist*(sin(1.11*offset-.69*t)*.46+offset*.71)+.14*sin(t*.58);
                vec2 ring=position.xy*(vec2(2.56,1.81)+vec2(1.)*(position.z-.5)*.24);
                ring=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*ring;
                ring+=twist*offset*vec2(sin(offset*.86-.69*t)*1.3,cos(offset-.6*t))*.65;
                ring-=steer.xy*(.51+.055*distance);
                float departure=1.-smoothstep(3.,6.5,t);
                float returnTrip=smoothstep(10.,13.4,t);
                ring*=1.+twist*.09*sin(index*.88+.35*t)+.019*pulse+3.1*returnTrip;
                opacity=smoothstep(.0,1.07,t)*(1.-smoothstep(13.6,15.25,t));
                opacity*=smoothstep(0.,2.,index)*(1.-smoothstep(37.,62.,index));
                opacity*=.029+.85*departure+.61*returnTrip;
                coord=position.xy;
                side=position.z;
                depth=index;
                gl_Position=projectionMatrix*vec4(ring,-distance,1.);
            }`,
        fragmentShader:`
            uniform float time;
            varying float side, opacity, depth;
            varying vec2 coord;
            void main(){
                float x=min(abs(coord.x),abs(coord.y));
                float a=cos(3.14159265*mix(29.,41.,step(abs(coord.y),abs(coord.x)))*x);
                float marks=smoothstep(-.03,.03,a);
                marks=mix(marks,.34,smoothstep(.15,.55,fwidth(x)*32.));
                float h=abs(side-.5);
                float rim=1.-smoothstep(.0,.48,h);
                float outer=1.-smoothstep(.0,.065,abs(h-.435));
                float edge=pow(1.-x,2.);
                vec3 ink=mix(vec3(.26,1.,.79),vec3(.69,.65,1.),smoothstep(3.9,8.4,time));
                ink=mix(ink,vec3(1.,.18,.076),smoothstep(10.,15.4,time));
                float light=.54*rim*rim+.26*outer+.38*marks*rim+.081*edge;
                gl_FragColor=vec4(ink*opacity*light/(1.+depth*.057),1.);
            }`,
    })
    const frames = new T.Mesh(shape,material)
    frames.frustumCulled = false
    return frames
}
