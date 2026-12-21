import { expect, test } from 'bun:test'
import { Group, Line, Texture, Vector2 } from 'three'
import { makeSignal } from '../dev/src/club/signal'
import type { AppState } from '../dev/src/types'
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

test('a reduced-motion visitor can switch the suspended trace without starting animation', () => {
    const room = new Group()
    const state = { currentLightShow: 'lightShow2', softLights: true } as AppState
    const update = makeSignal(room, state)
    const trace = (room.children[0] as Line).geometry.getAttribute('position')
    update(0, 0)
    expect(trace.getX(0)).toBeCloseTo(-12.5)
    state.currentLightShow = 'lightShow3'
    update(0, 0)
    expect(trace.getX(0)).toBeCloseTo(0)
    state.currentLightShow = 'lightShow1'
    update(0, 0)
    expect(trace.getX(0)).toBeCloseTo(8)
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
    expect(hall.materials.map(m => m.name).sort()).toEqual(
        ['Amber', 'Floor', 'Iron', 'Pulse', 'Ruby', 'Signal', 'Stone', 'Window'])
    for (const mesh of hall.meshes) expect(mesh.primitives[0].attributes.COLOR_0).toBeDefined()
})

test('local derivatives contain actual Meshopt glTF data and require no Draco decoder', async () => {
    for (const file of ['monitor', 'wall', 'bike', 'car', 'bagel', 'plane', 'scope', 'hall']) {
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

test('the hidden burn effect loops the original ten frames locally', async () => {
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
