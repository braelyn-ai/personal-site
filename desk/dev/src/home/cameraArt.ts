// The camera shelf shares a 728 × 456 patch of the workshop sheet.
// Transparent lens lettering sits on the retaining ring, over real glass.
export function cameraArt(c: CanvasRenderingContext2D) {
    const ink = '#12151a', chalk = '#f1f0eb', red = '#d52a21'
    const type = (text: string, x: number, y: number, w: number, h: number, color = ink, font = 'bold 100px Arial') => {
        c.save()
        c.font = font
        const m = c.measureText(text)
        const above = m.actualBoundingBoxAscent, below = m.actualBoundingBoxDescent
        c.translate(x, y)
        c.scale(w / m.width, h / (above + below || 73))
        c.fillStyle = color
        c.fillText(text, 0, above)
        c.restore()
    }
    const fill = (x: number, y: number, w: number, h: number, color: string) => {
        c.fillStyle = color
        c.fillRect(x, y, w, h)
    }
    c.save()
    c.textAlign = 'left'
    c.textBaseline = 'alphabetic'
    type('FUJIFILM',1334,793,212,36)
    type('Nikon',1564,793,126,37)
    type('MINOLTA',1707,794,194,34,chalk,'100px Arial')
    type('X-T5',1918,798,112,26)
    type('OLYMPUS',1334,1024,192,32)
    type('µ[mju:]-II',1369,1062,124,32,ink,'italic 100px Georgia, serif')
    type('GR',1543,1024,74,46,'#c7cace')
    type('α-7',1633,1024,82,34,chalk)
    type('A  125  1.4',1730,1023,126,23,ink,'bold 100px monospace')
    type('– · · · 0 · · · +     [24]',1730,1051,126,13)
    type('35mm 1:2.8',1953,1023,78,15,red)
    // Engraved hot shoe cover on the green GR III.
    type('GRow',1956,1050,76,19,chalk)
    type('iNG',1956,1072,76,22,chalk)

    function ring(x: number, y: number, size: number, upper: string, lower: string, color: string) {
        c.save()
        c.translate(x+size/2,y+size/2)
        c.scale(size/168,size/168)
        c.fillStyle = color
        c.textAlign = 'center'
        c.font = 'bold 11px Arial'
        for (const [label,side] of [[upper,-1],[lower,1]] as const) {
            for (let j=0;j<label.length;j++) {
                c.save()
                c.rotate(-side * (j-(label.length-1)/2) * .112)
                c.fillText(label[j],0,side*72+4)
                c.restore()
            }
        }
        c.restore()
    }
    ring(1328,842,168,'FUJINON ASPHERICAL LENS','XF 35mm 1:2 R WR   Ø43',chalk)
    ring(1506,842,168,'M I N O L T A','AF 50mm 1:1.4   Ø49 JAPAN',chalk)
    ring(1684,842,168,'N I K K O R   3182987','50mm  1:1.8    NIKON',chalk)
    ring(1862,842,168,'','GR LENS  f=18.3mm 1:2.8','#aeb6c4')
    ring(1866,1020,76,'OLYMPUS LENS','35mm  1:2.8',ink)

    // Carton ends, including the film reminder in the FE's back door.
    fill(1328,1106,108,116,'#ffb71c')
    fill(1328,1149,108,26,'#a51422')
    type('Kodak',1334,1114,94,26,red)
    type('PORTRA 400',1334,1155,95,14,chalk)
    type('135  •  36',1336,1194,85,15)
    fill(1444,1106,106,116,chalk)
    fill(1444,1106,106,28,ink)
    type('ILFORD',1450,1111,94,19,chalk)
    type('HP5',1449,1142,78,38)
    type('+',1530,1142,17,18,'#40844c')
    fill(1444,1188,106,20,'#196d46')
    type('400  FILM',1450,1192,94,12,chalk)
    const speeds = ['A','1','2','4','8','15','30','60','125','250','500','1K','2K','B']
    const discs = [
        ['P','A','S','M','1','2','3','AUTO'],
        speeds,
        ['A','80','100','200','400','800','1600','3200','6400','H'],
        speeds,
    ]
    for (const [i,marks] of discs.entries()) {
        c.save()
        c.translate(i===3 ? 1986 : 1616+i*124,1164)
        c.textAlign = 'center'
        c.font = 'bold '+[15,12,11,12][i]+'px Arial'
        for (const mark of marks) {
            c.fillStyle = mark==='A' ? red : i===1 || i===2 ? ink : chalk
            c.fillText(mark,0,-38)
            c.fillRect(-1,-33,2,6)
            c.rotate(2*Math.PI/marks.length)
        }
        c.restore()
    }
    c.restore()
}
