import { expect, test } from 'bun:test'
import { Box3, BufferAttribute, BufferGeometry, Mesh, Group, Line3, Matrix4, Object3D, Quaternion, Ray, Texture, Vector2, Vector3 } from 'three'
import { seatSwivel } from '../dev/src/objects/seatSwivel'
import { clubRig, stillBeat } from '../dev/src/club/rig'
import { choreographer, crowdLayout, joints, wardrobeSize } from '../dev/src/club/choreography'
import { blogRow, fitSheet, page } from '../dev/src/meshes/pageLayout'
import { seatEllie } from '../dev/src/home/ellie'
import { bay, enduros, entrance, warehouseWalk } from '../dev/src/home/plan'
import { bikeView } from '../dev/src/home/mechanisms'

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
})

test('the reduced-motion lights stay still and clear the floor and podium arrivals', () => {
    const rig = clubRig()
    rig.update(0,0,'lightShow2',0,stillBeat)
    const still = rig.heads.map(head => head.aim.clone())
    rig.update(0,0,'lightShow2',0,stillBeat)
    rig.heads.forEach((head,i) => expect(head.aim.distanceTo(still[i])).toBeLessThan(.00001))
    for (const { source, aim } of rig.heads) {
        for (const eye of [new Vector3(0,-14,62), new Vector3(0,-9,31)]) {
            const ray = eye.sub(new Vector3(source.x,source.y,source.z))
            const depth = Math.max(0,ray.dot(aim))
            // Same outer radius as lightAt in beams.glsl.
            const radius = 2.5 * (.56 + depth * source.w)
            expect(ray.addScaledVector(aim,-depth).length()).toBeGreaterThan(radius)
        }
    }
})

test('four-bar light cues go from single spots to a prism, then rotating blades', () => {
    const rig = clubRig()
    const sample = (beat: number) => {
        rig.update(0,.3,'lightShow2',0,beat)
        return rig.heads.map(head => head.optics.clone())
    }
    expect(sample(2).every(p => p.w===0 && p.z>.4)).toBeTrue()
    expect(sample(18).filter(p => p.w===1)).toHaveLength(2)
    const blades = sample(33)
    expect(blades.every(p => p.z<.15 && p.w===0)).toBeTrue()
    sample(37).forEach((p,i) => {
        expect(Math.hypot(p.x,p.y)).toBeCloseTo(1)
        expect(p.x*blades[i].x+p.y*blades[i].y).toBeCloseTo(0)
    })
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
    expect(hall.nodes.some(n => n.name === 'Booth Xone96 Console')).toBeTrue()
    expect(hall.nodes.some(n => n.name === 'Booth Xone96 Signal')).toBeTrue()
    for (const part of ['stylusL','stylusR','fader']) {
        expect(hall.nodes.some(n => n.name === 'Booth '+part+' Iron')).toBeTrue()
    }
    expect(hall.nodes.some(n => n.name.startsWith('Podium'))).toBeTrue()
    expect(hall.nodes.filter(n => n.name.endsWith(' Lens')).map(n => n.name).sort()).toEqual(
        ['Head0 Lens','Head1 Lens','Head2 Lens','Head3 Lens'])
    expect(hall.nodes.filter(n => n.name.startsWith('Yoke'))).toHaveLength(4)
    expect(hall.nodes.filter(n => n.name.endsWith(' Horn'))).toHaveLength(2)
    const parts = hall.nodes.map(n => n.name)
    for (const side of ['East', 'West']) {
        expect(parts).toContain(side+' stairs Stone')
        expect(parts).toContain(side+' hall Window')
        expect(parts).toContain(side+' street Beacon')
        expect(parts).toContain(side+' street Tower')
    }
    for (const fixture of ['Enamel','Bottle','Inox','Partition']) {
        expect(parts).toContain('Washroom '+fixture)
    }
    expect(hall.materials.map(m => m.name).sort()).toEqual(
        ['Amber', 'Apartment', 'Batten', 'Beacon', 'Bottle', 'Console', 'Deck', 'Enamel', 'Facade', 'Fixture', 'Floor', 'Horn',
            'Inox', 'Iron', 'Lens', 'Partition', 'Ruby', 'Signal', 'Sky', 'Stone', 'Street', 'Tarmac', 'Tower', 'Window'])
    for (const mesh of hall.meshes) expect(mesh.primitives[0].attributes.COLOR_0).toBeDefined()
})

