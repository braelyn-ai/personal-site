import { CanvasTexture, SRGBColorSpace } from 'three'

// Screen printing between the knobs. Coordinates match console.py in mm,
// seen from the DJ's side. All controls, tracks' caps and LEDs are geometry.
export function mixerPrint() {
    const paper = document.createElement('canvas')
    paper.width = 1008
    paper.height = 1170
    const c = paper.getContext('2d')!
    c.scale(3,3)
    c.fillStyle = '#fff'
    c.fillRect(0,0,336,390)
    c.fillStyle = c.strokeStyle = '#14141a'
    c.textAlign = 'center'
    c.lineCap = 'round'
    function line(x: number, y: number, ex: number, ey: number, width = .68) {
        c.beginPath()
        c.moveTo(x,y)
        c.lineTo(ex,ey)
        c.lineWidth = width
        c.stroke()
    }
    function text(label: string, x: number, y: number, size = 3.8) {
        c.font = 'bold ' + size + 'px Arial, sans-serif'
        c.fillText(label,x,y)
    }
    function scale(x: number, y: number, radius = 9) {
        const shadow = c.createRadialGradient(x+1,y+1,2,x+1,y+1,radius+4)
        shadow.addColorStop(0,'rgba(8,9,14,.9)')
        shadow.addColorStop(1,'rgba(8,9,14,0)')
        c.save()
        c.fillStyle = shadow
        c.fillRect(x-13,y-13,28,28)
        c.restore()
        for (let i=-5;i<=5;i++) {
            const a = i*.475
            const r = radius+1
            const stop = r + (i%5===0 ? 2.8 : 1.4)
            line(x+r*Math.sin(a),y-r*Math.cos(a),x+stop*Math.sin(a),y-stop*Math.cos(a),i ? .52 : 1)
        }
    }

    text('ALLEN & HEATH',168,15,10.4)
    for (const [i,x] of [30,65,136,171,206,241].entries()) {
        const a = i<2
        if (x!==30) line(x-20,20,x-20,103)
        line(x-20,106,x-20,205)
        c.lineWidth = .78
        c.strokeRect(x-20,19,6,6)
        text(a ? 'AB'[i] : String(i-1),x-17,24,4.7)
        for (const y of [26,50]) {
            scale(x,y,6)
            text(y===26?'SEND 1':'SEND 2',x, y-9)
        }
        line(x-11,26,x-11,39)
        line(x-11,39,x-4,39)
        text('PRE',x+6,40)
        text(a ? 'MIC':'PHONO',x+8,68,3.2)
        text('USB 1',x+8,74,3.2)
        text('USB 2',x+8,79,3.2)
        scale(x-3,96,7)
        text('GAIN',x-3,85)
        for (const [j,label] of ['HI','HI MID','LO MID','LO'].entries()) {
            const y = 117+j*25
            scale(x-3,y)
            text(a && j===1?'FREQ':label,x-13,y-7,3.1)
        }
        text('CUE',x-12,a?227:239)
        text(a?'FILTER':'X / Y',x+6,213,3.1)
        if (!a) text('FILTER',x+8,223,3)
        const top = a?249:259
        line(x,top,x,top+80,3.6)
        for (let j=0;j<=16;j++) line(x-5,top+5*j,x-(j%4===0?10:8),top+5*j)
        text(a ? 'AB'[i] : String(i-1),x-15,top+72,7)
    }
    for (const y of [30,101]) {
        text(y===30?'C':'D',82,y,6)
        scale(96,y+23,7)
        text('LEVEL',107,y+17)
        text('CUE',84,y+43)
    }
    for (const x of [97,273]) {
        text('CRUNCH',x,170)
        scale(x,182,7)
        scale(x,208)
        text('MILD',x-9,219)
        text('WILD',x+9,219)
        line(x-17,206,x-17,358)
        line(x-17,358,x-11,358)
        for (const [i,label] of ['HPF','BPF','LPF'].entries()) text(label,x-11,231+i*23)
        text('FREQ',x-10,307)
        scale(x,314)
        text(x===97?'FILTER 1':'FILTER 2',x,360,4.1)
    }
    line(154,365,220,365,3.3)
    text('X',149,367,6)
    text('Y',225,367,6)
    for (const [i,x] of [24,46,69].entries()) {
        scale(x,369,6)
        text(['1 2 3 4','CUE / MIX','PHONES'][i],x,382,3)
    }
    for (const [i,z] of [26,52,98,106,130,148,169,226,281,308].entries()) {
        text(['MASTER 1','MASTER 2','STEREO / MONO','HI','MID','LO','BOOTH','CHANNEL','CUE / MIX','PHONES'][i],312,z-9)
        if (i!==2 && i!==7) scale(312,z,6)
    }
    line(293,18,293,98)
    text('MIDI',272,33,4.4)
    for (let i=0;i<12;i++) text(String(12-i*3),272,87.6+i*5.45,3)
    text('L   PK   R',272,156)
    c.font = 'italic bold 16px Arial, sans-serif'
    c.fillText('XONE',47,352)
    c.fillText(':96',272,73)
    const surface = new CanvasTexture(paper)
    surface.anisotropy = 4
    return surface
}

