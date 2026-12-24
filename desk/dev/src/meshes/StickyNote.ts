import * as T from 'three'
import { noteLines } from '../club/sparkQuest'

// Pen strokes for the two copies of the same hastily written note. Draw
// these once instead of waiting for a handwriting font during entry.
const letters: Record<string,string> = {
    a: 'M7 6Q6 4 3 6C-1 8 0 18 7 11M7 5L7 14',
    d: 'M8 0L7 14M7 7C2 1 -2 15 3 14Q6 14 7 10',
    e: 'M1 10Q9 9 6 6C2 1 -4 18 7 13',
    g: 'M7 6C1 2 -2 15 3 14L7 10M7 5Q9 24 1 18',
    h: 'M2 0L1 14Q4 4 6 5Q8 5 8 14',
    i: 'M2 6L2 14M2 1v.4',
    m: 'M1 5L1 14C2 4 7 2 6 14C7 3 12 3 12 14',
    n: 'M1 5L1 14C3 3 8 1 8 14',
    o: 'M5 5C0 4 -1 14 4 14C10 14 9 5 5 5Z',
    p: 'M1 5L1 19M2 8C7 0 12 14 2 14',
    s: 'M7 6Q3 4 1 7C-1 10 8 9 7 12Q6 15 1 13',
    t: 'M4 1Q1 15 6 14M0 6L8 5',
    u: 'M1 5C0 18 6 15 7 8M7 5L8 14',
    w: 'M1 5Q2 22 6 8Q9 22 12 5',
    y: 'M1 5Q2 21 8 6C8 18 5 23 0 18',
}

function paper() {
    const sheet = document.createElement('canvas')
    sheet.width = sheet.height = 512
    const c = sheet.getContext('2d')!
    const tint = c.createLinearGradient(64,0,124,512)
    tint.addColorStop(0,'#edd15f')
    tint.addColorStop(.31,'#fff093')
    tint.addColorStop(.83,'#fada63')
    tint.addColorStop(1,'#ffec93')
    c.fillStyle = tint
    c.fillRect(0,0,512,512)
    c.translate(0,14)
    c.rotate(-.048)
    c.lineJoin = c.lineCap = 'round'
    c.strokeStyle = '#281d38'
    for (const [j,line] of noteLines.entries()) {
        const advance = (l: string) => l === 'i' ? 5 : l === 'w' || l === 'm' ? 14 : l === ' ' ? 6 : 10
        const scale = Math.min(4.55,446/[...line].reduce((sum,l) => sum+advance(l),0))
        c.save()
        c.translate([36,32,20,45][j],46+100*j)
        c.scale(scale,scale)
        for (const [i,l] of [...line].entries()) {
            if (l !== ' ') {
                c.save()
                c.transform(1,.052*Math.cos(i),-.095,1,1.3,Math.sin(i*1.72+j)*.58)
                c.lineWidth = 1.65
                c.stroke(new Path2D(letters[l]))
                c.restore()
            }
            c.translate(advance(l),0)
        }
        c.restore()
    }
    c.strokeStyle = '#be3b21'
    c.lineWidth = 6
    c.stroke(new Path2D('M118 436Q261 426 411 433L237 440'))
    const texture = new T.CanvasTexture(sheet)
    texture.colorSpace = T.SRGBColorSpace
    texture.anisotropy = 4
    return texture
}

export function stickyNotes() {
    const geometry = new T.PlaneGeometry(1,1,16,12)
    const p = geometry.attributes.position
    for (let i=0;i<p.count;i++) {
        const edge = Math.max(0,.15-p.getY(i))
        p.setZ(i,edge*edge*(.12+.09*p.getX(i)))
    }
    geometry.computeVertexNormals()
    const texture = paper()
    // The glue strip follows the CRT's right side, facing the robot arm.
    // Curl the free edge out so the note is visible from the chair.
    const sheet = geometry.clone()
    const curled = p.clone()
    for (let i=0;i<p.count;i++) {
        const u = p.getX(i)+.5, v = p.getY(i)
        const arc = T.MathUtils.clamp(u-.14,0,.38)/.27
        const free = Math.max(0,u-.52)
        const x = .27*(1-Math.cos(arc))+free*Math.sin(arc)
        const z = Math.min(.14,u)+.27*Math.sin(arc)+free*Math.cos(arc)
        curled.setXYZ(i,x-.205,v-.056*u,.402-z+.053*v+p.getZ(i)*u)
    }
    sheet.morphAttributes.position = [curled]
    const desk = new T.Mesh(sheet,new T.MeshBasicMaterial({ map:texture, color:0xeee0ca, side:T.DoubleSide }))
    desk.name = 'Desk TODO'
    const width = .66
    const rest = new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),.3)
    const origin = new T.Vector3(1.517+.205*width,0,-.35-.402*width).applyQuaternion(rest)
        .add(new T.Vector3(-4,3.11,0))
    desk.scale.setScalar(width)
    desk.position.copy(origin)
    desk.quaternion.copy(rest)
    desk.morphTargetInfluences![0] = 1
    const tilt = new T.Quaternion().setFromEuler(new T.Euler(-.055,.046,-.06))
    const target = new T.Quaternion(), forward = new T.Vector3()
    let progress = 0, last = 0
    function update(camera: T.PerspectiveCamera, reading: boolean, reduced: boolean) {
        const now = performance.now()
        const elapsed = Math.min(100,now-last)
        last = now
        if (!reading && !progress) return
        progress = reduced ? Number(reading) : T.MathUtils.clamp(progress+elapsed/(reading ? 520 : -360),0,1)
        const t = T.MathUtils.smootherstep(progress,0,1)
        // Ease the apparent size in screen space while the sheet unrolls.
        // Frame it by the shorter axis so it also fits on a phone.
        const depth = width/(.94*Math.min(1,camera.aspect)*Math.tan(camera.fov*Math.PI/360))
        forward.set(0,0,-1).applyQuaternion(camera.quaternion)
        const start = Math.max(depth,desk.position.subVectors(origin,camera.position).dot(forward))
        const along = t*start/(t*start+(1-t)*depth)
        desk.position.copy(origin).lerp(forward.multiplyScalar(depth).add(camera.position),along)
        desk.position.y += .17*Math.sin(Math.PI*along)
        desk.quaternion.slerpQuaternions(rest,target.copy(camera.quaternion).multiply(tilt),along)
        desk.morphTargetInfluences![0] = 1-along
    }
    const dash = new T.Mesh(geometry,new T.MeshBasicMaterial({ map:texture, color:0xe9e0ca, side:T.DoubleSide }))
    dash.name = 'RX-7 TODO'
    dash.position.set(.054,.806,.15)
    dash.rotation.set(-.19,Math.PI,.08,'YXZ')
    dash.scale.setScalar(.141)
    return { desk, dash, update }
}