test('each dancer has two detail levels rigged for the same pose texture', async () => {
    const asset = await glb('crowd')
    for (const skin of asset.skins) {
        expect(skin.joints.map(i => asset.nodes[i].name.replaceAll('.','')).sort()).toEqual([...joints].sort())
    }
    for (let i=0; i<wardrobeSize; i++) {
        const counts = ['Dancer','Distant'].map(prefix => {
            const node = asset.nodes.find(n => n.name === prefix+i)
            const primitive = asset.meshes[node.mesh].primitives[0]
            expect(node.skin).toBeDefined()
            for (const name of ['JOINTS_0','WEIGHTS_0','COLOR_0','NORMAL','_FABRIC','_DETAIL']) {
                expect(primitive.attributes[name]).toBeDefined()
            }
            const guide=asset.accessors[primitive.attributes._DETAIL]
            expect(guide.type).toBe('VEC3')
            expect(guide.count).toBe(asset.accessors[primitive.attributes.POSITION].count)
            expect(asset.accessors[primitive.attributes._FABRIC].count).toBe(asset.accessors[primitive.attributes.POSITION].count)
            return asset.accessors[primitive.indices].count
        })
        expect(counts[1]).toBeLessThan(counts[0]*.4)
    }
    for (const accessory of ['Headphones','Visitor','Keys','Resident']) {
        const node = asset.nodes.find(n => n.name === accessory)
        expect(node?.skin).toBeDefined()
        const mesh = asset.meshes[node.mesh].primitives[0]
        if (accessory==='Visitor') expect(mesh.attributes._SHADE).toBeDefined()
        if (accessory==='Headphones') expect(mesh.attributes._SOCKET).toBeDefined()
        for (const attribute of ['JOINTS_0','WEIGHTS_0','COLOR_0','NORMAL']) {
            expect(mesh.attributes[attribute]).toBeDefined()
        }
    }
})

test('the two sliding doors, warehouse mechanisms and their print surfaces survive export', async () => {
    const hall = await glb('hall')
    for (const side of ['0A','0B','1A','1B']) {
        expect(hall.nodes.some(n => n.name === 'Baffle'+side+' Iron')).toBeTrue()
    }
    const house = await glb('warehouse')
    for (const name of ['FC_Solid','FC_Print','FC_Glass','FC_Detail','LeftEye_Solid','RightEye_Solid',
        'LiftArms_Solid','Posts_Solid','LiftPanel_Solid','SuperDuke_Solid','MT10_Solid','LockLever_Solid',
        'SuperDuke_Detail','MT10_Detail','ShoeiBlue_Detail',
        'EXC500_Solid','EXC500_Print','FE501_Solid','FE501_Print',
        'DriverPrint_Print','HoodPrint_Print','DriverPrint_Solid','HoodPrint_Solid',
        'ShoeiBlue_Solid','ShoeiBlue_Print','ShoeiOrange_Solid','ShoeiOrange_Print',
        'ColdStore_Solid','Cheese_Solid','Cheese_Detail','Cheese_Glass','FridgeDoor_Solid','FridgeDoor_Detail','FridgeDoor_Glass',
        'BedroomDoor_Solid','Bedroom_Glass','LookingGlass_Solid','Loft_Glass','Wardrobe_Solid',
        'Ellie_Solid','Ellie_Detail','EllieInk_Detail','EllieHead_Solid','EllieLids_Solid','EllieEyes_Solid',
        'EllieLeftIndex_Solid','EllieLeftMiddle_Solid','EllieRightIndex_Solid','EllieRightMiddle_Solid',
        'Platter_Print','ColdEarth_Print','Temple_Print','Temple_Solid','Crate_Solid','Turntable_Solid','Tea_Print','Mosaic_Print','Discovery_Print']) {
        const node = house.nodes.find(n => n.name === name)
        const primitive = house.meshes[node.mesh].primitives[0]
        expect(house.materials[primitive.material].name).toBe(name.split('_')[1])
        for (const attr of ['POSITION','NORMAL','TEXCOORD_0','COLOR_0']) {
            expect(primitive.attributes[attr]).toBeDefined()
        }
    }
})

