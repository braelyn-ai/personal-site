import * as THREE from 'three'

// One point cloud for the dust caught in the moving lights. Drift is analytic,
// so its cost is independent of the frame interval and there is no CPU upload.
export function dust(uniforms: Record<string, THREE.IUniform>, beams: string) {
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
        uniforms,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: beams + `
            uniform float time;
            varying vec3 tint;
            void main() {
                float t = time*.25+position.x*5.;
                vec3 p = position + vec3(sin(t),.67*cos(t*1.41),sin(.8*t));
                vec4 view = viewMatrix*vec4(p,1.);
                float depth = -view.z;
                gl_Position = projectionMatrix*view;
                gl_PointSize = clamp(27./max(1.,depth),1.,4.);
                vec3 shaft = lightAt(p,vec3(0.,1.,0.));
                float flicker = .45+.55*sin(t*4.);
                float fade = smoothstep(2.,7.,depth)*(1.-smoothstep(24.,59.,depth));
                tint = (2.7*shaft+vec3(.009,.009,.012))*fade*flicker*flicker;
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
