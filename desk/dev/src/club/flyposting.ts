import * as THREE from 'three'

// Broad marker strokes, traced in the order they overlap on the pole.
// The shared mask modulates the actual concrete and tile under the lights.
export function signature() {
    const sheet = document.createElement('canvas')
    sheet.width = sheet.height = 512
    const c = sheet.getContext('2d')!
    c.scale(512/810,512/850)
    c.translate(25,23)
    c.fillStyle = 'white'
    for (const stroke of [
        'M3 96 L31 94 Q50 83 92 77 C212 37 318 4 408 4 C534 -4 636 26 740 67 L739 87 Q616 39 473 57 L260 85 Q138 90 40 127 L5 133 Z',
        'M17 126 Q65 129 62 291 L70 380 L82 425 L78 486 L84 632 Q190 655 240 742 Q195 696 94 678 L38 647 L26 629 L31 428 L25 376 L42 349 Q45 183 17 126',
        'M123 204 L136 170 L182 150 L188 192 L200 213 L176 231 L134 237 L118 237 Z',
        'M258 98 Q295 182 276 303 L279 350 Q376 338 496 324 T681 325 C596 317 359 379 301 416 Q225 382 244 283 Z',
        'M645 58 Q647 72 665 85 L642 286 L632 302 Q600 293 645 58',
        'M647 129 L733 151 Q712 154 696 178 L672 188 L660 171 Z',
        'M744 82 Q759 209 746 408 L748 790 Q747 810 730 792 L727 432 Q733 316 733 220 Z',
        'M267 472 Q286 495 391 477 C463 466 591 420 660 442 Q694 446 665 561 L646 731 L657 767 L612 768 L624 563 L653 461 Q542 469 323 547 L314 734 L257 747 Q312 605 267 472',
        'M379 531 L481 537 Q505 579 494 698 L474 736 L470 601 L408 599 Q389 616 389 720 L359 725 Q388 614 379 531',
        'M251 713 Q286 723 357 712 L580 698 L713 700 Q727 717 641 732 L630 754 Q422 765 253 798 Z',
    ]) c.fill(new Path2D(stroke))
    const texture = new THREE.CanvasTexture(sheet)
    texture.anisotropy = 4
    return texture
}

