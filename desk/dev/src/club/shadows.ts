import { DataTexture, LinearFilter, Vector3, type Matrix4 } from 'three'
import { joints } from './choreography'
import type { clubRig } from './rig'

type Heads = ReturnType<typeof clubRig>['heads']
const size = 72
const half = size / 2

// Each lamp gets one channel of a single depth texture. Project a chain
// of small spheres along the posed bones, so even a raised wrist can break
// the shaft without four extra draws of every skinned crowd mesh.
const volumes = [
    [0,0,7.36,0,1.26], [1,0,8.92,0,1.18], [1,0,10.48,0,1.43], [2,0,12.95,0,.98],
]
for (const side of [-1,1]) {
    const k = side < 0 ? 3 : 9
    for (let j=0; j<3; j++) {
        volumes.push([k,side*.88,6.51-j*1.04,.1,.76], [k+1,side,3.54-j*1.12,.03,.64])
        volumes.push([k+3,side*1.7,10.87-j*.98,.12,.63], [k+4,side*1.94,8.37-j*.87,.26,.45])
    }
    volumes.push([k+5,side*2,5.97,.41,.42])
}

export function crowdShadows(heads: Heads) {
    const depths = new Uint8Array(size*size*4).fill(255)
    const texture = new DataTexture(depths,size,size)
    texture.magFilter = texture.minFilter = LinearFilter
    texture.needsUpdate = true
    const basis = heads.map(() => ({ u:new Vector3(), v:new Vector3() }))
    const point = new Vector3(), ray = new Vector3()
    let last = -Infinity
    function begin(now: number) {
        if (now >= last && now-last < 1/30) return false
        last = now
        depths.fill(255)
        for (let i=0; i<heads.length; i++) {
            const { aim } = heads[i]
            const { u,v } = basis[i]
            u.set(-aim.y,aim.x,0).normalize()
            v.crossVectors(aim,u)
        }
        return true
    }
    function affects(x: number, z: number, y = -19) {
        let mask = 0
        for (let i=0; i<heads.length; i++) {
            const { aim, source } = heads[i]
            ray.set(x-source.x,y-source.y,z-source.z)
            const d = ray.dot(aim)
            if (ray.lengthSq()-d*d < (10+d*source.w)**2) mask |= 1<<i
        }
        return mask
    }
    function project(i: number, radius: number) {
        const { aim, source } = heads[i]
        const { u,v } = basis[i]
        ray.set(point.x-source.x,point.y-source.y,point.z-source.z)
        const h = ray.dot(aim)
        if (h<=0) return
        const scale = half/(.16*h)
        const x = half-.5+ray.dot(u)*scale, y = half-.5+ray.dot(v)*scale
        const r = radius*scale
        if (x < -r || x >= size+r || y < -r || y >= size+r) return
        const near = Math.min(255,Math.round((h-radius*.65)*3))
        const xmax = Math.min(size-1,x+r), ymax = Math.min(size-1,y+r)
        for (let b=Math.max(0,Math.ceil(y-r)); b<=ymax; b++) {
            const width = r*r-(b-y)*(b-y)
            for (let a=Math.max(0,Math.ceil(x-r)); a<=xmax; a++) {
                if ((a-x)*(a-x)>width) continue
                const pixel = 4*(a+b*size)+i
                if (depths[pixel]>near) depths[pixel]=near
            }
        }
    }
    function cast(mask: number, model: Matrix4, poses: Float32Array, row: number) {
        for (const volume of volumes) {
            const [bone,x,y,z,r] = volume
            const a = (row*joints.length+bone)*12
            point.set(
                x*poses[a]+y*poses[a+1]+z*poses[a+2]+poses[a+3],
                x*poses[a+4]+y*poses[a+5]+z*poses[a+6]+poses[a+7],
                x*poses[a+8]+y*poses[a+9]+z*poses[a+10]+poses[a+11],
            ).applyMatrix4(model)
            for (let i=0; i<4; i++) if (mask & 1<<i) project(i,r)
        }
    }
    function end() {
        texture.needsUpdate = true
    }
    return { texture,begin,affects,cast,end }
}
