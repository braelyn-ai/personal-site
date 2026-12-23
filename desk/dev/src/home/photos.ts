import { Box3, Vector3, type Camera, type Mesh, type Object3D } from 'three'
import { entrance } from './plan'

// Contact Sheet is a discovery on foot. Frame both prints from the
// printed side of the post for a moment, with no click or focus change.
export function contactSheet(building: Object3D) {
    const driver = building.getObjectByName('DriverPrint_Print') as Mesh
    const hood = building.getObjectByName('HoodPrint_Print') as Mesh
    if (!driver || !hood) return
    driver.updateWorldMatrix(true, false)
    hood.updateWorldMatrix(true, false)
    const centers = [driver, hood].map(print => new Box3().setFromObject(print).getCenter(new Vector3()))
    const front = new Vector3().fromBufferAttribute(driver.geometry.getAttribute('normal'), 0)
        .transformDirection(driver.matrixWorld)
    const offset = new Vector3()
    let framed = 0

    return (camera: Camera, dt: number) => {
        offset.subVectors(camera.position, centers[0])
        if (offset.lengthSq() > (1.6 * entrance.units) ** 2 || offset.normalize().dot(front) < .55) {
            framed = 0
            return false
        }
        camera.updateMatrixWorld()
        const inView = centers.every(center => {
            const { x, y, z } = offset.copy(center).project(camera)
            return z > -1 && z < 1 && Math.abs(x) < .54 && Math.abs(y) < .68
        })
        framed = inView ? framed + dt : 0
        return framed >= .8
    }
}
