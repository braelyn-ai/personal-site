import turtle from '../club/assets/atuin-turtle.svg?url'

import { sleeves } from './ellieInk'

export async function ellieArt(c: CanvasRenderingContext2D) {
    sleeves(c)
    // Two rows of three strips, matching the MacBook keycaps in ellie.py.
    c.save()
    c.textAlign='center'
    c.textBaseline='middle'
    c.fillStyle='#cecfd5'
    const keys=[
        ['fn','ctrl','opt','cmd','','cmd','opt','←','↕','→'],
        ['shift',...'ZXCVBNM,./','shift'],
        ['caps',..."ASDFGHJKL;'",'return'],
        ['tab',...'QWERTYUIOP[]','\\'],
        ['~',...'1234567890-=','delete'],
        ['esc',...Array.from({ length: 12 },(_,i)=>'F'+(i+1)),'◯'],
    ]
    for (const [j,row] of keys.entries()) {
        for (const [i,key] of row.entries()) {
            c.font=key.length>1 ? '500 10px sans-serif' : '500 13px sans-serif'
            c.fillText(key,25+36*(i+14*Math.floor(j/3)),275+36*(j%3),26)
        }
    }
    c.restore()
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