// One screen print for both booths and the hi-fi. The paper labels are
// packed beneath the platter on the same texture. See turntable.py.
let deck: CanvasTexture | undefined
export function turntablePrint() {
    if (deck) return deck
    const paper = document.createElement('canvas')
    paper.width = 1356
    paper.height = 1056
    const c = paper.getContext('2d')!
    c.scale(3,3)
    const ink = '#e6e5e2'
    c.textAlign = 'center'
    c.fillStyle = '#36383d'
    c.fillRect(0,0,452,352)
    function text(label: string, x: number, y: number, size = 3.6, color = ink) {
        c.fillStyle = color
        c.font = 'bold ' + size + 'px Arial, sans-serif'
        c.fillText(label,x,y)
    }
    function recess(x:number, z:number, r:number) {
        const shadow = c.createRadialGradient(x+2,z+2,r-.8,x,z,r+7)
        shadow.addColorStop(0,'rgba(1,1,6,.86)')
        shadow.addColorStop(1,'rgba(1,1,6,0)')
        c.fillStyle = shadow
        c.fillRect(x-r-9,z-r-9,2*r+18,2*r+18)
    }
    for (const [x,z,r] of [[180,176,168],[385,94,50],[29,324,19],[27,280,15],[37,36,22],
                             [378,302,9],[413,181,9],[260,334,9],[317,29,6],[384,163,6]]) recess(x,z,r)
    text('OFF     ON',26,260,3.8)
    text('START / STOP',29,349,3.4)
    text('RPM',83,324)
    text('33',73,344)
    text('45',97,344)
    text('78',85,349,3.2)
    text('REVERSE',413,168)
    text('QUARTZ',376,317)
    text('PITCH ADJUST',415,193)
    text('± 8',401,347)
    text('± 16',427,347)
    text('TEMPO RANGE',415,326)
    for (let i=-8; i<=8; i++) {
        const y = 258 + i*7.16
        const w=i%2 ? 3 : 6
        c.fillStyle = i ? '#c1c2c7' : '#3fafff'
        c.fillRect(400-w,y-.4,w,.8)
        if (!(i%2)) text((i>0?'+':'')+i,389,y+1.5,4)
        c.fillRect(425,y-.33,w,.67)
    }
    c.strokeStyle = ink
    c.lineWidth = .55
    c.beginPath()
    c.arc(328,337,5.3,0,Math.PI*2)
    c.moveTo(324,340)
    c.lineTo(328,332)
    c.lineTo(332,340)
    c.lineTo(329.4,340)
    c.lineTo(328,337)
    c.lineTo(326.7,340)
    c.closePath()
    c.stroke()
    text('audio-technica',356,339.6,6.1)
    text('AT-LP140XP',337,347,3.65)
    text('DIRECT DRIVE',365,347,3.1)
    for (const i of [0,1]) {
        c.save()
        c.translate(123+i*114,176)
        c.fillStyle = i ? '#90c8c0' : '#dc552a'
        c.fillRect(-53,-53,106,106)
        c.fillStyle = '#171a20'
        for(let k=0;k<8;k++) c.fillRect(-47,-38+k*2,48+(k%4)*6,1)
        c.fillRect(-43,-9,20,1.3)
        text(i?'B':'A',-33,5,14,'#171a20')
        text(i?'142':'128',30,1,6,'#171a20')
        text('BPM',30,7,5,'#171a20')
        text(i?'SPHINX':'AFTERHOURS',0,25,i?14:10,'#171a20')
        text(i?'DAX J':'BERLIN',0,32,5.1,'#171a20')
        c.lineWidth = .5
        c.strokeStyle = '#171a20'
        for(const r of [12,43,45]) {
            c.beginPath()
            c.arc(0,0,r,0,Math.PI*2)
            c.stroke()
        }
        c.restore()
    }
    deck = new CanvasTexture(paper)
    deck.name = 'AT-LP140XP · screen print and vinyl labels'
    deck.colorSpace = SRGBColorSpace
    deck.anisotropy = 4
    deck.flipY = false
    return deck
}
