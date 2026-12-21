import { CanvasTexture, SRGBColorSpace } from 'three'

// This sheet is shared by the smaller workshop decals and kitchen labels.
// See scripts/club/home/ for the corresponding cut lines, in pixels.
export function details() {
    const sheet = document.createElement('canvas')
    sheet.width = 2048
    sheet.height = 1536
    const c = sheet.getContext('2d')!
    const ink = '#12151a', paper = '#fff6db', gold = '#ffbf40'
    function fill(x: number,y: number,w: number,h: number,color: string) {
        c.fillStyle = color
        c.fillRect(x,y,w,h)
    }
    function circle(x: number,y: number,r: number,color: string) {
        c.fillStyle = color
        c.beginPath()
        c.arc(x,y,r,0,Math.PI*2)
        c.fill()
    }
    function type(str: string,x: number,y: number,w: number,h: number,color: string,font = 'bold 100px Arial',skew = 0) {
        c.save()
        c.font = font
        const m = c.measureText(str)
        c.translate(x+skew*h,y+h*.96)
        c.transform((w-Math.abs(skew)*h)/Math.max(1,m.width),0,-skew*h/70,h/73,0,0)
        c.fillStyle = color
        c.fillText(str,0,0)
        c.restore()
    }
    function shape(path: string,color: string) {
        c.fillStyle = color
        c.fill(new Path2D(path))
    }

    const cuts = [
        ['CHEDDAR','SHARP   /   18 MONTHS','#a22f16','#ffd263'],
        ['STILTON','ENGLISH BLUE','#22446c','#eeeee8'],
        ['Brie','DE MEAUX','#f8eaca','#24614b'],
        ['GOUDA','HOLLAND','#d3321c','#fff0ca'],
        ['Chèvre','LAIT DE CHÈVRE','#cee2ae','#175339'],
        ['REGGIANO','PARMIGIANO','#54271c','#ffbe55'],
        ['EMMENTAL','SWITZERLAND','#fff0cb','#c52620'],
        ['Burrata','P U G L I A','#f3efe0','#2d599e'],
    ]
    for (const [i,[name,region,bg,fg]] of cuts.entries()) {
        const x = i*256
        fill(x+5,3,246,90,bg)
        for (const y of [10,85]) fill(x+14,y,228,2,fg)
        type(name,x+24,18,208,39,fg,'bold 100px Georgia, serif',i%3===2?.2:0)
        type(region,x+50,63,156,13,fg)
        circle(x+80,176,70,bg)
        circle(x+80,176,65,fg)
        circle(x+80,176,62,bg)
        type(name,x+27,162,106,23,fg,'bold 100px Georgia, serif')
        type(region,x+45,194,70,10,fg)
        for (let j=-1;j<2;j++)circle(x+80+j*14,139+6*Math.abs(j),4,fg)
        type('•   250 g   •',x+59,213,42,8,fg)
    }
    // A row of tiny Polaroids. The rotary emblem echoes the workshop.
    for (let i=0;i<3;i++) {
        c.save()
        c.translate(163+256*i,113)
        fill(0,0,88,59,paper)
        fill(3,3,82,48,['#7badbf','#f0b22f','#ec6239'][i])
        if (i===0) {
            circle(63,18,9,'#fe5d37')
            shape('M3 42L29 12L37 12L83 47L3 47Z','#365e78')
            shape('M23 19L29 12H37L53 24L39 21L37 26L30 20L20 26Z',paper)
            fill(3,41,82,10,'#173857')
        } else if (i===1) {
            circle(44,26,22,ink)
            shape('M44 9Q29 15 26 35Q44 43 62 35Q60 18 44 9Z',paper)
            circle(44,27,9,ink)
        } else {
            circle(65,30,13,gold)
            shape('M3 39Q13 30 30 37T58 34L85 42V51H3Z','#283952')
            for (const x of [18,52])fill(x,11,3,33,ink)
            fill(3,29,82,2,ink)
            c.strokeStyle = ink
            c.stroke(new Path2D('M3 22Q14 20 20 11Q36 39 53 11Q63 27 85 25'))
        }
        c.restore()
    }
    type('Gelato',1384,279,428,70,'#947846','italic bold 100px Georgia, serif',.08)
    const texture = new CanvasTexture(sheet)
    texture.flipY = false
    texture.anisotropy = 4
    texture.colorSpace = SRGBColorSpace
    texture.name = 'Workshop decals'
    return texture
}
