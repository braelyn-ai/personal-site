import { expect, test } from 'bun:test'
import { Quaternion, Texture, Vector2, Vector3 } from 'three'
import { clubRig } from '../dev/src/club/rig'
import { joints } from '../dev/src/club/choreography'
import { blogRow, fitSheet, page } from '../dev/src/meshes/pageLayout'

const sheet = new Texture()
fitSheet(sheet)
// Measured coordinates in Torus002_Material002_0, independent of texture.offset.
const uvAt = (x: number, y: number) => new Vector2(.56 + x / (1024 * 2.46), .335 + y / (1448 * 1.94))

test('dates, titles and their final wrapped lines activate the same post', () => {
    for (let i = 0; i < 5; i++) {
        const y = page.first + page.spacing * i
        for (const x of [125, 290, 830]) {
            for (const offset of [-12, 0, 48, 96, 144]) {
                expect(blogRow(sheet, 5, uvAt(x, y + offset))).toBe(i)
            }
        }
    }
})

test('the archive stays active when the API returns fewer or no posts', () => {
    for (const count of [0, 1, 3, 5]) {
        expect(blogRow(sheet, count, uvAt(344, 1280))).toBe(count)
        if (count < 5) expect(blogRow(sheet, count, uvAt(344, 1080))).toBe(-1)
    }
})

test('binding, page edges, heading and foot are inert and hit testing leaves UVs alone', () => {
    for (const uv of [new Vector2(0, 0), uvAt(16, 320), uvAt(500, 140), uvAt(400, 1395), uvAt(995, 1280)]) {
        const original = uv.clone()
        expect(blogRow(sheet, 5, uv)).toBe(-1)
        expect(uv.equals(original)).toBeTrue()
    }
})

test('all four beams leave their actual moving lenses, including between cues', () => {
    const rig = clubRig()
    expect(rig.heads).toHaveLength(4)
    for (const show of ['lightShow1','lightShow2','lightShow3'] as const) {
        for (const t of [0,1.3,1.32,31.7,210]) {
            rig.update(t,.64,show,t === 0 ? 0 : .016)
            for (const { barrel, aim, source } of rig.heads) {
                const axis = new Vector3(0,-1,0).applyQuaternion(barrel.getWorldQuaternion(new Quaternion()))
                expect(axis.distanceTo(aim)).toBeLessThan(.00001)
                const lens = barrel.localToWorld(new Vector3(0,-1.73,0))
                expect(lens.distanceTo(new Vector3(source.x,source.y,source.z))).toBeLessThan(.00001)
                expect(source.w).toBeGreaterThan(0)
                expect(aim.y).toBeLessThan(0)
            }
        }
    }
    rig.update(0,0,'lightShow2',0)
    const still = rig.heads.map(head => head.aim.clone())
    rig.update(0,0,'lightShow2',0)
    rig.heads.forEach((head,i) => expect(head.aim.distanceTo(still[i])).toBeLessThan(.00001))
})

async function glb(name: string) {
    const file = Bun.file(new URL('../dev/src/club/assets/' + name + '.glb', import.meta.url))
    const data = await file.arrayBuffer()
    const header = new DataView(data)
    expect(header.getUint32(0, true)).toBe(0x46546c67)
    expect(header.getUint32(8, true)).toBe(data.byteLength)
    const json = new TextDecoder().decode(new Uint8Array(data, 20, header.getUint32(12, true)))
    return JSON.parse(json)
}

test('the Blender exports keep the scope screen and interactive deck surfaces', async () => {
    const monitor = await glb('monitor')
    expect(monitor.nodes.some(n => n.name === 'Cube_screen_0')).toBeTrue()
    const door = await glb('door')
    expect(door.images.every(image => image.mimeType === 'image/webp')).toBeTrue()
    const scope = await glb('scope')
    const screen = scope.nodes.find(n => n.name === 'Cube012_Material102_0')
    expect(scope.meshes[screen.mesh].primitives[0].attributes.TEXCOORD_0).toBeDefined()
    const hall = await glb('hall')
    expect(hall.nodes.some(n => n.name.startsWith('Booth'))).toBeTrue()
    expect(hall.nodes.some(n => n.name.startsWith('Podium'))).toBeTrue()
    expect(hall.nodes.filter(n => n.name.endsWith(' Lens')).map(n => n.name).sort()).toEqual(
        ['Head0 Lens','Head1 Lens','Head2 Lens','Head3 Lens'])
    expect(hall.nodes.filter(n => n.name.startsWith('Yoke'))).toHaveLength(4)
    expect(hall.nodes.filter(n => n.name.endsWith(' Horn'))).toHaveLength(2)
    expect(hall.materials.map(m => m.name).sort()).toEqual(
        ['Amber', 'Floor', 'Horn', 'Iron', 'Lens', 'Ruby', 'Signal', 'Stone', 'Window'])
    for (const mesh of hall.meshes) expect(mesh.primitives[0].attributes.COLOR_0).toBeDefined()
})