test('local derivatives contain actual Meshopt glTF data and require no Draco decoder', async () => {
    for (const file of ['monitor', 'wall', 'bike', 'car', 'bagel', 'plane', 'scope', 'hall','crowd','warehouse']) {
        const asset = await glb(file)
        expect(asset.extensionsRequired).toContain('EXT_meshopt_compression')
        expect(asset.extensionsRequired).not.toContain('KHR_draco_mesh_compression')
    }
})

async function meshReader() {
    const { NodeIO } = await import('@gltf-transform/core')
    const { ALL_EXTENSIONS } = await import('@gltf-transform/extensions')
    const { MeshoptDecoder } = await import('meshoptimizer')
    await MeshoptDecoder.ready
    return new NodeIO().registerExtensions(ALL_EXTENSIONS)
        .registerDependencies({ 'meshopt.decoder': MeshoptDecoder })
}

test('the swivel carries the cushion and backrest but leaves the column and casters on the floor', async () => {
    const io = await meshReader()
    const file = new URL('../dev/src/club/assets/mobile/Wooden Desk Chair 3D Model.glb', import.meta.url)
    const glb = await io.readBinary(new Uint8Array(await Bun.file(file).arrayBuffer()))
    const model = glb.getRoot().listMeshes()[0].listPrimitives()[0]
    const positions = model.getAttribute('POSITION')!
    const index = model.getIndices()!
    const shape = new BufferGeometry()
    const p = new BufferAttribute(new Float32Array(positions.getCount()*3),3)
    for (let i=0;i<p.count;i++) {
        const [x,y,z] = positions.getElement(i,[])
        p.setXYZ(i,x,y,z)
    }
    shape.setAttribute('position',p)
    shape.setIndex(Array.from({length:index.getCount()},(_,i)=>index.getScalar(i)))
    const base = new Mesh(shape)
    const chair = new Group().add(base)
    chair.position.set(.5,-5,6)
    chair.scale.setScalar(4)
    const seat = seatSwivel(chair)
    const cushion = seat.children[0] as Mesh
    expect(cushion.geometry.attributes.position).toBe(p)
    expect(cushion.geometry.index!.count+base.geometry.index!.count).toBe(index.getCount())
    const range = (mesh: Mesh) => {
        const box = new Box3(), point = new Vector3()
        const indices = mesh.geometry.index!
        for (let i=0;i<indices.count;i++) {
            box.expandByPoint(point.fromBufferAttribute(p,indices.getX(i)).applyMatrix4(mesh.matrixWorld))
        }
        return box
    }
    chair.updateMatrixWorld()
    const legs = range(base)
    expect(legs.min.y).toBeCloseTo(-9)
    expect(legs.max.y).toBeCloseTo(-4.71)
    expect(range(cushion).min.y).toBeCloseTo(-4.715)
    expect(range(cushion).max.z).toBeGreaterThan(9.6)
    seat.rotation.y = Math.PI
    chair.updateMatrixWorld()
    expect(range(base).equals(legs)).toBeTrue()
    expect(range(cushion).min.z).toBeLessThan(2.3)
})

test('RedSuns lettering clears the paint on both sides of the compressed desk RX-7', async () => {
    const io = await meshReader()
    const file = new URL('../dev/src/club/assets/car.glb', import.meta.url)
    const model = await io.readBinary(new Uint8Array(await Bun.file(file).arrayBuffer()))
    const node = model.getRoot().listNodes().find(n => n.getName() === 'body_body_0')!
    const transform = new Matrix4().fromArray(node.getWorldMatrix())
    const [mesh] = node.getMesh()!.listPrimitives()
    const positions = mesh.getAttribute('POSITION')!, uv = mesh.getAttribute('TEXCOORD_0')!
    const points = Array.from({length:positions.getCount()}, (_,i) =>
        new Vector3().fromArray(positions.getElement(i,[])).applyMatrix4(transform))
    const swatch = points.map((_,i) => Math.floor(uv.getElement(i,[])[0]*32))
    const triangles = mesh.getIndices()!.getArray()!
    const ray = new Ray(), hit = new Vector3()
    for (const sign of [-1,1]) {
        const letters = points.filter((p,i) => swatch[i] === 17 && p.x*sign > 0)
        expect(letters.length).toBeGreaterThan(0)
        ray.direction.set(sign,0,0)
        let hidden = 0
        for (const point of letters) {
            // Look outwards from just under each stroke. A paint triangle
            // in the way means the print is flush with or under the body.
            ray.origin.copy(point).addScaledVector(ray.direction,-.0002)
            for (let k=0; k<triangles.length; k+=3) {
                const a = triangles[k]
                if (swatch[a] !== 0) continue
                if (ray.intersectTriangle(points[a],points[triangles[k+1]],points[triangles[k+2]],false,hit)) {
                    hidden++
                    break
                }
            }
        }
        expect(hidden).toBe(0)
    }
})

