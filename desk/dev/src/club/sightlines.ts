import { Box3, Vector3, type Frustum } from 'three'

// Clip the view back into the club against both gaps in the stage wall.
// A second wall screens the washroom from each aisle. Work in X/Z so
// looking up or tilting the phone can't cut off the top of a doorway.
export function sightlines() {
    const openings = [-1,1].map(side=>({ side,box:new Box3(),low:36,high:46 }))
    const eye = new Vector3()
    const door = 119.5
    let behind = false
    function update(point: Vector3, frustum: Frustum) {
        eye.copy(point)
        behind = eye.z>121
        if (!behind) return
        for(const entry of openings) {
            const s=entry.side
            const gap = eye.z-132.32
            // The screen starts at |x|=29.45. Leave a small margin around
            // the jambs for oblique views and the bevels on the hardware.
            const high = gap>0 ? Math.min(46,29.8+(29.8-s*eye.x)*(132.32-door)/gap) : 46
            const a=s*35.7,b=s*high
            entry.box.min.set(Math.min(a,b),-27.5,118.84)
            entry.box.max.set(Math.max(a,b),-6.64,120.17)
            entry.high=high>35.7 && frustum.intersectsBox(entry.box) ? high : 0
            entry.low=35.7
        }
    }
    function visible(bounds: Box3) {
        if (!behind || bounds.max.z>=door) return true
        const near=(door-bounds.max.z)/(eye.z-door)
        const far=(door-bounds.min.z)/(eye.z-door)
        for(const {side,low,high} of openings) {
            if (!high) continue
            const x=side*eye.x
            const left=low+(low-x)*(low<x?far:near)
            const right=high+(high-x)*(high>x?far:near)
            const a=side*left,b=side*right
            if (Math.min(a,b)<=bounds.max.x && Math.max(a,b)>=bounds.min.x) return true
        }
        return false
    }
    return { update, visible }
}
