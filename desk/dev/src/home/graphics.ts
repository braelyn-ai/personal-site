import { CanvasTexture, SRGBColorSpace } from 'three'
import mosaic from '../club/assets/print.webp?url'
import temple from '../club/assets/temple.jpg?url'
import cover from '../club/assets/cold-earth.jpg?url'
import discovery from '../club/assets/orbiter.png?url'
import driver from '../club/assets/lift-driver-print.webp?url'
import hood from '../club/assets/lift-hood-print.webp?url'

// The bottom 1024 px hold the larger reproductions. Coordinates match
// placard() and the Print UVs in scripts/club/home/mesh.py.
export async function graphics() {
    const sheet = document.createElement('canvas')
    sheet.width = 2048
    sheet.height = 3072
    const c = sheet.getContext('2d')!
    c.imageSmoothingQuality = 'high'
    const prints = [mosaic,cover,discovery,driver,hood,temple].map(async src => {
        const art = new Image()
        art.src = src
        try {
            await art.decode()
            return art
        } catch (error) {
            console.warn('Workshop print unavailable', error)
        }
    })
    const ink = '#12151a', carbon = '#292a2b', paper = '#fff5db', gold = '#ffbf40'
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
    // FC hood, rear badges, windscreen and side graphics.
    type('RE',12,40,229,122,carbon,undefined,.17)
    type('super',248,48,507,109,carbon,'900 100px Arial')
    type('G',768,24,189,147,carbon,undefined,.07)
    c.save()
    c.translate(1042,23)
    c.transform(1.055,0,-.045,1,0,0)
    c.fillStyle = carbon
    c.fill(new Path2D('M0 75 V4 H71 Q94 4 94 27 V75 H72 V24 H58 V75 H36 V24 H22 V75Z M172 4H240V18L199 55H241V75H171V58L210 24H172Z'))
    c.fill(new Path2D('M297 0 H317 V75 H263 Q241 75 241 51 V26 Q241 4 263 4 H293 V24 H267 Q263 24 263 29 V50 Q263 55 267 55 H296Z'))
    for (const x of [98,321]) {
        c.save()
        c.translate(x,0)
        c.fill(new Path2D('M0 4H51Q72 4 72 26V75H19Q0 75 0 53V47Q0 31 21 31H45V46H24V55H51V24H0Z'))
        c.restore()
    }
    c.restore()
    type('momo',1034,168,157,39,'#eeeae8','900 100px Arial',.1)
    type('I T A L Y',1061,216,103,10,'#ed4a31')
    type('RX-7',1266,265,299,69,ink,'900 100px Arial',.22)
    fill(1265,312,71,13,ink)
    type('RE',558,277,204,88,carbon,undefined,.22)
    // Angular Amemiya door script. Keep the line work independent of CJK fonts.
    c.strokeStyle = carbon
    c.lineWidth = 9
    c.save()
    c.translate(799,278)
    c.transform(1,0,-.22,1,0,0)
    c.stroke(new Path2D('M0 2H145M8 87V22H135V88H112M72 4V88 M23 40H54M23 63H54 M86 40H114 M86 63H114 M160 30V10H297V30M227 0V10M180 24H278V47H180Z M228 48L222 60 M170 60H290V86H170Z'))
    c.restore()
    fill(584,369,268,6,carbon)
    type('ADVAN',1673,21,327,52,ink,'900 100px Arial',.25)
    type('momo',1719,107,223,56,carbon)
    type('ITALY',1773,182,117,25,ink)
    type('CorkSport',1667,274,342,59,ink,undefined,.19)
    fill(1669,343,328,8,ink)
    type('dogfight',1617,399,306,81,carbon,undefined,.32)
    c.save()
    c.translate(1684,1330)
    c.rotate(-Math.PI*.5)
    type('WANKELSHOP',16,6,764,47,paper,'bold 100px Arial',.18)
    c.restore()

    // Workshop stock label, tucked under the pair of 13B rotors.
    fill(535,403,440,89,paper)
    fill(543,410,73,75,'#9b2516')
    type('13B',549,419,60,31,paper,'900 100px Arial',.08)
    type('ROTARY',550,458,59,15,paper)
    type('spare apex seals',624,417,334,47,ink,'bold 100px Arial')
    fill(632,477,324,2,ink)

    // The bottles share four small curved, two-colour labels.
    const stocks = [[paper,'#763421','ROSSO'],['#25352c','#efd795','OLIO'],
        ['#f3d9ac','#262126','ACETO'],['#872923',paper,'BIANCO']]
    for (const [i,[base,foil,word]] of stocks.entries()) {
        const x=741+i*94
        fill(x-4,1955,92,80,base)
        for (const y of [1964,2024]) fill(x,y,84,2,foil)
        circle(x+42,1980,10,foil)
        circle(x+42,1980,8,base)
        type('B',x+38,1975,8,10,foil,'bold 100px Georgia')
        type(word,x+10,1996,64,13,foil,'bold 100px Georgia')
        fill(x+29,2016,26,2,foil)
    }

    fill(2,261,508,250,ink)
    type('C A L I F O R N I A',120,286,277,37,gold)
    type('BRAELYN',47,339,421,140,gold)
    for (const dx of [103,411]) for (const y of [277,494]) circle(dx,y,6,'#a69b83')
    circle(1550,112,107,'#b41413')
    circle(1550,112,83,'white')
    c.save()
    c.translate(1550,112)
    c.rotate(-.43)
    c.fillStyle = ink
    c.fill(new Path2D('M-41 -56H41V-1H25L10 15L14 47H-14L-10 15L-25 -1H-41Z'))
    circle(0,51,23,ink)
    circle(0,51,13,paper)
    for (const y of [-50,-43,-36]) fill(-38,y,76,3,paper)
    circle(0,-9,10,paper)
    c.rotate(1.18)
    fill(-11,-98,22,196,'#b41413')
    c.restore()
    type('BENDPAK',30,532,704,112,paper,undefined,.29)
    type('KTM',821,538,266,91,'white','900 100px Arial',.3)
    type('1290',1195,537,250,79,ink,undefined,.19)
    circle(1575,599,68,paper)
    circle(1575,599,61,ink)
    c.save()
    c.translate(1575,599)
    for (let i=0;i<3;i++) {
        fill(-3,-48,6,93,paper)
        fill(-14,-42,5,21,paper)
        fill(9,-42,5,21,paper)
        fill(-14,-25,28,5,paper)
        c.rotate(Math.PI*2/3)
    }
    c.restore()
    type('YAMAHA',905,675,279,55,'white')
    // The wedge and lettering are moulded into the recessed radio face.
    c.fillStyle = '#24262a'
    c.fill(new Path2D('M1774 1681H1790L1802 1693L1790 1705H1774L1786 1693Z'))
    type('cardo',1808,1676,105,27,'#25272a','100px Arial')
    type('PRO',1930,1678,80,22,'#202326','bold 100px Arial',.09)
    type('DAVE DESIGNS',1767,1726,241,29,'#ffe29a',undefined,.24)
    const badge = new Path2D('M1217 713 Q1217 710 1222 706 L1255 679 Q1261 674 1268 674 H1411 Q1419 674 1425 680 L1454 706 Q1459 711 1459 714 V726 Q1459 731 1454 735 L1425 759 Q1420 764 1412 764 H1268 Q1261 764 1255 760 L1222 734 Q1217 730 1217 726 Z')
    c.fillStyle = 'white'
    c.fill(badge)
    c.lineWidth = 6
    c.strokeStyle = ink
    c.stroke(badge)
    // Narrow squared shoulders on the helmet badge, also legible at the nape.
    c.save()
    c.translate(1247,690)
    c.fillStyle = '#0c0e12'
    c.fill(new Path2D(
        'M32 0V12H13V21L29 28Q33 30 33 35V50Q33 58 26 58H1V46H20V37L5 30Q0 28 0 23V8Q0 0 7 0Z' +
        'M38 0H51V22H61V0H74V58H61V34H51V58H38Z' +
        'M79 8Q79 0 87 0H105Q114 0 114 8V50Q114 58 105 58H87Q79 58 79 50ZM92 12V46H101V12Z' +
        'M120 0H151V12H133V23H148V34H133V46H151V58H120ZM157 0H171V58H157Z'
    ),'evenodd')
    circle(180,5,4,ink)
    circle(180,5,2.7,'white')
    c.restore()
    c.lineWidth = 2
    c.strokeStyle = 'white'
    c.stroke(badge)
    fill(768,1792,320,108,'#191a1c')
    type('PRIVATE',803,1824,247,43,paper)
    // The paint cans and the embroidered tab on the bag by the entrance.
    fill(752,1908,164,39,ink)
    type('415',757,1913,78,28,paper,'900 100px Arial',.22)
    type('ACRYLIC',843,1915,64,11,paper)
    type('400 ML',843,1931,59,9,paper)
    fill(924,1908,159,39,ink)
    fill(929,1913,25,28,'#eb4a24')
    type('S F  /  C A',961,1918,112,19,paper,'bold 100px monospace')
    type('CLUB',116,1873,218,65,'white')
    c.fillStyle = 'white'
    c.fill(new Path2D('M37 1908 L68 1875 L99 1908 L89 1918 L75 1902 V1940 H61 V1902 L47 1918 Z'))

    // Red Mars, tucked sideways below the CLUB sign. A small Phobos
    // hangs above the terraced rim of the crater.
    c.save()
    c.translate(182,1963)
    c.rotate(Math.PI/2)
    const sky = c.createLinearGradient(0,0,0,136)
    sky.addColorStop(0,'#8e100d')
    sky.addColorStop(.59,'#e64219')
    sky.addColorStop(1,'#ffb554')
    c.fillStyle = sky
    c.fillRect(0,0,108,165)
    type('RED',7,8,66,23,paper,'900 100px Arial')
    type('MARS',7,35,94,23,paper,'900 100px Arial')
    circle(83,78,11,paper)
    circle(80,76,10,'#ee5524')
    for (const [i,tone] of ['#ee6929','#a33624','#651622','#231a21'].entries()) {
        c.fillStyle = tone
        c.beginPath()
        c.moveTo(0,165)
        for (let x=0;x<=108;x+=2) {
            const ridge = Math.sin(.104*x+5*i)+.54*Math.sin(.28*x+i)+.29*Math.cos(.83*x)
            c.lineTo(x,101+i*11+ridge*2.7-Math.abs(x-66)*(.19+.13*i))
        }
        c.lineTo(108,165)
        c.fill()
    }
    type('KIM STANLEY',9,140,90,8,paper)
    type('ROBINSON',9,151,90,10,paper)
    c.restore()
    fill(204,1968,181,27,'#951614')
    type('RED MARS',210,1974,88,14,paper,'900 100px Arial')
    type('KIM STANLEY',311,1973,55,7,paper)
    type('ROBINSON',311,1983,55,7,paper)
    circle(377,1981,4,paper)

    const midnight = '#0c2032', persimmon = '#e95429'
    // Keep the artist and track legible around the spindle.
    const coral = '#db5568'
    circle(1460,912,109,coral)
    circle(1460,912,103,ink)
    circle(1460,912,101,coral)
    circle(1460,912,19,paper)
    type('MOHICAN SUN',1405,837,110,12,ink)
    type('SPIRALLED',1375,857,170,28,paper)
    type('INT043',1381,906,48,11,ink)
    type('33 ⅓',1495,906,42,11,ink)
    type('COLD EARTH EP',1395,943,130,12,ink)
    type('INTEGRAL',1422,964,76,13,paper)
    // Bauhaus triptych in the listening corner.
    for (let i=0;i<3;i++) {
        c.save()
        c.translate(1754,598+i*356)
        c.beginPath()
        c.rect(0,0,268,345)
        c.clip()
        fill(0,0,268,345,[midnight,paper,'#b43619'][i])
        for (let j=0;j<24;j++) {
            const r = 221-j*8.6
            circle([64,134,209][i],177+Math.sin(.21*j)*48,r,[paper,midnight,midnight][i])
            circle([64,134,209][i],177+Math.sin(.21*j)*48,r-3.1,[midnight,paper,'#b43619'][i])
        }
        circle(134,165+65*Math.cos(i*3),55,[persimmon,'#157779',paper][i])
        c.restore()
    }

    // Tape and shipping marks on the two cartons by the tire rack.
    const sea = '#006294', stamp = '#112654'
    fill(648,1440,523,147,sea)
    for (const y of [1454,1550]) fill(648,y,523,21,paper)
    c.save()
    c.translate(736,1513)
    c.scale(1.13,1)
    circle(0,0,69,sea)
    circle(0,0,64,paper)
    circle(0,0,56,sea)
    c.restore()
    fill(650,1480,512,66,sea)
    type('MAZDATRIX',676,1480,463,61,paper,undefined,.1)
    type('ROTARY ENGINE PARTS',895,1552,228,17,sea)
    type('RACING',1190,1440,362,72,stamp,undefined,.36)
    type('BEAT',1190,1519,266,72,stamp,undefined,.36)
    type('INC.',1472,1549,81,38,stamp,undefined,.16)
    type('Anaheim, CA    www.racingbeat.com',1190,1601,363,21,stamp)
    fill(648,1606,380,147,paper)
    for (let j=0; j<65; j++) fill(691+4.49*j,1622,1.3+(j*j*17%7)*.35,j%8===0?91:81,ink)
    type('1   3  B     –    0  0  7    /   F  C',710,1713,246,25,ink)
    // Pencilled metric parts bins, in the gap between record and sun strip.
    const sizes = ['M5 × .8', 'M6 × 1', 'M8 × 1.25', 'M10 × 1.5', 'NUTS', 'CLIPS']
    sizes.forEach((s,i) => type(s,1588,807+33*i,75,15,'#443531','italic bold 100px monospace'))
    // The chrome stamp on the ratchets and the enamel badge on the
    // cabinet share a die. The black handles get the same mark in white.
    c.save()
    c.translate(1381,1065)
    c.transform(.932,0,-.35,1,0,0)
    c.fillStyle = '#fffaf0'
    c.fill(new Path2D(
        'M9 2H43V13H14V20H37L43 26V43L34 52H0V41H29V34H7L0 27V11ZM48 15H81L85 19V52H72V25H61V52H48Z' +
        'M93 15H121L125 19V52H94L89 47V33L94 28H112V24H90ZM102 36V43H112V36Z' +
        'M130 15H164L168 19V46L163 52H143V65H130ZM143 25V42H155V25ZM171 29H188V37H171Z' +
        'M197 15H225L230 20V46L224 52H197L192 47V21ZM205 25V42H217V25ZM235 15H267L272 20V52H259V25H248V52H235Z'
    ),'evenodd')
    c.restore()
    type('ROTARY',1355,1175,282,53,gold,undefined,.25)
    type('13B',1377,1258,218,87,ink,undefined,.13)
    // Hand-lettered signature and lightning underline on the power tools.
    c.save()
    c.translate(1070,1679)
    c.transform(1,-.101,-.055,1,0,0)
    c.strokeStyle = c.fillStyle = 'white'
    c.lineWidth = 6.7
    c.stroke(new Path2D(
        'M3 9L18 2L15 51M17 17L31 2L29 48M30 14L44 0L42 42' +
        'M55 15L53 36L64 29L68 0L64 35L76 23M76 12L74 34L85 27L87 14L87 33L98 26L100 12' +
        'M126 15Q105 9 105 27L105 33L122 24M123 12L121 33L134 25L136 12L134 33L148 25L149 12' +
        'M156 33L160 0M159 24L179 11M166 20L176 32L184 27' +
        'M185 25Q205 17 194 13Q182 11 183 32L206 23Q226 17 217 12Q205 11 205 32L228 20'
    ))
    fill(52,3,7,6,'white')
    c.fill(new Path2D('M5 60L89 38L80 45L153 34L141 41L223 35L119 53L131 46L57 59L68 52Z'))
    c.restore()

    // Oil cases above the number plate. The small labels sit on their
    // sides in the strip above the coffee bags (home/parts.py).
    const racing = '#ba1935', teal = '#00816a', orange = '#ff6412'
    function profile(x:number,y:number,r:number) {
        c.save()
        c.translate(x,y)
        c.scale(r,r)
        c.fillStyle = racing
        c.fill(new Path2D('M0 25L9 16Q12 1 31 2Q49 4 70 0L64 10Q46 6 29 10L32 14Q46 10 60 15L54 21Q44 17 34 20L36 24Q43 21 51 24L45 31Q39 29 37 31L39 35L43 34L34 47Q28 40 14 42L7 40V35L4 33L6 31L3 30L5 27ZM11 18L15 23L23 17Z'))
        c.restore()
    }
    function motorex(x:number,y:number,w:number,h:number) {
        fill(x,y,w,h,teal)
        fill(x,y,w,h*.085,'#ffda27')
        type('MOTOREX',x+w*.05,y+h*.23,w*.9,h*.61,'white','900 100px Arial',.09)
    }
    fill(12,205,244,44,'#faf9f3')
    profile(15,210,.67)
    type('idemitsu',64,213,94,23,'#343338')
    type('ROTARY',165,210,80,12,ink)
    type('PREMIX',165,226,76,15,racing)
    motorex(272,205,244,44)

    c.save()
    c.translate(1516,1642)
    c.rotate(Math.PI/2)
    fill(0,0,128,204,'#252629')
    c.fillStyle = racing
    c.fill(new Path2D('M0 0H128V104Q82 144 0 157Z'))
    c.fillStyle = '#f9f8f2'
    c.fill(new Path2D('M0 0H128V94Q82 140 0 152Z'))
    profile(28,7,1.14)
    type('idemitsu',7,66,114,21,'#454346')
    type('ROTARY RACING',8,96,98,10,ink)
    type('ROTARY',37,143,84,15,'#faf8f2',undefined,.09)
    type('PREMIX',20,162,100,21,'#ff3648',undefined,.09)
    type('1 QT / 946 mL',11,190,75,9,paper)
    c.restore()

    c.save()
    c.translate(1736,1642)
    c.rotate(Math.PI/2)
    fill(0,0,128,204,'#ccccca')
    fill(0,0,128,24,ink)
    type('10W | 50',18,4,91,16,paper)
    type('MOTOR OIL',43,29,79,10,ink)
    type('POWER',10,44,112,25,ink,'900 100px Georgia')
    type('SYNT',36,73,86,25,ink,'900 100px Georgia')
    fill(0,102,128,65,'#a51a25')
    fill(0,102,128,17,ink)
    type('FULLY SYNTHETIC',6,106,116,9,paper)
    for (const x of [18,60]) {
        circle(x,150,13,'#410f18')
        circle(x,150,9,'#a7202b')
    }
    c.fillStyle = '#410f18'
    c.fill(new Path2D('M17 150L27 133L40 135L47 129L59 128L48 132L62 150L43 135L39 152Z M23 133L19 124L29 125L31 131Z'))
    type('4T',79,123,45,24,paper,undefined,.1)
    type('1 L',93,152,23,10,paper)
    motorex(0,167,128,37)
    c.restore()

    // The part numbers face the aisle. Turn the carton art onto each end too.
    for (const [i,colour] of [orange,'#cb1728'].entries()) {
        c.save()
        c.translate(1648+i*88,1358)
        c.rotate(Math.PI/2)
        fill(0,0,264,76,colour)
        if (i===0) {
            c.fillStyle = ink
            c.fill(new Path2D('M7 46L18 9H41L37 24L57 9H110L106 22H94L87 46H65L72 22H60L46 31L59 46H32L28 36L25 46Z M95 46L106 9H128L127 26L139 9H162L151 46H132L137 27L124 46H112L112 28L107 46Z'))
        } else {
            type('YAMAHA',6,13,158,30,'white','900 100px Arial')
        }
        type('GENUINE PARTS',10,54,143,13,i?'white':ink,undefined,.08)
        fill(172,4,88,68,'#fdf9f1')
        type(i ? 'MT-10 SP' : '500 EXC-F',176,10,79,14,ink)
        for (let j=0;j<29;j++) fill(178+j*2.7,30,1+(j*j%3)*.43,21+j%4,ink)
        type(i ? 'SPROCKET' : 'OIL FILTER',178,57,76,10,ink)
        c.restore()
    }

    // Both tea cartons open toward the room. The Yorkshire box has a
    // miniature of the dales behind the red label.
    c.save()
    c.translate(16,1600)
    fill(0,0,332,236,'#c7e7ea')
    fill(0,0,332,23,'#d42d16')
    for (let x=0;x<332;x++) {
        for (let i=0;i<4;i++) {
            const y = 81+i*38+21*Math.sin(x*.024+i*1.68)
            fill(x,y,1,236-y,['#6d9557','#8fa62f','#2a6537','#839438'][i])
        }
    }
    for (const x of [18,37,57,298,317]) {
        fill(x,162,4,43,'#55432a')
        circle(x,163,14,'#235b36')
    }
    for (const x of [27,51,255,279,302]) {
        circle(x,201+x%14,7,paper)
        circle(x+6,200+x%14,3,ink)
    }
    fill(32,47,268,114,paper)
    fill(37,52,258,104,'#d43012')
    type('T A Y L O R S',117,30,99,14,midnight)
    type('YORKSHIRE',49,61,232,42,'white','900 100px Georgia')
    type('TEA',115,108,102,39,'white','900 100px Georgia')
    fill(80,161,172,31,paper)
    type('BLACK TEA',96,166,141,19,ink)
    c.translate(346,0)
    fill(0,0,332,236,'#205641')
    fill(8,8,316,220,'#e1cd89')
    fill(11,11,310,214,'#284b2e')
    circle(166,65,41,'#8ba53d')
    c.fillStyle = paper
    c.fill(new Path2D('M161 92Q129 88 136 50Q167 61 161 92 M165 94Q163 46 197 38Q194 85 165 94'))
    type('GREEN TEA',37,119,256,42,paper,'bold 100px Georgia')
    type('S E N C H A',85,184,162,16,'#e1cd89')
    c.restore()
    const beans = ['ETHIOPIA','COLOMBIA','KENYA','BRAZIL','GUATEMALA','SUMATRA']
    beans.forEach((place,i) => {
        c.save()
        c.translate(1120+i*151,1788)
        fill(0,0,144,210,[paper,'#ffa999','#d4eaa4','#ffcb5b','#ffe9c9','#adbecf'][i])
        type('W H O L E   B E A N',13,12,118,11,ink)
        circle(72,81,45,i%2?persimmon:midnight)
        for(let j=0;j<5;j++) fill(21,83+j*9,99,2.4,paper)
        type(place,9,147,126,21,ink)
        type('250 g',53,186,38,10,ink)
        c.restore()
    })
    // Narrow band below the coffee bags. Both the installed 13B and
    // the rest of the car share the warehouse's existing print atlas.
    type('13B  MAZDA',1118,2019,182,32,'#383739','bold 100px Arial',.09)
    type('KOYORAD',1315,2020,205,27,'#878684',undefined,.09)
    circle(1569,2039,28,'#b21e1f')
    circle(1569,2039,25,paper)
    circle(1569,2039,23,'#b21e1f')
    type('KOYO',1552,2032,34,10,paper)
    fill(1556,2045,26,2,paper)
    fill(1610,2013,183,54,'#ecba3a')
    type('▲  CAUTION',1616,2022,56,11,ink)
    for (let j=0;j<5;j++) fill(1683,2021+j*8,97-8*(j%3),3,ink)
    type('FAN',1616,2039,53,18,ink)
    fill(1802,2010,228,58,'#292d34')
    type('ACDelco',1807,2021,63,14,paper,undefined,.12)
    fill(1809,2038,56,3,'#ec4d37')
    type('GOLD',1810,2046,30,9,gold)
    fill(1877,2016,144,46,'#e4dbcd')
    fill(1877,2016,144,9,'#dca13a')
    for (let i=0;i<5;i++) fill(1882,2028+i*7,79-i*4,2,ink)
    for (let i=0;i<17;i++) fill(1966+3*i,2030,1+i%2,22,ink)

    // Enduro shroud transfers. The EXC lettering steps out of the
    // orange plastics and the FE crown sits low on the navy panel.
    c.save()
    c.translate(1472,2664)
    c.fillStyle = '#211e25'
    c.fill(new Path2D('M28 11 H113 L87 54 192 11 H345 L326 45 H284 L233 122 H175 L225 45 H192 L129 70 169 122 H100 L73 83 48 122 H2 L56 32 Z M265 122 339 11 H401 L389 65 460 11 H526 L452 122 H401 L444 62 365 123 H339 L353 62 316 122Z'))
    c.restore()
    type('500 EXC-F',1481,2820,359,45,ink,'900 100px Arial',.23)
    type('0',1878,2816,37,55,ink,'bold 100px monospace')
    type('km/h',1924,2818,48,13,ink)
    type('ODO 00501',1925,2852,96,18,ink,'100px monospace')
    c.save()
    c.translate(1472,2896)
    c.strokeStyle = '#fffefa'
    c.lineWidth = 9
    c.stroke(new Path2D('M78 40 Q135 39 134 88 Q132 142 78 142 Q20 142 20 89 Q18 40 78 40Z'))
    c.fillStyle = '#fffefa'
    c.fill(new Path2D('M42 59 H61 V80 H92 V59 H111 V121 H92 V98 H61 V121 H42Z M9 15 L28 8 42 46 23 54 Z M67 5 H88 L86 38 H69 Z M126 9 L145 16 131 53 112 45Z'))
    c.restore()
    type('Husqvarna',1646,2903,356,42,'#172439','900 100px Arial')
    type('FE 501s',1648,2984,305,40,paper,'bold 100px Arial',.19)
    type('KTM',418,1862,189,55,paper,'900 100px Arial',.46)
    type('Husqvarna',416,1945,303,43,paper,'900 100px Arial')

    const [print,jacket,orbiter,driverPrint,hoodPrint,remixes] = await Promise.all(prints)
    // Both prints fit sideways in the existing atlas.
    for (const [i,photo] of [driverPrint,hoodPrint].entries()) {
        if (!photo) continue
        c.save()
        c.translate(i ? 1584 : 1376, i ? 360 : 352)
        c.rotate(Math.PI/2)
        c.drawImage(photo,0,0)
        c.restore()
    }
    if (print) c.drawImage(print,16,710,608,874)
    // The full Fusion Remixes cover from the supplied MP3. A white
    // shop sticker identifies the cut even at the edge of the cabinet.
    c.save()
    c.translate(660,782)
    fill(0,0,640,640,midnight)
    if (remixes) c.drawImage(remixes,0,0,640,640)
    c.translate(23,440)
    c.rotate(-.048)
    fill(3,4,363,178,'#15141c86')
    fill(0,0,363,178,'#f2ede1')
    type('LEN FAKI',15,11,113,19,ink)
    type('FIGURE',250,11,95,19,'#e72842')
    fill(16,39,332,2,ink)
    type('TEMPLE',10,44,342,74,ink,'900 100px Arial')
    type('Ø [PHASE] REMIX',16,132,285,30,ink)
    c.restore()
    if (jacket) c.drawImage(jacket,1472,2080,552,552)
    else {
        fill(1472,2080,552,552,coral)
        type('MOHICAN SUN',1521,2132,454,56,ink)
        circle(1748,2336,103,'#42aec2')
        type('COLD EARTH EP',1556,2514,384,39,paper)
    }
    if (orbiter) {
        // Print the original HAER sheet as a cyanotype. Overprinting
        // keeps the fine ribs of the payload bay visible in the mipmaps.
        c.save()
        c.globalCompositeOperation = 'multiply'
        for (let i=0;i<5;i++) c.drawImage(orbiter,16,2080)
        c.globalCompositeOperation = 'difference'
        fill(16,2080,1440,960,'white')
        c.globalCompositeOperation = 'screen'
        fill(16,2080,1440,960,'#164780')
        c.restore()
    }

    const texture = new CanvasTexture(sheet)
    texture.flipY = false
    texture.anisotropy = 4
    texture.colorSpace = SRGBColorSpace
    texture.name = 'Workshop inks'
    return texture
}
