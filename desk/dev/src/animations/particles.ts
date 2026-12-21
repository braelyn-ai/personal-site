import * as T from 'three'

// Sample in world space so that all the nested transforms from the original
// desk survive the transition. A uniform pick per vertex would put nearly
// every point on the small detailed props and leave the table empty.
function surface(mesh: T.Mesh, local: boolean) {
    const { index, attributes } = mesh.geometry
    const position = attributes.position
    const vertices = new T.BufferAttribute(new Float32Array(3 * position.count), 3)
    const p = new T.Vector3(), q = new T.Vector3(), r = new T.Vector3()
    for (let i=0; i<position.count; i++) {
        p.fromBufferAttribute(position, i)
        if (!local) p.applyMatrix4(mesh.matrixWorld)
        vertices.setXYZ(i,p.x,p.y,p.z)
    }
    const at = (i: number) => index ? index.getX(i) : i
    const faces = new Float32Array((index || vertices).count/3)
    let area = 0
    for (let i=0; i<faces.length; i++) {
        p.fromBufferAttribute(vertices,at(3*i))
        q.fromBufferAttribute(vertices,at(3*i+1)).sub(p)
        r.fromBufferAttribute(vertices,at(3*i+2)).sub(p)
        const size = q.cross(r).length() * .5
        // Give fine details and small bevels a little more weight.
        area += size + .022 * Math.sqrt(size)
        faces[i] = area
    }
    function pick(fraction: number, u: number, v: number, point: T.Vector3, normal: T.Vector3) {
        let start = 0, end = faces.length - 1
        const value = fraction * area
        while (start < end) {
            const middle = (start+end) >> 1
            if (faces[middle] < value) start = middle+1
            else end = middle
        }
        const a = at(start*3), b = at(start*3+1), c = at(start*3+2)
        p.fromBufferAttribute(vertices,a)
        q.fromBufferAttribute(vertices,b).sub(p)
        r.fromBufferAttribute(vertices,c).sub(p)
        point.copy(p).addScaledVector(q,u).addScaledVector(r,v)
        normal.crossVectors(q,r).normalize()
        return 1-u-v > Math.max(u,v) ? a : u>v ? b : c
    }
    return { area, pick }
}

export function printRoom(scene: T.Scene, count: number) {
    const props: ReturnType<typeof surface>[] = []
    const stage = scene.getObjectByName('Desk miniatures')?.parent
    const actor = scene.getObjectByName('Dancer1') as T.Mesh | undefined
    const body = actor && surface(actor,true)
    const skin = actor?.geometry.attributes
    const box = new T.Box3()
    const bench = new T.Box3(new T.Vector3(-8,-7,-5),new T.Vector3(8,6,5))
    stage?.updateWorldMatrix(true,true)
    for (const root of stage?.children ?? []) {
        if (root.name === 'Turbinenhalle' || !bench.containsBox(box.setFromObject(root))) continue
        root.traverse(child => {
            if (!(child instanceof T.Mesh) || child.material.transparent || child.material.map?.isCanvasTexture) return
            const shape = surface(child,false)
            if (shape.area > 0) props.push(shape)
        })
    }
    const total = props.reduce((a,b) => a+b.area,0)
    const geometry = new T.InstancedBufferGeometry()
    const attribute = (name: string, dimensions: number) => {
        const a = new T.BufferAttribute(new Float32Array(count*dimensions),dimensions)
        geometry.setAttribute(name,a)
        return a
    }
    const position = attribute('position',3), rest = attribute('rest',3)
    const normal = attribute('normal',3), bodyNormal = attribute('bodyNormal',3)
    const joints = attribute('joints',4)
    let seed = 1989
    function random() {
        seed = (Math.imul(seed,1664525)+1013904223) >>> 0
        return seed / 4294967296
    }
    const p = new T.Vector3(), n = new T.Vector3()
    let last = 0, part = 0
    for (let i=0; i<count; i++) {
        const d = total*(i+random())/count
        while (part+1<props.length && d>last+props[part].area) last += props[part++].area
        const prop = props[part]
        const u = Math.sqrt(random()), v = random()*u
        if (prop) prop.pick((d-last)/prop.area,1-u,v,p,n)
        else p.set((random()-.5)*8,random()*4,random()*6)
        position.setXYZ(i,p.x,p.y,p.z)
        normal.setXYZ(i,n.x,n.y,n.z)
        if (body && skin) {
            const j = body.pick(random(),1-u,u-v,p,n)
            joints.setXYZW(i,skin.skinIndex.getX(j),skin.skinIndex.getY(j),skin.skinWeight.getY(j),random())
        } else {
            // The club model is optional when a visitor has a weak connection.
            p.y += 6
            joints.setXYZW(i,0,0,0,random())
        }
        rest.setXYZ(i,p.x,p.y,p.z)
        bodyNormal.setXYZ(i,n.x,n.y,n.z)
    }
    return geometry
}
