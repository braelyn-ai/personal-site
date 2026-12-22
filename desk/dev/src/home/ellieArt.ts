import turtle from '../club/assets/atuin-turtle.svg?url'

const ink = '#413435'
const lines = '#5d4b48'
const wash = '#8b695b'

// Both strips unwrap at the inside of the arm. The shoulder sits on
// the left edge, the watch or bracelet on the right.
function sleeve(c: CanvasRenderingContext2D,x: number, floral: boolean) {
    c.save()
    c.translate(x,1760)
    c.beginPath()
    c.rect(-2,-2,482,260)
    c.clip()
    c.fillStyle = '#e9b596'
    c.fillRect(-2,-2,482,260)
    c.lineJoin = 'round'
    c.lineCap = 'round'
    function line(path: string,width: number,color = lines,fill?: string) {
        const p = new Path2D(path)
        if (fill) {
            c.fillStyle = fill
            c.fill(p)
        }
        c.strokeStyle = color
        c.lineWidth = width
        c.stroke(p)
    }
    function petals(x: number,y: number,r: number,n: number,petal: string,fill?: string) {
        c.save()
        c.translate(x,y)
        c.scale(r,r)
        for(let i=0;i<n;i++) {
            c.rotate(2*Math.PI/n)
            line(petal,1.8,ink,fill)
        }
        c.restore()
    }
    if (floral) {
        // Layered mandala, ray fans and leaves down the forearm.
        petals(37,156,1.38,14,'M0 -48Q-12 -54 -21 -78Q-7 -86 0 -107Q7 -86 21 -78Q12 -54 0 -48Z',wash)
        petals(37,156,1.23,14,'M0 -32Q-35 -59 0 -94Q35 -59 0 -32Z','#d4a38a')
        petals(37,156,1,14,'M0 -28Q-18 -55 0 -86Q18 -55 0 -28Z',lines)
        petals(37,156,.72,14,'M0 -34Q-36 -60 0 -88Q36 -60 0 -34Z','#bc8c75')
        petals(37,156,1,14,'M0 -9Q-14 -28 0 -46Q14 -28 0 -9Z',ink)
        for(let j=0;j<4;j++) {
            const x=171+28*j, y=72+40*j
            petals(x,y,.44,18,'M0 -11L-6 -68L6 -68Z',ink)
            petals(x,y,.35,12,'M0 -15L-11 -98L0 -110L11 -98Z')
        }
        for(const [x,y,r] of [[255,126,.64],[333,172,.72],[414,103,.62],[460,222,.53],[319,46,.37]]) {
            petals(x,y,r,6,'M0 -7C-74 -44 -46 -97 0 -87C39 -117 68 -53 0 -7Z','#c89981')
            petals(x,y,r,6,'M0 -4Q-38 -56 -8 -82Q-27 -44 0 -4Z',lines)
            petals(x,y,r,16,'M0 0L-3 -23L3 -31L5 -25Z',ink)
        }
        for (const [x,y,s] of [[225,198,1],[299,112,-1],[350,235,-1],[391,44,1],[401,154,1]]) {
            c.save()
            c.translate(x,y)
            c.scale(1,s)
            line('M-16 0Q49 21 86 69',2)
            line('M12 12Q18 59 64 66Q54 23 12 12ZM30 19Q43 -6 92 14Q67 47 30 19Z',2,ink,lines)
            line('M13 13L46 53M34 19L80 16',1.8,'#bf9381')
            c.restore()
        }
        line('M-3 5C99 79 175 -5 280 26',6,ink)
        line('M-3 14C103 96 161 -4 260 30',2)
    } else {
        // Blackwork sweeping in from the back of the shoulder.
        line('M-2 69Q51 19 89 84T193 111Q213 186 91 199T-2 158Z',1.5,lines,wash)
        for(let i=0;i<8;i++) {
            const k=i*7
            line(`M${k} 247Q${46+k} 163 ${16+k} 142T${k+9} 54`,1.5)
            line(`M${110+k} 26Q${100+k} 107 ${171+k} 115Q${217+k} 123 ${213+k} 169`,1.5)
        }
        line('M0 69C87 43 20 154 131 166Q85 167 91 130C98 85 213 99 196 161C183 203 135 205 121 179C245 202 123 51 115 131Q112 148 154 158C35 248 35 89 0 124Z',3,lines,ink)
        for(let i=0;i<9;i++) {
            const k=i*9
            line(`M158 ${217+k*.4}Q277 ${225+k} 227 ${116+k}T277 ${38+k}Q326 ${-6+k} 318 ${46+k}T381 ${82+k}Q467 ${-16+k} 479 ${76+k}`,i%3===0?10:4,ink)
        }
        line('M195 192Q253 156 218 123Q332 244 279 102C329 98 296 182 406 139Q475 120 483 161L483 214Q410 113 309 236Q234 191 195 192Z',2,ink,lines)
        for(let i=0;i<6;i++) {
            const k=i*6
            line(`M232 ${155+k}Q285 ${190+k} 269 144Q293 ${227+k} 369 ${157+k}Q419 ${126+k} 462 ${165+k}`,2.5,'#c39680')
        }
        line('M178 93Q273 135 333 97C227 133 232 74 266 71Q283 70 274 91Q313 49 258 52Q233 55 221 82Z',2,ink,ink)
    }
    c.restore()
}

export async function ellieArt(c: CanvasRenderingContext2D) {
    sleeve(c,280,false)
    sleeve(c,772,true)
    c.save()
    c.translate(1930,1866)
    c.fillStyle='#100c12'
    for(let i=0;i<13;i++) {
        c.rotate(Math.PI*2/13)
        c.fill(new Path2D('M-11 -48C-7 -59 -21 -80 1 -99C-9 -76 24 -78 10 -48Z'))
    }
    c.beginPath()
    c.arc(0,0,49,0,Math.PI*2)
    c.lineWidth=7
    c.strokeStyle='#100c12'
    c.stroke()
    c.restore()

    // A small terminal on the inside of the lid.
    c.save()
    c.translate(1496,1766)
    const glow = c.createLinearGradient(36,0,269,199)
    glow.addColorStop(0,'#2d527c')
    glow.addColorStop(.8,'#1a143a')
    glow.addColorStop(1,'#c67e9a')
    c.fillStyle=glow
    c.fillRect(0,0,320,200)
    c.fillStyle='#101522'
    c.fillRect(21,19,278,162)
    for (const [i,color] of ['#ee5d5a','#fbda80','#47c87e'].entries()) {
        c.fillStyle = color
        c.beginPath()
        c.arc(31+9*i,27,3,0,Math.PI*2)
        c.fill()
    }
    c.font='bold 11px monospace'
    const history=['~  ❯ atuin search','    cargo test --all','    git status','    ls -la','    cargo run','    atuin sync','  ❯ _']
    history.forEach((s,i) => {
        c.fillStyle = i===0 || i===6 ? '#7cede7' : '#c1cbea'
        c.fillText(s,31,53+i*17)
    })
    c.restore()

    const sticker = new Image()
    sticker.src=turtle
    try {
        await sticker.decode()
        for (let i=0;i<12;i++) {
            const t=i*Math.PI/6
            c.drawImage(sticker,1268+5*Math.cos(t),1767+5*Math.sin(t),216,196)
        }
        c.globalCompositeOperation='source-atop'
        c.fillStyle='#fff7e2'
        c.fillRect(1262,1761,228,208)
        c.globalCompositeOperation='source-over'
        c.drawImage(sticker,1268,1767,216,196)
    } catch { /* A missing sticker must not hold up the room. */ }
}
