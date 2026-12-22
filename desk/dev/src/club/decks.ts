import { CanvasTexture } from 'three'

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