async function performer(name: 'Resident' | 'Headphones') {
    const io = await meshReader()
    const file = new URL('../dev/src/club/assets/crowd.glb', import.meta.url)
    const model = await io.readBinary(new Uint8Array(await Bun.file(file).arrayBuffer()))
    const node = model.getRoot().listNodes().find(n => n.getName() === name)!
    const skin = node.getSkin()!
    const rest = new Matrix4().fromArray(skin.listJoints()[0].getWorldMatrix())
        .multiply(new Matrix4().fromArray(skin.getInverseBindMatrices()!.getElement(0,[])))
    const [mesh] = node.getMesh()!.listPrimitives()
    return { mesh, rest, skin }
}

test('the collar stays smooth when the DJ raises a hand and turns to cue', async () => {
    const { mesh, rest, skin } = await performer('Resident')
    const positions = mesh.getAttribute('POSITION')!, bones = mesh.getAttribute('JOINTS_0')!
    const weights = mesh.getAttribute('WEIGHTS_0')!, indices = mesh.getIndices()!
    const palette = skin.listJoints().map(j => joints.findIndex(n => n===j.getName().replaceAll('.',''))*12)
    const dj = crowdLayout().find(person => person.role==='dj')!
    const { pose, data } = choreographer(1)
    const collar = new Map<number, { p:Vector3, moved:Vector3, offsets:number[], w:number[] }>()
    const p = new Vector3()
    for (let i=0; i<positions.getCount(); i++) {
        p.fromArray(positions.getElement(i,[])).applyMatrix4(rest)
        if (p.y<11.12 || p.y>11.57 || Math.abs(p.x)>.79 || p.z>.43) continue
        collar.set(i,{ p:p.clone(), moved:new Vector3(), offsets:bones.getElement(i,[]).map(b=>palette[b]), w:weights.getElement(i,[]) })
    }
    const edges = []
    for (let i=0; i<indices.getCount(); i++) {
        const a = collar.get(indices.getScalar(i))
        const b = collar.get(indices.getScalar(i%3===2?i-2:i+1))
        if (a && b) edges.push({ a, b, length:a.p.distanceTo(b.p) })
    }
    expect(edges.length).toBeGreaterThan(100)
    // Five millimetres of local stretch. A single misplaced shoulder
    // influence used to pull the side of the neckline by almost 2 cm.
    let stretch = 0
    for (const beat of [15.2, 73.2, 120, 124, 132, 184, 217.25, 230]) {
        pose(0,dj,beat)
        for (const { p, moved, offsets, w } of collar.values()) {
            const row = (i: number) => p.x*data[i]+p.y*data[i+1]+p.z*data[i+2]+data[i+3]
            const at = (i: number) => w[0]*row(offsets[0]+i)+w[1]*row(offsets[1]+i)
            moved.set(at(0),at(4),at(8))
        }
        for (const { a,b,length } of edges) stretch = Math.max(stretch,a.moved.distanceTo(b.moved)-length)
    }
    expect(stretch).toBeLessThan(.04)
})

test('the exported headphone plug and lead stay clear of the mixing elbow', async () => {
    const { mesh, rest } = await performer('Headphones')
    const socket = mesh.getAttribute('_SOCKET')!, positions = mesh.getAttribute('POSITION')!
    const fixed: Vector3[] = []
    for (let i=0; i<positions.getCount(); i++) {
        if (socket.getScalar(i)>.999) fixed.push(new Vector3().fromArray(positions.getElement(i,[])).applyMatrix4(rest))
    }
    // Include the bend over the faceplate as well as the barrel of the jack.
    expect(fixed.some(p => p.z<2.6)).toBeTrue()
    expect(fixed.some(p => p.z>3.2)).toBeTrue()
    const dj = crowdLayout().find(person => person.role==='dj')!
    const { pose, data } = choreographer(1)
    const forearm = new Line3(), nearest = new Vector3()
    const start = joints.indexOf('forearmL')*12
    let gap = Infinity
    for (let frame=0; frame<128*12; frame++) {
        pose(0,dj,frame/12)
        const transform = (x: number,y: number,z: number,out: Vector3) => {
            const row = (i: number) => x*data[i]+y*data[i+1]+z*data[i+2]+data[i+3]
            out.set(row(start),row(start+4),row(start+8))
        }
        transform(-1.88,8.61,.12,forearm.start)
        transform(-2,6.52,.38,forearm.end)
        for (const point of fixed) {
            const t = forearm.closestPointToPointParameter(point,true)
            const radius = .385-.145*t
            gap = Math.min(gap,point.distanceTo(forearm.at(t,nearest))-radius)
        }
    }
    expect(gap).toBeGreaterThan(.04)
})

