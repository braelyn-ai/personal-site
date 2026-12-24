import * as T from 'three'
import { noteLines, noteTitle } from '../club/sparkQuest'

// Pen strokes for the two copies of the same hastily written note. Draw
// these once instead of waiting for a handwriting font during entry.
const letters: Record<string,string> = {
    a: 'M7 6Q6 4 3 6C-1 8 0 18 7 11M7 5L7 14',
    d: 'M8 0L7 14M7 7C2 1 -2 15 3 14Q6 14 7 10',
    e: 'M1 10Q9 9 6 6C2 1 -4 18 7 13',
    f: 'M8 1C3 -2 2 4 2 8L2 17M0 6L7 5',
    g: 'M7 6C1 2 -2 15 3 14L7 10M7 5Q9 24 1 18',
    h: 'M2 0L1 14Q4 4 6 5Q8 5 8 14',
    i: 'M2 6L2 14M2 1v.4',
    k: 'M2 0L1 14M8 5L2 10L8 14',
    l: 'M2 0Q0 15 3 14',
    m: 'M1 5L1 14C2 4 7 2 6 14C7 3 12 3 12 14',
    n: 'M1 5L1 14C3 3 8 1 8 14',
    o: 'M5 5C0 4 -1 14 4 14C10 14 9 5 5 5Z',
    p: 'M1 5L1 19M2 8C7 0 12 14 2 14',
    r: 'M1 5L1 14Q2 4 7 5',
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
    c.translate(0,15)
    c.rotate(-.045)
    c.lineJoin = c.lineCap = 'round'
    c.strokeStyle = '#281d38'
    const stroke = (path: string) => c.stroke(new Path2D(path))
    function write(line: string, x: number, y: number, size: number, weight: number) {
        c.save()
        c.translate(x,y)
        c.scale(size,size)
        c.lineWidth = weight
        for (const [i,l] of [...line].entries()) {
            if (l !== ' ') {
                c.save()
                c.transform(1,.052*Math.cos(i),-.095,1,1.3,Math.sin(i*1.72+y)*.56)
                stroke(letters[l])
                c.restore()
            }
            c.translate(l === 'i' || l === 'l' ? 5 : l === 'w' || l === 'm' ? 14 : l === ' ' ? 6 : 10,0)
        }
        c.restore()
    }
    write(noteTitle[0],26,25,4.87,1.93)
    write(noteTitle[1],52,122,4.87,1.93)
    // A little pen sketch of a surface-discharge plug in the margin.
    c.save()
    c.translate(380,168)
    c.rotate(-.62)
    c.lineWidth = 4
    stroke('M-7 -64H7L6 -51H10V-13H-10V-51H-6Z M-11 -45H11M-11 -39H11M-11 -33H11M-11 -27H11')
    stroke('M-19 -13H19L21 5H-21Z M-8 -13V5 M9 -13V5 M-15 5V13 M15 5V13 M-20 14H20V19H-20Z')
    stroke('M-12 21V56H12V21 M-13 30L13 24M-13 37L13 31M-13 44L13 38M-13 51L13 45M-5 57V61H5V57')
    c.restore()
    for (const [j,line] of noteLines.entries()) write(line,[38,17,45][j],267+66*j,2.77,1.66)
    c.strokeStyle = '#b63728'
    c.lineWidth = 6
    stroke('M40 232Q151 219 287 226L125 234')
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
    // The flat right panel is x=1.486 in the CRT's frame. Place the
    // whole glue strip behind the raised front bezel (z=-.8). Only the
    // free lower edge lifts away from the plastic.
    const desk = new T.Mesh(geometry,new T.MeshBasicMaterial({ map:texture, color:0xeee0ca, side:T.DoubleSide }))
    desk.name = 'Desk TODO'
    const width = .66
    const yaw = .3
    const normal = new T.Vector3(Math.cos(yaw),0,-Math.sin(yaw))
    const rest = new T.Quaternion().setFromEuler(new T.Euler(0,yaw+Math.PI/2,-.038,'YXZ'))
    const origin = new T.Vector3(1.495,0,-1.32).applyAxisAngle(new T.Vector3(0,1,0),yaw)
        .add(new T.Vector3(-4,3.105,0))
    desk.scale.setScalar(width)
    desk.position.copy(origin)
    desk.quaternion.copy(rest)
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
        // Ease the apparent size in screen space as the sheet turns.
        // Frame it by the shorter axis so it also fits on a phone.
        const depth = width/(.94*Math.min(1,camera.aspect)*Math.tan(camera.fov*Math.PI/360))
        forward.set(0,0,-1).applyQuaternion(camera.quaternion)
        const start = Math.max(depth,desk.position.subVectors(origin,camera.position).dot(forward))
        const along = t*start/(t*start+(1-t)*depth)
        desk.position.copy(origin).lerp(forward.multiplyScalar(depth).add(camera.position),along)
        const lift = Math.sin(Math.PI*along)
        desk.position.addScaledVector(normal,.28*lift)
        desk.position.y += .17*lift
        desk.quaternion.slerpQuaternions(rest,target.copy(camera.quaternion).multiply(tilt),along)
    }
    const dash = new T.Mesh(geometry,new T.MeshBasicMaterial({ map:texture, color:0xe9e0ca, side:T.DoubleSide }))
    dash.name = 'RX-7 TODO'
    dash.position.set(.054,.806,.15)
    dash.rotation.set(-.19,Math.PI,.08,'YXZ')
    dash.scale.setScalar(.141)
    return { desk, dash, update }
}
