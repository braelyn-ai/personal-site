import { CanvasTexture, SRGBColorSpace } from 'three'
import { ellieArt } from './ellieArt'

// This sheet is shared by the smaller workshop decals and kitchen labels.
// See scripts/club/home/ for the corresponding cut lines, in pixels.
export async function details() {
    const sheet = document.createElement('canvas')
    sheet.width = 2048
    sheet.height = 2048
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

    // Blue X-Fifteen. The horizontal axis is the angle from the nose
    // around to the nape, the vertical axis follows the profile rings.
    function line(path: string,color: string,width: number) {
        c.strokeStyle = color
        c.lineWidth = width
        c.stroke(new Path2D(path))
    }
    const navy = '#101a3c', blue = '#1f4195', sun = '#ffc148', umber = '#a86a29', sky = '#4874c5'
    c.save()
    c.translate(6,378)
    c.beginPath()
    c.rect(-4,-5,1312,858)
    c.clip()
    fill(-4,-5,1312,858,blue)
    // Angular blue bands under the side logos and the lower gold scrolls.
    shape('M330 844Q599 520 520 222L860 375 863 864H341Z',navy)
    for (let x=235;x<=776;x+=118) {
        c.save()
        c.translate(x,0)
        shape('M0 409Q-105 697 220 893L143 886Q-144 684 -39 423Z',blue)
        c.restore()
    }
    shape('M682 0H1337V847H835Q823 706 680 663Q596 576 676 447Q782 300 682 0Z',navy)
    for (let i=0;i<4;i++) {
        c.save()
        c.translate(i*45,i*27)
        line('M599 660Q754 686 771 562L758 445 710 492Q722 400 827 315Q974 221 1130 306Q963 313 917 384Q998 362 1147 443',blue,14-i*2)
        c.restore()
    }
    shape('M-3 618Q171 640 356 585Q280 655 271 693Q326 656 361 687Q295 721 414 779Q521 809 571 867H-5Z',sun)
    shape('M314 608Q148 631 57 642Q159 639 233 625Q170 725 287 806Q212 700 314 608Z',umber)
    shape('M285 686Q276 725 409 807Q315 796 222 876H153Q191 827 255 793Q191 718 285 686Z',umber)
    shape('M257 721Q253 751 325 792Q274 791 201 844L271 790Q231 754 257 721Z',sun)
    line('M-8 771Q122 764 244 788M287 704Q342 758 384 757',umber,8)
    // Crest over the brow with overlapping clouds.
    c.save()
    c.transform(1,0,0,1.28,0,-6)
    shape('M-8 -8H1147Q807 39 922 124Q838 85 711 117Q669 140 704 173Q660 147 613 165Q506 206 467 311L284 269 155 167H-8Z',sun)
    shape('M-8 174Q143 154 253 113Q220 152 240 162Q356 75 550 73Q469 99 425 126Q545 82 747 96Q587 109 555 151Q391 112 291 268L149 197H-8Z',umber)
    shape('M-8 185Q118 173 190 153Q139 207 216 185Q367 98 460 99Q356 130 284 194Q468 91 601 118Q462 144 438 168Q312 159 323 256L209 243H-8Z','#ffe992')
    line('M274 244C320 131 385 206 356 211C326 220 357 182 376 183C423 103 589 135 512 231M385 218C419 76 596 154 521 225',umber,9)
    shape('M-5 146Q30 177 102 121Q131 139 71 179Q173 150 232 202Q254 214 238 251Q284 193 301 161Q314 221 401 263Q346 193 388 184Q441 242 499 246Q619 240 711 147Q696 227 749 231Q815 244 913 150Q885 282 796 334Q739 349 637 443L-5 348Z',blue)
    shape('M225 263Q282 249 302 206Q358 265 462 284Q404 248 394 233Q449 264 519 277Q619 274 680 215Q656 298 526 323L294 317Z',sky)
    shape('M190 201Q138 169 111 195Q59 127 48 215Q142 185 190 201M722 327Q848 236 873 200Q885 270 722 327',navy)
    function curl(x: number,y: number,r: number,color: string,inside: string) {
        c.save()
        c.translate(x,y)
        c.scale(r,r)
        shape('M-46 74Q-119 53 -83 18Q-71 6 -51 7Q-57 -27 -24 -41Q-3 -50 11 -28Q30 -65 61 -59Q96 -57 124 -31L187 -15Q96 17 58 76Z',color)
        shape('M-76 25Q-64 8 -31 17Q-52 -5 -33 -25Q-5 -48 1 -21Q5 -8 -9 -11Q-14 -14 -11 -21Q-31 -20 -21 -7Q-8 13 12 -3C41 -52 60 -64 115 -30Q84 -31 62 0Q41 35 46 79H-33Q-93 54 -76 25Z',inside)
        c.restore()
    }
    curl(526,252,.92,blue,sky)
    curl(639,255,.71,navy,blue)
    c.restore()
    curl(400,806,.94,umber,sun)
    curl(520,807,.68,umber,sun)
    shape('M185 216L126 220Q222 224 238 289L255 191Z',navy)
    c.restore()

    // The rear racing number sits under the exhaust ports, across the seam.
    c.save()
    c.translate(1326,385)
    c.beginPath()
    c.rect(0,0,707,391)
    c.clip()
    fill(0,0,707,391,navy)
    for (const sign of [-1,1]) {
        c.save()
        c.translate(354,0)
        c.scale(sign,1)
        shape('M-2 0H366V96Q248 -34 221 66Q224 95 242 86Q278 44 322 128Q245 86 244 140Q177 90 181 34Q140 67 178 121Q131 111 97 57Q41 -3 41 74Q40 108 69 98Q0 153 -4 117Z',sun)
        shape('M244 354Q172 381 99 365Q71 343 71 313Q46 337 56 359Q-1 365 23 249Q-3 285 -4 302V407H311Z',sun)
        c.restore()
    }
    const race = 'M105 72H305L336 110L262 315L224 339H9L45 263H186L200 227H38L77 102ZM148 127L127 174H219L242 127Z M392 72H619L656 111L625 184L591 202L611 231L582 302L545 339H314L343 263H503L511 237H422L446 169H536L549 140H367Z'
    c.lineJoin = 'round'
    c.translate(28,0)
    line(race,'#975724',38)
    line(race,sun,31)
    line(race,navy,14)
    c.fillStyle = '#1642ba'
    c.fill(new Path2D(race),'evenodd')
    shape('M134 75H302L329 108L278 94H116ZM396 78H618L643 103L593 91H392Z','#8cb7ff')
    shape('M190 265L212 213L153 216L194 197L232 195ZM409 262L502 264L542 209L517 283H404Z','#436bda')
    c.restore()

    // Bike tank badges and shroud markings.
    shape('M1338 810L1388 832V910L1374 890V845L1351 834L1357 868L1344 854Z M1401 836L1417 836V928L1401 928Z M1430 832L1480 810L1474 854L1461 868L1467 834L1444 845V890L1430 910Z',paper)
    type('MT-10',1496,802,365,80,paper,'900 100px Arial',.38)
    type('SP',1865,814,164,68,'#4187f2','900 100px Arial',.42)
    fill(1490,892,527,5,paper)
    fill(1490,901,470,10,'#335fff')
    type('CP4',1936,917,89,18,paper,undefined,.31)
    type('1290',1349,962,607,102,ink,'900 100px Arial',.49)
    shape('M1340 1072H1965L2029 956H1972L1918 1059H1349Z',ink)
    type('SUPER DUKE',1338,1098,551,80,'white','900 100px Arial',.37)
    type('R',1880,1086,139,112,'#fe460a','900 100px Arial',.49)
    type('WP',1,1264,171,91,'white','900 100px Arial',.28)
    fill(19,1364,138,20,'#fc2e24')
    type('brembo',212,1253,287,59,'#ffb58a','900 100px Arial',.1)
    type('ÖHLINS',211,1328,290,61,ink,undefined,.19)
    fill(548,1246,494,271,'#13232f')
    fill(555,1253,472,7,'#90bdcc')
    for (let i=0;i<42;i++)
        fill(571+10.5*i,1282,7,23,i<6?'#deedfd':i>34?'#ec5a10':'#567f86')
    type('0',589,1325,89,143,'#dcf7ff')
    type('mph',686,1432,69,32,'#89a5c1')
    type('N',899,1323,86,87,'#73f69c')
    for (let i=0;i<5;i++) fill(866+25*i,1457,19,24,'#7eb0bf')
    type('12:47',771,1323,86,29,'#accbe3')
    // Analog cluster, stereo and climate controls in the FC.
    c.save()
    c.translate(1068,1244)
    fill(0,0,716,268,'#333339')
    const face = '#101016', orange = '#fc8658', silver = '#efede4'
    function dial(x: number,y: number,r: number,values: string[],caption: string,needle = 0) {
        circle(x,y,r+3,'#06070a')
        circle(x,y,r,face)
        c.save()
        c.translate(x,y)
        const major = values.length-1, steps = major*5
        const start = major>3 ? 4.06 : 5.54
        const arc = major>3 ? 4.46 : -1.71
        for(let j=0;j<=steps;j++) {
            const a = start+arc*j/steps
            c.save()
            c.rotate(a)
            const mark = j%5===0, w = mark ? 4 : 1.7
            fill(-w/2,-.97*r,w,r*(mark ? .126 : .061),orange)
            if (caption==='×1000 r/min' && j>34) fill(-1.9,-.939*r,3.8,.103*r,'#ff4324')
            c.restore()
            if(mark && values[j/5]) {
                const t = values[j/5], width = (.087*t.length+.037)*r
                type(t,.71*r*Math.sin(a)-width/2,-.71*r*Math.cos(a)-.059*r,width,.115*r,orange)
            }
        }
        // Long, pale needles point to the parked readings.
        c.save()
        c.rotate(start+arc*needle)
        fill(-2,-.907*r,4,.93*r,silver)
        c.restore()
        circle(0,0,r*.089,'#26262c')
        circle(0,0,r*.065,'#08080a')
        const span = (caption.length>4 ? .71 : .3)*r
        type(caption,-span/2,r*.292,span,r*.078,orange)
        c.restore()
    }
    dial(66,69,57,['F','','E'],'FUEL',.16)
    dial(66,198,57,['H','','C'],'TEMP',.93)
    dial(280,134,123,Array.from('0123456789'),'×1000 r/min')
    dial(551,134,121,Array.from({length:10},(_,i) => String(i*20)),'MPH')
    fill(507,90,88,21,'#2c282c')
    type('0 7 9 2 4 3',514,94,74,13,silver)
    type('UNLEADED FUEL ONLY',168,22,82,9,'#f3bb66')
    c.restore()
    c.save()
    c.translate(1796,1244)
    fill(0,0,236,266,'#15141c')
    for (let i=0;i<2;i++) for (let j=0;j<5;j++)
        fill(6+i*117,6+j*8,105,4,'#42434a')
    for(let i=0;i<7;i++) fill(6+i*32,57,27,17,'#38383d')
    for (let i=0;i<7;i++) fill(14+i*32,60,11,5,'#de8056')
    type('OFF       LO                  HI           A/C',8,83,194,9,orange)
    fill(6,103,214,3,'#5e5d60')
    fill(6,120,88,3,'#43a0d4')
    fill(96,120,129,3,'#c3432d')
    fill(5,136,224,69,'#3f4047')
    fill(11,144,212,59,'#111319')
    fill(17,148,185,4,'#6d7178')
    type('Pioneer',115,154,38,7,'#959eaf',undefined,.25)
    type('FM  1       90.3 ',76,166,104,11,'#4ba7c7')
    for(let j=0;j<6;j++) fill(57+j*27,192,24,7,'#696b6b')
    fill(7,214,218,49,'#030406')
    c.restore()
    // Front mudguard, two fictitious registrations, silencer and tank decal.
    fill(6,1544,314,85,'#ffdb2e')
    type('PIRELLI',32,1562,263,58,'#bb1909','900 100px Arial',.09)
    fill(47,1555,242,9,'#bb1909')
    type('YAMAHA',29,1643,274,53,'#395dfc','900 100px Arial')
    for (const [i,text] of ['MT10SP','DUKE R'].entries()) {
        const x = 338+i*345
        fill(x,1546,324,169,'#a5a097')
        fill(x+5,1551,314,159,'#e6e5d7')
        type('California',x+69,1559,186,35,'#c12825','italic bold 100px Georgia',.11)
        type(text,x+28,1605,268,82,'#132652','bold 100px monospace')
        fill(x+45,1699,234,3,'#b92e24')
        fill(x+264,1559,42,19,i ? '#218549':'#e69b32')
    }
    c.save()
    c.translate(1033,1546)
    // Laser-etched triangular Austin Racing mark on the titanium GP2.
    shape('M0 81L98 3H199L94 78L128 38L93 62Z','#353235')
    shape('M73 87L216 1H238L198 85H173L183 62H136L94 87ZM150 53H187L207 16Z','#2e2a2a')
    shape('M214 86L253 2H328C380 2 357 55 317 55H301L321 86H301L281 55H247L232 86ZM251 45H314C344 45 354 12 329 12H266Z','#2e2a2a')
    type('AUSTIN RACING',22,92,288,17,'#322c2c','bold 100px Arial',.22)
    c.restore()
    fill(1037,1671,330,66,'#dddddb')
    fill(1042,1674,318,20,'#fc7d24')
    type('WARNING',1142,1676,118,16,ink)
    for (let i=0;i<5;i++) fill(1051,1702+i*6,285-i*18,3,ink)
    type('MT-10 SP',1444,1565,552,65,'#efefed','bold 100px Arial',.53)
    fill(1444,1656,511,14,'#edeff9')
    type('YAMAHA',1444,1685,470,55,'#dfdfe2','bold 100px Arial',.28)

    // The short Evolution silencer has a black transfer under its collar.
    c.fillStyle = '#17171b'
    c.beginPath()
    c.roundRect(11,1773,250,248,14)
    c.fill()
    c.save()
    c.translate(10,1774)
    shape('M102 91L72 55Q50 25 83 11H189L158 35Q153 39 144 39H115Q109 39 113 45L160 103Q166 111 168 100L173 73Q174 66 180 62L211 36L193 145Q191 165 174 169Q164 172 154 163L122 119L68 163Q44 179 41 156L49 111L57 121Q61 127 66 122Z','#ec361b')
    type('AKRAPOVIČ',22,182,207,48,'#ffde20','900 100px Arial',.37)
    c.restore()
    await ellieArt(c)
    const texture = new CanvasTexture(sheet)
    texture.flipY = false
    texture.anisotropy = 4
    texture.colorSpace = SRGBColorSpace
    texture.name = 'Workshop decals'
    return texture
}