test('thin straps leave a soft shadow across the neckline after export', async () => {
    const io = await meshReader()
    const file = new URL('../dev/src/club/assets/crowd.glb', import.meta.url)
    const model = await io.readBinary(new Uint8Array(await Bun.file(file).arrayBuffer()))
    const visitor = model.getRoot().listNodes().find(n => n.getName() === 'Visitor')!
    const skin = visitor.getSkin()!
    const spine = skin.listJoints().findIndex(j => j.getName() === 'spine')
    // Meshopt stores the scale and offset of a skinned mesh in the bind pose.
    const rest = new Matrix4().fromArray(skin.listJoints()[spine].getWorldMatrix())
        .multiply(new Matrix4().fromArray(skin.getInverseBindMatrices()!.getElement(spine,[])))
    const [mesh] = visitor.getMesh()!.listPrimitives()
    const positions = mesh.getAttribute('POSITION')!, bones = mesh.getAttribute('JOINTS_0')!
    const paint = mesh.getAttribute('COLOR_0')!, shade = mesh.getAttribute('_SHADE')!
    const samples = new Map<number, number>()
    const point = new Vector3()
    for (let i=0; i<positions.getCount(); i++) {
        if (bones.getElement(i,[])[0] !== spine) continue
        point.fromArray(positions.getElement(i,[])).applyMatrix4(rest)
        if (point.y < 10.35 || point.y > 11.32 || point.z < .1) continue
        const [r,,b] = paint.getElement(i,[])
        if (r > .51 && r-b > .15) samples.set(i,shade.getScalar(i))
    }
    // Keep a contact shadow, without isolated dark vertices stretching
    // into black triangles on an otherwise evenly lit patch of skin.
    expect(samples.size).toBeGreaterThan(300)
    expect(Math.min(...samples.values())).toBeLessThan(.9)
    const indices = mesh.getIndices()!
    let jump = 0
    for (let i=0; i<indices.getCount(); i+=3) {
        const a = samples.get(indices.getScalar(i))
        const b = samples.get(indices.getScalar(i+1))
        const c = samples.get(indices.getScalar(i+2))
        if (a !== undefined && b !== undefined && c !== undefined) {
            jump = Math.max(jump,Math.max(a,b,c)-Math.min(a,b,c))
        }
    }
    expect(jump).toBeGreaterThan(.05)
    expect(jump).toBeLessThan(.4)
})

async function workshop() {
    const io = await meshReader()
    const file = new URL('../dev/src/club/assets/warehouse.glb', import.meta.url)
    const bytes = await Bun.file(file).arrayBuffer()
    return (await io.readBinary(new Uint8Array(bytes))).getRoot().listNodes()
}

test('the aerosol kit and bag sit over the boot pile inside the bench footprint', async () => {
    const nodes=await workshop()
    const print=nodes.find(n=>n.getName()==='Foyer_Print')!
    const [mesh]=print.getMesh()!.listPrimitives()
    const uv=mesh.getAttribute('TEXCOORD_0')!
    let cans=0,patches=0,cover=0,spine=0
    for (let i=0;i<uv.getCount();i++) {
        const [u,v]=uv.getElement(i,[])
        // The Red Mars title must show both from above and from the aisle.
        if (Math.abs(v*3072-1963)<.4 && Math.abs(u*2048-17)<.4) cover++
        if (Math.abs(v*3072-1968)<.4 && Math.abs(u*2048-204)<.4) spine++
        if (Math.abs(v*3072-1912)>.4) continue
        if (Math.abs(u*2048-756)<.4) cans++
        if (Math.abs(u*2048-928)<.4) patches++
    }
    expect(cans).toBe(6)
    expect(patches).toBe(1)
    expect(cover).toBe(1)
    expect(spine).toBe(1)
    const solid=nodes.find(n=>n.getName()==='Foyer_Solid')!
    const world=new Matrix4().fromArray(solid.getWorldMatrix())
    const position=solid.getMesh()!.listPrimitives()[0].getAttribute('POSITION')!
    const pile=new Box3(), p=new Vector3()
    for (let i=0;i<position.getCount();i++) {
        p.fromArray(position.getElement(i,[])).applyMatrix4(world)
        if (p.y<.41 && p.x<4.2 && p.z<-.71) pile.expandByPoint(p)
    }
    expect(pile.min.y).toBeGreaterThan(-.008)
    expect(pile.min.x).toBeGreaterThan(2.5)
    expect(pile.min.z).toBeGreaterThan(-1.05)
    expect(pile.max.x-pile.min.x).toBeGreaterThan(1.25)
})

