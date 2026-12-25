import * as THREE from 'three'
import { chair } from '../club/path'

// Both versions of the chair pack the seat, cushion and five-star base
// into one indexed mesh. Split just the indices and share the vertex data.
export function seatSwivel(pivot: THREE.Group) {
    const seat = new THREE.Group()
    seat.name = 'Desk swivel'
    pivot.add(seat)
    const base = pivot.getObjectByProperty('isMesh',true) as THREE.Mesh | undefined
    const index = base?.geometry.index
    if (!base || !index) return seat
    pivot.updateWorldMatrix(true,true)
    const position = base.geometry.getAttribute('position')
    const point = new THREE.Vector3()
    const upper: number[] = [], lower: number[] = []
    // Separate the joint under the cushion, including the small cap of
    // the column in the base. Mounted height is eight scene units.
    const top = new Uint8Array(position.count)
    for (let i=0;i<position.count;i++) {
        point.fromBufferAttribute(position,i).applyMatrix4(base.matrixWorld).sub(pivot.position)
        top[i] = Number(point.y > .25 && (point.y > .31 || Math.hypot(point.x,point.z) > .31))
    }
    for (let i=0;i<index.count;i+=3) {
        const a = index.getX(i), b = index.getX(i+1), c = index.getX(i+2)
        const group = top[a] || top[b] || top[c] ? upper : lower
        group.push(a,b,c)
    }
    const cushion = base.clone()
    cushion.geometry = new THREE.BufferGeometry()
    for (const [name,attribute] of Object.entries(base.geometry.attributes)) {
        cushion.geometry.setAttribute(name,attribute)
    }
    cushion.geometry.setIndex(upper)
    base.geometry.setIndex(lower)
    base.parent!.add(cushion)
    seat.position.z = chair.swivelZ/pivot.scale.z
    seat.attach(cushion)
    return seat
}