// One print sheet and one draw for the old enamel WC signs, ink tags,
// scuffed stickers and small torn club flyers along the service aisles.
export function flyposting(room: THREE.Group) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 1024
    const c = canvas.getContext('2d')!
    const { PI,cos,sin } = Math
    let seed = 113
    const random = () => {
        seed = (Math.imul(seed,1664525)+1013904223)>>>0
        return seed/4294967296
    }
    const ink = '#161417', paper = '#d5cab2'
    c.fillStyle = '#efe3c9'
    c.font = '900 192px Arial, sans-serif'
    c.fillText('WC',30,192,316)
    c.font = 'bold 61px monospace'
    c.fillText('UNISEX',356,160,148)
    c.fillRect(357,92,139,8)
    c.fillRect(357,179,139,8)
    c.fillStyle = '#141316'
    c.fillRect(2,2,507,46)
    c.fillStyle = '#ffe1a0'
    c.font = 'bold 47px monospace'
    c.fillText('W A R E H O U S E',51,42,407)
    for (const x of [18,490]) c.fillRect(x,22,6,6)
    const tags = [
        'M27 29 Q132 7 28 142 Q241 31 24 83 M86 35 Q132 134 107 133 L153 18 L133 97 L176 26 L134 143 L226 24 M54 162 Q132 95 219 93 L146 145',
        'M75 132 C183 41 36 21 21 79 Q12 113 118 26 L38 142 L164 27 L76 116 L166 66 L139 119 L223 28 L159 140 Q224 28 236 114 M25 162 L169 131 L102 169',
        'M17 136 L77 23 L24 42 L61 8 L43 121 Q49 170 131 15 L72 109 L122 53 L110 135 L168 10 L109 157 L211 31 L178 112 L229 46 M86 171 L243 104 L171 149',
        'M20 111 Q88 12 227 91 Q92 175 20 111 M26 70 L228 116 M34 46 L184 131 M65 20 L108 179 M133 12 L97 166 M198 33 L74 151 M231 53 L28 131',
    ]
    function tag(index: number, x: number, y: number) {
        c.save()
        c.translate(x,y)
        c.lineJoin = c.lineCap = 'round'
        c.lineWidth = index===3 ? 4 : 7
        c.strokeStyle = '#eee9d9'
        c.stroke(new Path2D(tags[index]))
        if (index===3) {
            c.beginPath()
            c.arc(116,93,27,0,2*PI)
            c.fill()
        }
        for (let i=0;i<8;i++) {
            const x=38+random()*170
            c.fillRect(x,90,random()*2.2,19+random()*81)
        }
        c.restore()
    }
    for (let i=0;i<4;i++) tag(i,256*i,275)
    for (let i=0;i<2;i++) {
        c.save()
        c.translate(512+i*256,0)
        c.fillStyle = i ? '#c7472e' : paper
        c.beginPath()
        c.arc(128,128,119,0,2*PI)
        c.fill()
        c.fillStyle = c.strokeStyle = ink
        c.lineWidth = 8
        c.stroke()
        if (i===0) {
            c.fillRect(41,81,173,110)
            c.fillRect(83,63,70,21)
            c.fillStyle = paper
            c.beginPath()
            c.arc(129,137,42,0,2*PI)
            c.fill()
            c.stroke()
            c.lineWidth=19
            c.beginPath()
            c.moveTo(53,208)
            c.lineTo(205,48)
            c.stroke()
        } else {
            for(let k=0;k<6;k++){
                c.beginPath()
                c.arc(128,128,13+14*k,0,2*PI)
                c.stroke()
            }
        }
        c.restore()
    }
    for(let i=0;i<4;i++){
        c.save()
        c.translate(i*256+8,520)
        c.fillStyle = [paper,'#9284aa','#c14c2b','#878d7d'][i]
        c.beginPath()
        c.moveTo(0,0)
        c.lineTo(240,0)
        for(let x=240;x>=0;x-=4) c.lineTo(x,444+random()*29+17*sin(i+x/31))
        c.fill()
        c.fillStyle = c.strokeStyle = ink
        c.font = '900 104px Arial, sans-serif'
        c.fillText(['Ø','B2B','PM','140'][i],8,91,224)
        c.fillRect(9,99,222,4)
        c.lineWidth=6
        for(let k=0;k<16;k++){
            c.beginPath()
            c.ellipse(120,226,76+29*sin(k*.21),12+3*k,i-k*.12,0,2*PI)
            c.stroke()
        }
        c.fillRect(11,341,218,5)
        for(let k=0;k<8;k++) c.fillRect(11,358+10*k,77+random()*138,3+random()*4)
        c.restore()
    }
    c.globalCompositeOperation = 'destination-out'
    for (let i=0; i<8800; i++) {
        c.globalAlpha = .15+random()*.85
        c.fillRect(1024*random(),1024*random(),.6+random()**3*9,random()**2*5)
    }
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.anisotropy = 4
    const position: number[]=[], uv: number[]=[], colors: number[]=[]
    function apply(id: number,x: number,y: number,z: number,angle: number,width: number,height: number,tint: number,lean=0) {
        const color = new THREE.Color(tint)
        const u = id===0 ? 0 : id<3 ? .5+.25*(id-1) : .25*((id-3)%4)
        const v = id<3 ? 1 : id<7 ? .75 : .5
        for (const i of [0,1,3,3,2,0]) {
            const a = i%2, b = i>>1
            const dx = (a-.5)*width, dy = (b-.5)*height
            const along = dx*cos(lean)-dy*sin(lean)
            position.push(x+along*cos(angle),y+dy*cos(lean)+dx*sin(lean),z-along*sin(angle))
            if (id===0) uv.push(.002+a*.496,.951-(1-b)*.197)
            else if (id===11) uv.push(.003+a*.493,.997-(1-b)*.043)
            else uv.push(u+.002+a*.246,v-.002-(1-b)*(id>6 ? .496 : .246))
            colors.push(color.r,color.g,color.b)
        }
    }
    apply(11,-50.34,-11.43,79,PI/2,8.94,1.22,0xffe6bf)
    for (const s of [-1,1]) {
        apply(0,s*40.85,-12.1,116.451,PI,6.1,2.02,0xffac79)
        apply(s<0?4:5,s*39,-15.32,131.39,PI,11.8,7.9,0x732024,-.1*s)
        apply(6,s*37.9,-17.35,132.28,0,9.3,7.6,0x364346,.21*s)
        apply(1,s*17.53,-16.43,122.259,0,1.4,1.4,0x6a8080,.32*s)
        for(let i=0;i<3;i++) {
            const z=48+i*24
            apply(3+(i+(s>0?1:0))%4,s*31.47,-13.1,z,-s*PI/2,3.54,2.9,0x6c5358,s*.14)
            apply(7+i,s*34.54,-17.68,z,s*PI/2,3.25,4.7,0x6f5849,-.04*i)
            apply(1,s*45.473,-17.79,z+.23,-s*PI/2,1.09,1.09,0x867659,random())
            apply(4+i,s*47.73,-14.5,145+i*9,-s*PI/2,6.4,5.25,0x293637,random()*.71-.32)
        }
        for(let i=0;i<10;i++) {
            const size=.44+random()*.91
            const sticker = [7,3,4,2,8,2,10,1,7,9][i]
            const tint=[0xa14734,0x732024,0x99351f,0x903938][i%4]
            apply(sticker,s*(31+random()*14),-19+random()*6,131.36-.007*i,
                PI,size,sticker>6 ? 1.53*size : size,tint,random()*1.16-.58)
        }
    }
    // Closed stall and the aisle-facing panels. Keep the hardware clear.
    apply(9,4.62,-14.3,152.768,PI,4.2,6.44,0x506969,.091)
    apply(5,5.49,-15.69,152.751,PI,8.48,6.78,0x56807c,-.16)
    for(let i=0;i<3;i++){
        const x=[-21.15,-10.15,11.85][i]
        apply(3+i,x,-16,157,PI/2,7.53,6.12,0x36494b,.18)
        for (let k=0;k<9;k++) {
            const size=.46+random()*1.04
            const sticker = [8,2,3,4,7,2,10,1,9][k]
            apply(sticker,x+.016+.007*k,-17.86+random()*5,154.78+random()*4.8,PI/2,
                size,sticker>6 ? 1.56*size : size,0x577570,random()*1.6-.8)
        }
    }
    for (const s of [-1,1]) {
        apply(7+(s>0?2:1),s*22.203,-15,157,s*PI/2,6.08,8.12,0x5e5956,-.12)
        apply(6,s*22.227,-15.6,158.55,s*PI/2,8.78,6.23,0x435355,.12)
        apply(s<0?4:3,s*26.61,-15.49,120.151,0,11.9,9.04,0x526266,s*.13)
    }
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(position,3))
    geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
    geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2))
    const mesh = new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({
        map:texture,alphaTest:.28,vertexColors:true,
    }))
    mesh.name='Flyposting'
    room.add(mesh)
}