test('both halves of the iron pendant enclose the shader’s red bulb with glass', async () => {
    const node=(await workshop()).find(n=>n.getName()==='Bedroom_Solid')!
    const world=new Matrix4().fromArray(node.getWorldMatrix())
    const [mesh]=node.getMesh()!.listPrimitives()
    const uv=mesh.getAttribute('TEXCOORD_0')!, position=mesh.getAttribute('POSITION')!
    const panes=new Box3(), bulb=new Vector3(-3.88,5.913,-14.36)
    const heights=new Set<number>()
    for (let i=0;i<uv.getCount();i++) {
        if (Math.floor(uv.getElement(i,[])[0]*64)!==45) continue
        const corner=new Vector3().fromArray(position.getElement(i,[])).applyMatrix4(world)
        heights.add(Math.round((corner.y-bulb.y)*10))
        panes.expandByPoint(corner)
    }
    expect(heights).toEqual(new Set([-3,0,3]))
    expect(panes.getCenter(new Vector3()).distanceTo(bulb)).toBeLessThan(.01)
    expect(panes.max.x-panes.min.x).toBeGreaterThan(.28)
    expect(panes.max.z-panes.min.z).toBeGreaterThan(.28)
})

test('the middle workshop shelf has all six labelled bottles and both kinds of bike parts beside Mazdatrix', async () => {
    const node=(await workshop()).find(n=>n.getName()==='Shelving_Print')!
    const world=new Matrix4().fromArray(node.getWorldMatrix())
    const [mesh]=node.getMesh()!.listPrimitives()
    const uv=mesh.getAttribute('TEXCOORD_0')!, position=mesh.getAttribute('POSITION')!
    // Sample one corner per printed face on the middle tier, using
    // the same sheet coordinates as scripts/club/home/parts.py.
    const labels=(u: number,v: number)=>{
        const points=[]
        for(let i=0;i<uv.getCount();i++) {
            const [x,y]=uv.getElement(i,[])
            if (Math.abs(x*2048-u)>.4 || Math.abs(y*3072-v)>.4) continue
            const p=new Vector3().fromArray(position.getElement(i,[])).applyMatrix4(world)
            if(p.y>1 && p.y<1.46) points.push(p)
        }
        return points
    }
    const premix=labels(1312,1770), oil=labels(1532,1770)
    expect(premix).toHaveLength(3)
    expect(oil).toHaveLength(3)
    const yamaha=labels(1660,1622), ktm=labels(1572,1622)
    expect(yamaha).toHaveLength(6)
    expect(ktm).toHaveLength(6)
    const groups = [labels(648,1587),premix,oil,yamaha,ktm]
    for (let i=0;i<groups.length;i++) {
        expect(groups[i].some(p=>p.x<8.82)).toBeTrue()
        if (i) expect(Math.max(...groups[i-1].map(p=>p.z))).toBeLessThan(Math.min(...groups[i].map(p=>p.z)))
    }
})

