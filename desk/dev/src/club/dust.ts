import * as THREE from 'three'

// One point cloud for the dust caught in the moving lights. Drift is analytic,
// so its cost is independent of the frame interval and there is no CPU upload.
export function dust(time: THREE.IUniform, cue: THREE.IUniform) {
    const points = new Float32Array(3600 * 3)
    let seed = 2605
    function random() {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
        return seed / 4294967296
    }
    for (let i = 0; i < points.length; i += 3) {
        points[i] = random() * 88 - 44
        points[i + 1] = random() * 45 - 25
        points[i + 2] = random() * 89 + 12
    }
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(points, 3))
    const material = new THREE.ShaderMaterial({
        uniforms: { time, cue },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: `
            uniform float time;
            uniform vec3 cue;
            varying vec3 tint;
            void main() {
                float t = time*.25+position.x*5.;
                vec3 p = position + vec3(sin(t),.67*cos(t*1.41),sin(.8*t));
                vec4 view = viewMatrix*vec4(p,1.);
                float depth = -view.z;
                gl_Position = projectionMatrix*view;
                gl_PointSize = clamp(27./max(1.,depth),1.,4.);
                float row = clamp(floor((p.z-37.)/24.+.5), 0., 2.);
                float pan = cos(time*.44+row*.88);
                float drop = max(0.,13.3-p.y);
                float gap = max(.01,12.-drop*(.23+.085*pan));
                float sx = p.x-drop*.34*sin(time*.59+row*2.35);
                vec2 d = vec2(sx-gap*clamp(floor(sx/gap+.5),-2.,2.),p.z-49.-row*24.-drop*(.31*pan-.18));
                float shaft = 1.-smoothstep(0., 3.2, length(d));
                float flicker = .45+.55*sin(t*4.);
                float fade = smoothstep(2.,7.,depth)*(1.-smoothstep(24.,59.,depth));
                tint = (cue*(.035+1.5*shaft)+vec3(.025,.025,.038))*fade*flicker*flicker;
            }
        `,
        fragmentShader: `
            varying vec3 tint;
            void main() {
                float alpha = 1.-smoothstep(.06,.5,length(gl_PointCoord-.5));
                gl_FragColor = vec4(tint,alpha);
            }
        `,
    })
    return new THREE.Points(geometry, material)
}
