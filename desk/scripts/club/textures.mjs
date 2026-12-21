// Generate lower-resolution versions of large static maps ahead of time.
// Runtime canvas textures (monitor, paper, scope, iPod) are independent.
import { mkdir } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions'
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'
import sharp from 'sharp'

const root = process.argv[2] || 'public'
const assets = 'dev/src/club/assets'
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder })
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready])

async function resize(source, output, size) {
    const model = await io.read(source)
    for (const texture of model.getRoot().listTextures()) {
        if (Math.max(...texture.getSize()) <= size) continue
        if (texture.getMimeType() !== 'image/webp') throw Error('Expected WebP in ' + source)
        texture.setImage(await sharp(texture.getImage()).resize(size, size, { fit: 'inside' })
            .webp({ quality: 85 }).toBuffer())
    }
    // Preserve the existing attributes and transforms, including animated
    // parts. Apply entropy coding alone to the already quantized mesh.
    model.createExtension(EXTMeshoptCompression).setRequired(true)
    await mkdir(dirname(output), { recursive: true })
    await io.write(output, model)
    console.log(output)
}

const mobile = {
    'metal_desk/scene.glb': 1024,
    'arm/Robotic Arm.glb': 512,
    'Steel Road Barrier 3D Model.glb': 512,
    'Wooden Desk Chair 3D Model.glb': 512,
    'Concrete Wall 3D Model.glb': 512,
    'Emergency Stop Button 3D Model.glb': 512,
    'floor.glb': 512,
    'speaker/scene.glb': 256,
}
for (const [file, size] of Object.entries(mobile)) {
    await resize(join(root, file), join(assets, 'mobile', file), size)
}

// This one-unit model carries 24 textures and is never seen in close-up.
if (process.argv[3]) await resize(process.argv[3], join(assets, 'plane.glb'), 128)