test('the landing has a clear view of the clothes, gaps through to the plaster and boots on the floor', async () => {
    const eye = new Vector3(-5.625,5.129,-12.558)
    const { x, z, units } = entrance
    expect(warehouseWalk(x+units*eye.z,z-units*eye.x,true,true)).toBeTrue()
    // Sample the rail through the glass at ankle, waist and shoulder height.
    const samples = [3.68,4.2,4.8,5.28].flatMap(height =>
        Array.from({length:6}, (_,i) => ({
            ray:new Ray(eye,new Vector3(-8.88,height,-14.32-.19*i).sub(eye).normalize()),
            height, front:-Infinity, name:'',
        })))
    const hit = new Vector3()
    for (const node of await workshop()) {
        const name = node.getName()
        if (!['Loft_Solid','BedroomDoor_Solid','Bedroom_Solid','Wardrobe_Solid'].includes(name)) continue
        const transform = new Matrix4().fromArray(node.getWorldMatrix())
        const [mesh] = node.getMesh()!.listPrimitives()
        const positions = mesh.getAttribute('POSITION')!, indices = mesh.getIndices()!.getArray()!
        const points = Array.from({length:positions.getCount()}, (_,i) =>
            new Vector3().fromArray(positions.getElement(i,[])).applyMatrix4(transform))
        for (const sample of samples) {
            for(let i=0;i<indices.length;i+=3) {
                if (sample.ray.intersectTriangle(points[indices[i]],points[indices[i+1]],points[indices[i+2]],false,hit)
                    && hit.x>sample.front) {
                    sample.front=hit.x
                    sample.name=name
                }
            }
        }
    }
    const clothes = samples.filter(p=>p.name==='Wardrobe_Solid')
    expect(clothes.filter(p=>p.height>4 && p.front< -8.45).length).toBeGreaterThan(10)
    expect(clothes.some(p=>p.height<4 && p.front> -8.6)).toBeTrue()
    expect(samples.some(p=>p.height>4 && p.name==='Bedroom_Solid' && p.front< -9.25)).toBeTrue()
})

test('the exported cabinet and jack fit behind the lift posts and clear both aisles', async () => {
    const nodes = await workshop()
    const { x, z, units } = entrance
    const c = Math.cos(bay.yaw), s = Math.sin(bay.yaw)
    for (const name of ['ToolCart_Solid','BayFloor_Solid']) {
        const node = nodes.find(n => n.getName() === name)!
        const transform = new Matrix4().fromArray(node.getWorldMatrix())
        const positions = node.getMesh()!.listPrimitives()[0].getAttribute('POSITION')!
        const bounds = new Box3(), p = new Vector3()
        let clearance = Infinity
        for (let i=0; i<positions.getCount(); i++) {
            p.fromArray(positions.getElement(i,[])).applyMatrix4(transform)
            // The jack shares a mesh with floor stripes, the far toolbox and the kneeling mat.
            if (name==='BayFloor_Solid' && (p.y<.015 || p.x>6 || p.z>-6)) continue
            clearance = Math.min(clearance,5.2-p.x,p.z+9.3)
            expect(warehouseWalk(x+units*p.z,z-units*p.x,true)).toBeFalse()
            const u = p.x-bay.x, v = p.z-bay.z
            bounds.expandByPoint(p.set(u*c-v*s,p.y,u*s+v*c))
        }
        expect(bounds.min.y).toBeWithin(-.01,.03)
        expect(bounds.max.y).toBeGreaterThan(.9)
        expect(bounds.min.z).toBeGreaterThan(-1.9)
        expect(bounds.max.z).toBeLessThan(-.55)
        if (name==='ToolCart_Solid') expect(bounds.min.x).toBeGreaterThan(1.15)
        else expect(bounds.max.x).toBeLessThan(-1)
        expect(clearance).toBeGreaterThan(.45)
    }
})

test('the parked enduros touch the floor, clear each other and fit the inspection frame', async () => {
    const nodes = await workshop()
    const up = new Vector3(0,1,0)
    const { x, z, floor, units } = entrance
    const guards = enduros.map(bike => {
        const node = nodes.find(n => n.getName() === bike.mesh+'_Solid')!
        const transform = new Matrix4().fromArray(node.getWorldMatrix())
        const position = node.getMesh()!.listPrimitives()[0].getAttribute('POSITION')!
        const low = [Infinity,Infinity,Infinity]
        let left = Infinity, right = -Infinity
        const points = Array.from({length:position.getCount()},(_,i) => {
            const p = new Vector3().fromArray(position.getElement(i,[])).applyMatrix4(transform)
            const along = (p.x-bike.x)*bike.sin + (p.z-bike.z)*bike.cos
            const region = along < -.5 ? 0 : along > .5 ? 2 : 1
            low[region] = Math.min(low[region],p.y)
            if (p.y > 1.19) {
                left = Math.min(left,p.x)
                right = Math.max(right,p.x)
            }
            return new Vector3(x+units*p.z,floor+units*p.y,z-units*p.x)
        })
        // Rear tyre, stand, front tyre, including mesh compression error.
        for (const height of low) expect(Math.abs(height)).toBeLessThan(.002)
        const view = bikeView(bike)
        view.turn(10)
        const local = new Vector3()
        for (let i=0;i<=8;i++) {
            const inverse = new Matrix4().lookAt(view.eye,view.center,up).setPosition(view.eye).invert()
            const distance = view.eye.distanceTo(view.center)
            let edge = 0
            for (const p of points) {
                local.copy(p).applyMatrix4(inverse)
                // Width limits portrait, height limits landscape.
                const fraction = Math.max(Math.abs(local.x)/view.width,Math.abs(local.y)/view.height)
                edge = Math.max(edge,fraction*distance/-local.z)
            }
            expect(edge).toBeWithin(.36,.47)
            view.turn((bike.left-bike.right)/8)
        }
        return {left,right}
    })
    expect(guards[0].left-guards[1].right).toBeWithin(.04,.21)
})