test('each dancer has two detail levels rigged for the same pose texture', async () => {
    const asset = await glb('crowd')
    for (const skin of asset.skins) {
        expect(skin.joints.map(i => asset.nodes[i].name.replaceAll('.','')).sort()).toEqual([...joints].sort())
    }
    for (let i=0; i<8; i++) {
        const counts = ['Dancer','Distant'].map(prefix => {
            const node = asset.nodes.find(n => n.name === prefix+i)
            const primitive = asset.meshes[node.mesh].primitives[0]
            expect(node.skin).toBeDefined()
            for (const name of ['JOINTS_0','WEIGHTS_0','COLOR_0','NORMAL']) {
                expect(primitive.attributes[name]).toBeDefined()
            }
            return asset.accessors[primitive.indices].count
        })
        expect(counts[1]).toBeLessThan(counts[0]*.4)
    }
    expect(asset.nodes.find(n => n.name === 'Headphones')?.skin).toBeDefined()
})

test('local derivatives contain actual Meshopt glTF data and require no Draco decoder', async () => {
    for (const file of ['monitor', 'wall', 'bike', 'car', 'bagel', 'plane', 'scope', 'hall','crowd']) {
        const asset = await glb(file)
        expect(asset.extensionsRequired).toContain('EXT_meshopt_compression')
        expect(asset.extensionsRequired).not.toContain('KHR_draco_mesh_compression')
    }
})

test('mobile props stay within their texture budget and retain renderable geometry', async () => {
    const { NodeIO } = await import('@gltf-transform/core')
    const { ALL_EXTENSIONS } = await import('@gltf-transform/extensions')
    const { MeshoptDecoder } = await import('meshoptimizer')
    await MeshoptDecoder.ready
    const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
        .registerDependencies({ 'meshopt.decoder': MeshoptDecoder })
    const dir = new URL('../dev/src/club/assets/', import.meta.url)
    const paths = [...new Bun.Glob('mobile/**/*.glb').scanSync({ cwd: dir.pathname })]
    expect(paths).toContain('mobile/metal_desk/scene.glb')
    expect(paths).toContain('mobile/arm/Robotic Arm.glb')
    let pixels = 0
    for (const file of [...paths, 'plane.glb']) {
        const bytes = await Bun.file(new URL(file, dir)).arrayBuffer()
        const model = await io.readBinary(new Uint8Array(bytes))
        const root = model.getRoot()
        expect(root.listMeshes().length).toBeGreaterThan(0)
        for (const texture of root.listTextures()) {
            const [w, h] = texture.getSize()!
            const max = file === 'plane.glb' ? 128 : file.includes('metal_desk') ? 1024 : 512
            expect(Math.max(w, h)).toBeLessThanOrEqual(max)
            pixels += w * h
        }
    }
    // Under 54 MiB at RGBA8 including a full mip chain.
    expect(pixels).toBeLessThan(10 * 1024 * 1024)
})

test('the pattern inside the CRT loops the original ten frames locally', async () => {
    const { decodeGIF } = await import('../dev/src/utils/gifLoader')
    const file = Bun.file(new URL('../public/k2.gif', import.meta.url))
    const frame = decodeGIF(new Uint8Array(await file.arrayBuffer()))
    expect(frame(0).image.width).toBe(200)
    expect(frame(0).image.height).toBe(112)
    expect(frame(0).flipY).toBeTrue()
    expect(frame(39)).toBe(frame(0))
    expect(frame(40)).not.toBe(frame(0))
    expect(new Set(Array.from({ length: 10 }, (_, i) => frame(i * 40))).size).toBe(10)
    expect(frame(400)).toBe(frame(0))
})
