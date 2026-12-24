import * as T from 'three'
import { todo } from '../club/sparkQuest'

// Pen strokes for the two copies of the same hastily written note. Draw
// these once instead of waiting for a handwriting font during entry.
const letters: Record<string,string> = {
    T: 'M0 1L11 0M5 1L5 14',
    O: 'M6 0C0 0 -2 14 5 14C12 14 12 0 6 0Z',
    D: 'M1 1L1 14M0 1C13 -2 13 14 1 14',
    ':': 'M3 6v.4M3 13v.4',
    a: 'M7 6Q6 4 3 6C-1 8 0 18 7 11M7 5L7 14',
    c: 'M7 6C2 1 -3 18 7 13',
    d: 'M8 0L7 14M7 7C2 1 -2 15 3 14Q6 14 7 10',
    e: 'M1 10Q9 9 6 6C2 1 -4 18 7 13',
    f: 'M2 17L3 5Q4 -1 8 1M0 7L7 6',
    g: 'M7 6C1 2 -2 15 3 14L7 10M7 5Q9 24 1 18',
    h: 'M2 0L1 14Q4 4 6 5Q8 5 8 14',
    i: 'M2 6L2 14M2 1v.4',
    k: 'M2 0L1 14M8 5L2 10L8 14',
    l: 'M2 0Q0 15 4 14',
    n: 'M1 5L1 14C3 3 8 1 8 14',
    o: 'M5 5C0 4 -1 14 4 14C10 14 9 5 5 5Z',
    p: 'M1 5L1 19M2 8C7 0 12 14 2 14',
    r: 'M1 5L1 14Q3 4 7 6',
    s: 'M7 6Q3 4 1 7C-1 10 8 9 7 12Q6 15 1 13',
    t: 'M4 1Q1 15 6 14M0 6L8 5',
    u: 'M1 5C0 18 6 15 7 8M7 5L8 14',
    w: 'M1 5Q2 22 6 8Q9 22 12 5',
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
    const lines = todo.replace(': ',':\n').replace('spark ','spark\n').replace('lost ','lost\n').split('\n')
    for (const [j,line] of lines.entries()) {
        const advance = (l: string) => 'i:l'.includes(l) ? 5 : l === 'w' || j === 0 ? 13 : l === ' ' ? 6 : 10
        const scale = Math.min(j === 0 ? 5.2 : 4.65,443/[...line].reduce((sum,l) => sum+advance(l),0))
        c.save()
        c.translate(31+j%2*4,[27,164,258,358][j])
        c.scale(scale,scale)
        for (const [i,l] of [...line].entries()) {
            if (l !== ' ') {
                c.save()
                c.transform(1,.052*Math.cos(i),-.095,1,1.3,Math.sin(i*1.72+j)*.58)
                c.lineWidth = j === 0 ? 2 : 1.65
                c.stroke(new Path2D(letters[l]))
                c.restore()
            }
            c.translate(advance(l),0)
        }
        c.restore()
    }
    c.strokeStyle = '#be3b21'
    c.lineWidth = 6
    c.stroke(new Path2D('M30 118Q176 108 313 119L126 126'))
    const texture = new T.CanvasTexture(sheet)
    texture.colorSpace = T.SRGBColorSpace
    texture.anisotropy = 4
    return texture
}

export function stickyNotes() {
    const geometry = new T.PlaneGeometry(1,1,9,12)
    const p = geometry.attributes.position
    for (let i=0;i<p.count;i++) {
        const edge = Math.max(0,.15-p.getY(i))
        p.setZ(i,edge*edge*(.12+.09*p.getX(i)))
    }
    geometry.computeVertexNormals()
    const texture = paper()
    const desk = new T.Mesh(geometry,new T.MeshBasicMaterial({ map:texture, color:0xdbc2ae, side:T.DoubleSide }))
    desk.name = 'Desk TODO'
    desk.position.set(.13,.027,1.74)
    desk.rotation.set(-Math.PI/2,.016,-.105,'YXZ')
    desk.scale.setScalar(1.33)
    const dash = new T.Mesh(geometry,new T.MeshBasicMaterial({ map:texture, color:0xe9e0ca, side:T.DoubleSide }))
    dash.name = 'RX-7 TODO'
    dash.position.set(.054,.806,.15)
    dash.rotation.set(-.19,Math.PI,.08,'YXZ')
    dash.scale.setScalar(.141)
    return { desk, dash }
}