test('both sleeves wrap closed without a crease or a strip of the other tattoo', async () => {
    const ink = (await workshop()).find(n => n.getName() === 'EllieInk_Detail')!
    const [arms] = ink.getMesh()!.listPrimitives()
    const uv = arms.getAttribute('TEXCOORD_0')!
    const positions = arms.getAttribute('POSITION')!, normals = arms.getAttribute('NORMAL')!
    const shade = arms.getAttribute('COLOR_0')!
    // The inside edge has two UVs for the same vertex. Compare both
    // copies after the complete mesh compression and export pipeline.
    const top = new Map<number, number>(), bottom = new Map<number, number>()
    const transform = new Matrix4().fromArray(ink.getWorldMatrix())
    const point = new Vector3()
    for (let i = 0; i < uv.getCount(); i++) {
        const [u,v] = uv.getElement(i,[]).map(t => Math.round(t*2048))
        point.fromArray(positions.getElement(i,[])).applyMatrix4(transform)
        const start = point.z < -3.14 ? 280 : 772
        expect(u >= start && u <= start+478 && v >= 1760 && v <= 2016).toBeTrue()
        if (v === 1760) top.set(u,i)
        if (v === 2016) bottom.set(u,i)
    }
    for (const u of [280,758,772,1250]) expect(top.has(u)).toBeTrue()
    expect(bottom.size).toBe(top.size)
    for (const [u,i] of top) {
        const j = bottom.get(u)!
        expect(j).toBeDefined()
        for (const attribute of [positions,normals,shade]) {
            expect(attribute.getElement(i,[])).toEqual(attribute.getElement(j,[]))
        }
    }
})

test('all four typing fingers touch the key tops without going through the keyboard', async () => {
    const scene = new Group()
    const parts = (await workshop()).filter(node => node.getName().startsWith('Ellie'))
    const fingers = []
    for (const node of parts) {
        const part = new Object3D()
        part.name = node.getName()
        new Matrix4().fromArray(node.getWorldMatrix()).decompose(part.position,part.quaternion,part.scale)
        scene.add(part)
        if (!/(Index|Middle)_Solid$/.test(part.name)) continue
        const pos = node.getMesh()!.listPrimitives()[0].getAttribute('POSITION')!
        const points = Array.from({ length: pos.getCount() },(_,i) => new Vector3().fromArray(pos.getElement(i,[])))
        fingers.push({ part, points, lowest: Infinity })
    }
    expect(fingers).toHaveLength(4)
    const update = seatEllie(scene,new Matrix4())
    const away = new Vector3(), tip = new Vector3()
    // Measure against the inclined key plane from laptop() in ellie.py.
    const origin = new Vector3(-5.286,.696,-3.14)
    const normal = new Vector3(-Math.sin(.071),Math.cos(.071),0)
    for (let i = 0; i < 120; i++) {
        update(away,1/60,false)
        scene.updateMatrixWorld(true)
        for (const finger of fingers) {
            for (const p of finger.points) {
                tip.copy(p).applyMatrix4(finger.part.matrixWorld).sub(origin)
                finger.lowest = Math.min(finger.lowest,tip.dot(normal)-.011)
            }
        }
    }
    for (const { lowest } of fingers) expect(Math.abs(lowest)).toBeLessThan(.00025)
})

test('mobile props stay within their texture budget and retain renderable geometry', async () => {
    const io = await meshReader()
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
