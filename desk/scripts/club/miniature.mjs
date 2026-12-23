// Simplify the welded RX-7 without collapsing the lettering into the paint.
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { MeshoptSimplifier } from 'meshoptimizer'
import { Box2, Vector2 } from 'three'

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
const model = await io.read(process.argv[2])
await MeshoptSimplifier.ready

// The two RedSuns decals are raised geometry in the same primitive as
// the body. Project along the axle to protect both rear quarters at once.
function protectPrints(node, part) {
    const position = part.getAttribute('POSITION')
    const uv = part.getAttribute('TEXCOORD_0')
    const keep = new Uint8Array(position.getCount())
    const print = new Box2(), face = new Box2(), point = new Vector2()
    // Swatch 17 in the 32-colour palette is reserved for the lettering.
    // Add 1.3 mm at full scale to clear the paint even after quantization.
    const lift = .0013 / node.getScale()[0]
    for (let i = 0; i < keep.length; i++) {
        if (Math.floor(uv.getElement(i, [])[0] * 32) !== 17) continue
        const [x, y, z] = position.getElement(i, [])
        position.setElement(i, [x + Math.sign(x) * lift, y, z])
        print.expandByPoint(point.set(y, z))
    }
    if (print.isEmpty()) throw Error('Missing RedSuns lettering')

    // A long body triangle can cross a letter with all three corners outside it.
    const indices = part.getIndices().getArray()
    for (let i = 0; i < indices.length; i += 3) {
        face.makeEmpty()
        const ids = indices.subarray(i, i + 3)
        for (const id of ids) {
            const [, y, z] = position.getElement(id, [])
            face.expandByPoint(point.set(y, z))
        }
        if (face.intersectsBox(print)) for (const id of ids) keep[id] = 1
    }
    return keep
}

const nodes = model.getRoot().listNodes()
const body = nodes.find(node => node.getName() === 'body_body_0')
if (!body?.getMesh()) throw Error('Missing RX-7 body')
for (const node of nodes) {
    for (const part of node.getMesh()?.listPrimitives() ?? []) {
        const locks = node === body ? protectPrints(node, part) : null
        const indices = part.getIndices()
        const [faces] = MeshoptSimplifier.simplifyWithAttributes(
            indices.getArray(), part.getAttribute('POSITION').getArray(), 3,
            new Float32Array(0), 0, [], locks, 3 * Math.floor(indices.getCount() / 30), .002,
        )
        indices.setArray(faces)
    }
}
await io.write(process.argv[3], model)
