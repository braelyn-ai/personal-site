import * as T from 'three'

// The vanity reflects the static bedroom. Frame the reflected camera
// tightly around the glass so only the small oval needs a second pass.
export function vanityMirror(building: T.Scene, renderer: T.WebGLRenderer, mobile: boolean) {
    const glass = building.getObjectByName('LookingGlass_Solid')
    if (!(glass instanceof T.Mesh)) return
    const room = building.getObjectByName('Bedroom_Solid')
    if (!room) return
    const view = new T.PerspectiveCamera()
    view.layers.set(4)
    room.layers.enable(4)
    building.getObjectByName('Bedroom_Glass')?.layers.enable(4)
    building.getObjectByName('Wardrobe_Solid')?.layers.enable(4)
    building.getObjectByName('Loft_Solid')?.layers.enable(4)
    glass.updateWorldMatrix(true,false)
    const { position, normal } = glass.geometry.attributes
    const n = new T.Vector3().fromBufferAttribute(normal,0).transformDirection(glass.matrixWorld)
    n.y = 0
    n.normalize()
    const right = new T.Vector3().crossVectors(n,view.up)
    const points = Array.from({length:position.count}, (_,i) =>
        new T.Vector3().fromBufferAttribute(position,i).applyMatrix4(glass.matrixWorld))
    const center = new T.Box3().setFromPoints(points).getCenter(new T.Vector3())
    const offsets = points.map(p => p.sub(center))
    const w = Math.max(...offsets.map(p => Math.abs(p.dot(right))))
    const h = Math.max(...offsets.map(p => Math.abs(p.y)))
    const uv = offsets.flatMap(p => [.5+.5*p.dot(right)/w, .5+.5*p.y/h])
    glass.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    const height = mobile ? 144 : 256
    const target = new T.WebGLRenderTarget(Math.round(height*w/h),height)
    glass.material = new T.MeshBasicMaterial({ map:target.texture, color:0xe9e1eb, side:T.DoubleSide })
    view.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(right,view.up,n.clone().negate()))
    const last = new T.Vector3(Infinity,0,0)
    const offset = new T.Vector3()
    const frustum = new T.Frustum(), vp = new T.Matrix4()
    renderer.domElement.addEventListener('webglcontextrestored', () => { last.x=Infinity })

    return function reflect(camera: T.Camera) {
        const eye = camera.position
        if (eye.distanceToSquared(last) < .004) return
        offset.subVectors(eye,center)
        const distance = offset.dot(n)
        if (distance < .01) return
        camera.updateMatrixWorld()
        frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
        if (!frustum.intersectsObject(glass)) return
        // At the glass, a point reflected through the surface has exactly
        // the same horizontal and vertical offsets as the real eye.
        const x = -offset.dot(right), y = -offset.y
        view.position.copy(eye).addScaledVector(n,-2*distance)
        view.projectionMatrix.makePerspective(x-w,x+w,y+h,y-h,distance,distance+90)
        view.projectionMatrixInverse.copy(view.projectionMatrix).invert()
        const previous = renderer.getRenderTarget()
        try {
            renderer.setRenderTarget(target)
            renderer.clear()
            renderer.render(building,view)
            last.copy(eye)
        } finally {
            renderer.setRenderTarget(previous)
        }
    }
}
