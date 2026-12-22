import { expect, test } from 'bun:test'
import { Mesh, PerspectiveCamera, PlaneGeometry, Scene, Vector3, type WebGLRenderer } from 'three'
import { vanityMirror } from '../dev/src/home/mirror'

test('the oval reflects from the eye on the landing and stays aligned as the eye moves', () => {
    const building = new Scene()
    building.rotation.y = Math.PI/2
    building.position.set(-74,-27,79)
    building.scale.setScalar(8)
    const room = new Mesh()
    room.name = 'Bedroom_Solid'
    const mirror = new Mesh(new PlaneGeometry(.78,1))
    mirror.name = 'LookingGlass_Solid'
    mirror.position.set(-1.36,5,-15)
    mirror.rotation.y = -1.26
    building.add(room,mirror)
    let passes = 0
    const eye = new PerspectiveCamera(65,1.67,.08,300)
    const renderer = {
        domElement: new EventTarget(),
        getRenderTarget: () => null,
        setRenderTarget() {},
        clear() {},
        render(scene: Scene, camera: PerspectiveCamera) {
            passes++
            expect(scene).toBe(building)
            expect(camera.layers.test(room.layers)).toBe(true)
            expect(camera.layers.test(mirror.layers)).toBe(false)
            camera.updateMatrixWorld()
            const relative = mirror.worldToLocal(eye.position.clone())
            relative.z *= -1
            expect(mirror.localToWorld(relative).distanceTo(camera.position)).toBeLessThan(.0001)
            for (const x of [-1,1]) for (const y of [-1,1]) {
                const projection = mirror.localToWorld(new Vector3(x*.39,y*.5,0)).project(camera)
                expect(projection.x).toBeCloseTo(-x,5)
                expect(projection.y).toBeCloseTo(y,5)
            }
        },
    } as unknown as WebGLRenderer
    const update = vanityMirror(building,renderer,true)!
    for (const x of [-6.6,-5.7,-4.5]) {
        eye.position.copy(building.localToWorld(new Vector3(x,5.145,-12)))
        eye.lookAt(mirror.getWorldPosition(new Vector3()))
        update(eye)
        update(eye)
    }
    expect(passes).toBe(3)
    eye.position.x += 1
    eye.rotateY(Math.PI)
    update(eye)
    expect(passes).toBe(3)
})
