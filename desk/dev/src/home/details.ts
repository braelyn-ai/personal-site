import { CanvasTexture, SRGBColorSpace } from 'three'
import { ellieArt } from './ellieArt'
import { cameraArt } from './cameraArt'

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
    // Fine overprinted gold curls and the small navy crest at the
    // centre of the brow run across the seam at the top of the shell.
    line('M-3 93Q201 -26 397 42Q536 65 694 17Q763 -4 821 62',umber,7)
    line('M-4 108Q194 1 373 47Q441 64 519 52','#ffe499',5)
    line('M563 5Q688 -9 625 43Q602 69 569 37Q536 10 573 10Q589 10 581 26',umber,7)
    shape('M-4 21L103 64Q152 74 119 165Q79 195 30 134L-4 185Z',navy)
    shape('M-4 38L72 81Q116 98 105 130Q89 151 64 121L17 69L4 172L-4 158Z',sky)
    curl(526,252,.92,blue,sky)
    curl(639,255,.71,navy,blue)
    c.restore()
    curl(400,806,.94,umber,sun)
    curl(520,807,.68,umber,sun)
    shape('M185 216L126 220Q222 224 238 289L255 191Z',navy)
    line('M349 318Q490 278 532 339Q596 382 669 289Q702 267 765 323',navy,7)
    line('M298 676Q362 637 336 590Q316 567 388 541','#f6e5a5',4)
    line('M442 781Q452 632 599 618Q658 615 702 583',blue,10)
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

    cameraArt(c)

    // Fork, brake and instrument markings.
    type('WP',1,1264,171,91,'white','900 100px Arial',.28)
    fill(19,1364,138,20,'#fc2e24')
    type('brembo',212,1253,287,59,'#ffb58a','900 100px Arial',.1)
    type('ÖHLINS',211,1328,290,61,ink,undefined,.19)
    // Red slide latches sit just above the battery's printed capacity.
    fill(8,1412,314,102,'#141416')
    fill(8,1412,314,46,'#b61723')
    type('M18',15,1417,79,34,'white','900 100px Arial',.22)
    type('REDLITHIUM',104,1423,205,23,'white',undefined,.18)
    type('XC',19,1467,46,31,'#e92931',undefined,.22)
    type('5.0',78,1464,74,40,'white',undefined,.13)
    type('Ah',154,1484,26,17,'white')
    for (let j=0;j<7;j++) fill(203+15*j,1472,10,26,j<2?'#e04336':'#555156')
    type('FUEL',346,1414,166,45,'white','900 100px Arial',.21)
    type('BRUSHLESS',347,1475,164,22,'#f1eae5',undefined,.13)
    // Two recessed LCDs and the much smaller legends on the switchgear.
    c.save()
    c.translate(548,1246)
    fill(0,0,240,146,'#080e19')
    const ice = '#9dd2ff'
    type('12:47',6,6,36,9,ice)
    type('x1000 r/min',165,6,41,7,'#88a4c5')
    for(let i=0;i<5;i++) fill(62+16*i,5,11,7,i>2?'#203c55':ice)
    type('F',146,5,6,7,ice)
    for(let i=0;i<13;i++) {
        const y=43-Math.min(i,3)*6
        type(String(i),6+i*17.4,y,i<10?7:13,10,i>=10?'#ff3b35':ice)
        for(let j=0;j<4;j++) fill(5+i*17.4+j*4.35,y+13,3,7,i>=10?'#ac2c23':'#1b475d')
    }
    line('M6 69 L59 51 H228 L231 107','#668bd5',2)
    type('0',134,58,25,29,'#c6e7ff')
    type('MPH',165,80,24,7,ice)
    type('N',154,93,18,17,'#44df8d')
    type('A',195,70,21,30,ice)
    type('TCS  2     PWR  1',8,96,98,10,ice)
    type('QS    ON',8,79,42,8,ice)
    type('ERS  A-1',183,108,43,9,ice)
    fill(6,122,222,2,'#386496')
    type('MODE A     /     STREET     /     21 °C',7,129,211,9,ice)
    c.translate(254,0)
    fill(0,0,240,146,'#e96510')
    fill(0,0,240,16,'#2d2b2b')
    type('RUN',6,4,26,8,paper)
    type('12:47',199,4,34,8,paper)
    type('N',5,20,19,21,'#c0f865')
    type('29 °C',29,22,22,7,ink)
    line('M8 105 L8 64 L51 39 H230',ink,2)
    for(let i=0;i<=11;i++) {
        const x=17+i*18.6, y=i<2?48-9*i:25
        type(String(i),x,y,i<10?7:12,10,i===11?'white':ink)
        fill(x,y+15,2,5,ink)
    }
    fill(212,39,22,6,'#be1f19')
    type('0',185,54,38,44,ink,undefined,.23)
    type('MPH',200,102,24,8,ink)
    type('RIDE MODE',16,81,48,8,ink)
    type('STREET',16,95,52,10,ink)
    fill(0,115,240,31,'#2e2f30')
    type('MTC     ABS         TRIP        FUEL',9,120,213,8,'#ceced1')
    type('ON     ROAD       0.0 mi       FULL',9,133,211,8,paper)
    c.restore()
    for (const [i,str] of ['RES +','SET –','MODE','MENU','OFF','START'].entries())
        type(str,552+i*82,1415,72,21,'#ecebed')
    type('YAMALUBE',551,1465,164,29,'#dddddc',undefined,.15)
    fill(549,1500,165,5,'#b4181e')
    type('LC8',742,1461,111,40,'#484749',undefined,.18)
    type('READY TO RACE',882,1469,150,22,paper,undefined,.21)
    // FC cluster. The four small gauges read from the left with their
    // pivots on the right. The three live needles are drawn in daylight.frag.
    c.save()
    c.translate(1068,1244)
    const plate = c.createLinearGradient(0,0,0,268)
    plate.addColorStop(0,'#26262b')
    plate.addColorStop(.38,'#737077')
    plate.addColorStop(1,'#49464b')
    c.fillStyle = plate
    c.fillRect(-2,-2,720,272)
    const orange = '#ff8b56', silver = '#fbe9ce'
    function face(x: number,y: number,r: number) {
        circle(x,y,r+3,'#211d20')
        circle(x,y,r+1,'#0e0e11')
        circle(x,y+1,r-2,'#19191e')
        c.save()
        c.translate(x,y)
    }
    function pointer(x: number,y: number,angle: number,length: number) {
        c.save()
        c.translate(x,y)
        c.rotate(angle)
        circle(0,0,9,'#08080a')
        circle(0,0,6,'#888383')
        c.scale(1,length/100)
        shape('M-3 5 L-1 -100 H1 L3 5Z',silver)
        c.restore()
    }
    function auxiliary(x: number,y: number,values: string[],label: string,angle?: number) {
        face(x,y,48)
        for (const [j,value] of values.entries()) {
            const a = -1+2*j/(values.length-1)
            c.save()
            c.rotate(a)
            fill(-45,-2,9,4,orange)
            c.restore()
            type(value,-30*Math.cos(a)-value.length*3,-30*Math.sin(a)-4,value.length*6,8,orange)
        }
        type(label,12-label.length*3,25,label.length*6,7,orange)
        if (angle !== undefined) pointer(24,2,angle,62)
        c.restore()
    }
    auxiliary(70,80,['0','30','60','110'],'OIL')
    auxiliary(175,80,['E','','F'],'FUEL',-1.61)
    auxiliary(70,186,['8','12','16'],'VOLTS')
    auxiliary(175,186,['C','','H'],'TEMP',-1.64)
    function gauge(x: number,y: number,tach: boolean) {
        face(x,y,105)
        const major = tach ? 9 : 8
        const steps = major*(tach ? 5 : 10)
        const start = -2.29, sweep = 4.58
        for (let j=0;j<=steps;j++) {
            const a = start+sweep*j/steps
            c.save()
            c.rotate(a)
            const mark = j%(steps/major)===0
            const red = tach && j>=35
            const w = mark ? 4.6 : red ? 7.7 : 2
            fill(-w/2,-102,w,mark || red ? 14 : 7,red ? '#ff4b22' : orange)
            c.restore()
            if (mark) {
                const value = String(tach ? j/5 : j*2)
                const width = tach ? 15 : value.length*10
                type(value,76*Math.sin(a)-width/2,-76*Math.cos(a)-6,width,13,orange,undefined,.1)
            }
        }
        if (tach) {
            type('X 1000 RPM',-38,-48,76,9,orange)
        } else {
            for(let k=1;k<=12;k++) {
                const a = start+sweep*k/12.875
                type(String(20*k),52*Math.sin(a)-6,-52*Math.cos(a)-2,12,5,'#b4acaa')
            }
            type('km/h',-11,49,22,6,'#ababaa')
            type('MPH',-16,59,32,9,orange)
            // The mileage when the RX-7's engine came out for its rebuild.
            for (const [y,digits] of [[-36,'227802'],[21,'0000']] as const) {
                for (const [index,digit] of Array.from(digits).entries()) {
                    const x=(index-digits.length/2)*12
                    const trip=y>0 && index===3
                    fill(x,y,11.5,15,trip ? '#c9895f' : '#080809')
                    type(digit,x+2,y+2,8,11,trip ? ink : silver)
                }
            }
            pointer(0,0,start,97)
        }
        c.restore()
    }
    gauge(350,131,true)
    gauge(576,143,false)
    type('UNLEADED FUEL ONLY',234,248,81,7,'#dca55c')
    for (const s of [-1,1]) {
        c.save()
        c.translate(350+s*88,28)
        c.scale(s,1)
        shape('M-9 -4H0V-9L11 0 0 9V4H-9Z','#252729')
        c.restore()
    }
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
    // Squared, forward-sloping MT-10 SP lettering on the intake and knee pads.
    c.save()
    c.transform(1,0,-.61,1,1483,1565)
    shape('M0 64V0H21L43 34L65 0H86V64H71V18L49 51H37L15 18V64Z' +
          'M93 0H157V13H133V64H117V13H93Z M164 28H204V39H164Z' +
          'M212 14L235 0H248V64H232V16L212 28Z' +
          'M258 8L266 0H325L333 8V56L325 64H266L258 56Z M274 12V52H317V12Z' +
          'M347 8L355 0H421V12H363V25H413L421 33V56L413 64H347V52H405V38H355L347 30Z' +
          'M429 64V0H505L513 8V35L505 43H445V64Z M445 12V31H497V12Z','#f4f4f2')
    c.restore()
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
