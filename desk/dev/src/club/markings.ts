import { CanvasTexture } from 'three'

// Cylindrical coordinates on the two arms, before skinning. The seam
// runs along the little-finger edge. Red carries ink and green freckles.
export function markings() {
    const sheet=document.createElement('canvas')
    sheet.width=1024
    sheet.height=1024
    const c=sheet.getContext('2d')!
    c.fillRect(0,0,1024,1024)
    let seed=3952
    function random() {
        seed=(Math.imul(seed,1664525)+1013904223)>>>0
        return seed/4294967296
    }
    c.fillStyle='#00af00'
    for(let i=0;i<5800;i++) {
        const y=random()*1024
        c.globalAlpha=.16+random()*.72
        c.beginPath()
        c.arc(random()*1024,y,(.4+random()**3*1.3)*(.5+y/1024),0,Math.PI*2)
        c.fill()
    }
    c.globalAlpha=1
    c.fillStyle='#ff0000'
    c.strokeStyle='#ff0000'
    c.lineCap=c.lineJoin='round'

    // The right arm's design runs from thumb to shoulder. Keep
    // the original 320 drawing units per bone unit for both arms.
    c.save()
    c.scale(1,3.2/5.8)
    // Inner right wrist just below the chain, with the three voids cut
    // out at the same scale as the vertical strokes of the mark.
    c.save()
    c.translate(384,432)
    c.rotate(-.05)
    c.scale(10.3,10.8)
    c.fillRect(-5,-3,1,6)
    c.fillRect(4,-3,1,6)
    for (const x of [-4,2]) {
        c.fillRect(x,-3,2,1)
        c.fillRect(x,2,2,1)
    }
    c.fillRect(-2,-2,4,4)
    c.clearRect(-1,-1,2,2)
    c.restore()

    // Irregular, tapered thorn branches from the thumb up the radius.
    function branch(points: number[][]) {
        for (let i=1;i<points.length;i++) {
            const [x,y,a]=points[i-1]
            const [u,v,b]=points[i]
            const n=Math.hypot(u-x,v-y)
            const s=(y-v)/n, t=(u-x)/n
            c.beginPath()
            c.moveTo(x+s*a,y+t*a)
            c.lineTo(u+s*b,v+t*b)
            c.lineTo(u-s*b,v-t*b)
            c.lineTo(x-s*a,y-t*a)
            c.fill()
            c.beginPath()
            c.arc(x,y,a,0,2*Math.PI)
            c.fill()
        }
    }
    branch([[296,40,.2],[292,67,.87],[283,86,1.2],[281,113,2.1],[270,147,2.8],
        [269,177,3.8],[255,208,4.6],[251,234,5],[249,263,4],[235,300,6],
        [233,332,4],[216,358,6],[211,395,6],
        [193,432,8],[189,465,6],[168,525,6],[175,573,7],[156,651,7],[162,734,5],
        [157,770,5.5],[180,826,7],[183,866,5],[213,916,6],[224,961,6],[245,1024,5],
        [239,1094,6],[253,1137,5],[248,1212,4.4],[263,1265,6],[261,1312,5],
        [282,1408,4],[275,1481,4.8],[287,1528,4.5],[279,1569,4.1],
        [303,1620,3.9],[298,1664,3.2],[312,1709,2.3],[292,1769,.1]])
    branch([[285,55,.1],[280,83,.92],[268,117,1.2],[267,140,1.4],[269,177,3]])
    branch([[280,117,.75],[284,147,1.2],[274,197,1.8],[263,208,1],[249,262,2]])
    branch([[236,297,2],[252,330,2],[222,395,2],[194,433,1]])
    branch([[176,504,4],[195,561,2],[184,603,2],[205,661,.3]])
    branch([[171,586,3],[150,610,2],[138,658,2],[140,691,.5]])
    branch([[162,734,3],[186,786,2.5],[186,808,1.5],[211,878,.3]])
    branch([[213,916,2],[205,974,2.7],[224,1038,2],[219,1072,1.4],[229,1118,.2]])
    branch([[245,1024,3],[261,1061,2.4],[268,1114,1.7],[279,1143,.2]])
    branch([[248,1212,2.8],[231,1260,2.2],[238,1306,1.6],[222,1377,.2]])
    branch([[261,1312,3.5],[280,1349,2.6],[283,1384,1.4],[313,1454,.1]])
    branch([[275,1481,2.8],[257,1513,1.6],[255,1572,1.3],[238,1618,.2]])
    branch([[279,1569,2.2],[279,1610,2.1],[289,1644,1.7],[283,1716,.1]])
    branch([[303,1620,2.2],[318,1643,1.4],[321,1669,1.2],[338,1701,.1]])
    c.restore()

    // Looping, shaded ball-chain tattoo on the other forearm. Sample
    // equal arc lengths, so the beads don't bunch up on the turns.
    c.translate(512+384,714)
    c.rotate(.28)
    const strands=[
        'M-44 -52 C-1 -208 54 -112 64 -21 S41 148 -28 123 S-82 -5 -44 -52 Z',
        'M-85 -52 C-20 -98 62 43 75 2 C91 -54 27 -121 21 -112',
        'M-48 -57 C-81 -36 -104 53 -58 62 S73 52 21 -8 S-58 -100 -85 -52',
        'M-65 -74 C-43 -17 -46 79 -23 101 S77 9 10 5 S-50 -86 -65 -74',
    ]
    for(const d of strands) {
        const curve=document.createElementNS('http://www.w3.org/2000/svg','path')
        curve.setAttribute('d',d)
        const n=curve.getTotalLength()
        for (let t=0;t<n;t+=11.7) {
            const {x,y}=curve.getPointAtLength(t)
            c.beginPath()
            c.ellipse(x,y,5.9,6.6,0,0,Math.PI*2)
            c.lineWidth=3.1
            c.globalAlpha=.4
            c.fill()
            c.globalAlpha=.88
            c.stroke()
            c.beginPath()
            c.arc(x+1.6,y+1.9,3.8,0,Math.PI*.83)
            c.lineWidth=2.1
            c.stroke()
        }
    }
    // A repeatable mipmapped grain uses the spare blue channel.
    const surface=c.getImageData(0,0,sheet.width,sheet.height)
    for(let i=2;i<surface.data.length;i+=4) surface.data[i]=random()*255
    c.putImageData(surface,0,0)
    const texture=new CanvasTexture(sheet)
    texture.flipY=false
    texture.anisotropy=4
    return texture
}
