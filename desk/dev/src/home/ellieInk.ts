// Flat patterns for the two sleeves. X is distance along the arm.
// Y wraps once from the inside, through the outside at 128 and back.
type Paint = string | CanvasGradient
const black = '#131313', grey = '#787878', skin = '#fff', mist = '#d9d9d9'

function tools(c: CanvasRenderingContext2D) {
    function mark(d: string, color: Paint = black, width = 0) {
        const path = new Path2D(d)
        if (width) {
            c.strokeStyle = color
            c.lineWidth = width
            c.stroke(path)
        } else {
            c.fillStyle = color
            c.fill(path)
        }
    }
    function wash(x: number,y: number,u: number,v: number,...colors: string[]) {
        const g = c.createLinearGradient(x,y,u,v)
        colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s))
        return g
    }
    return { mark, wash }
}

// Her right arm. Follow the coil around the upper arm. Separate the
// scales on the back from the broader scutes on the underside.
function serpent(c: CanvasRenderingContext2D) {
    const { mark, wash } = tools(c)
    mark('M-6 255Q22 188 85 213T176 205Q185 250 222 229Q174 283 91 239T-6 255',mist)
    mark('M-4 264Q10 202 68 229C147 260 155 204 202 203Q149 224 145 241L154 237Q107 270 59 237Q29 221 -4 264',grey)
    mark('M-6 54C36 82 75 29 120 47Q145 55 171 38Q145 64 110 58Q69 51 24 77L-6 73',grey)
    mark('M0 67Q35 93 86 43T167 32M5 247Q36 210 79 242T167 232',grey,1)
    // The part curling under the T-shirt cuff.
    mark('M-12 77C8 89 30 134 76 129Q66 103 63 75C47 13 54 3 2 17Q30 10 38 55Q54 69 44 87Q36 93 -2 48Z',
        wash(18,103,54,71,'#292929','#959595','#393939',black))
    mark('M-5 58Q30 99 42 94Q29 106 -4 70M18 88Q37 114 54 100Q43 120 18 88',mist)
    mark('M60 81Q49 95 71 126M50 46Q75 77 63 100',black,1.3)
    mark('M0 113C37 138 33 182 14 219L-9 225L-9 194Q27 171 -4 132',wash(0,137,19,164,mist,'#939393',mist))
    for (let i=0;i<11;i++) {
        c.save()
        c.translate(5+3*Math.sin(i*.48),111+6.6*i)
        c.rotate(.28+i*.033)
        mark('M-10 5Q-1 -5 16 1',grey,.86)
        c.restore()
    }
    mark('M1 202Q33 154 1 112M48 132Q68 161 39 186Q72 185 73 156',grey,1.15)
    mark('M148 166Q77 207 49 150Q50 171 71 181Q96 198 139 177Q181 160 193 141Q170 153 148 166',
        wash(105,167,115,187,skin,'#969696','#464646'))
    mark('M28 193Q52 176 77 184Q99 195 133 182T176 161M15 213Q21 178 55 173',grey,.91)
    const belly = 'M162 66C193 70 217 98 196 130C181 154 149 175 123 172L88 171Q111 163 134 128Z'
    mark(belly,wash(161,110,180,158,'#c7c7c7',skin,'#e1e1e1'))
    c.save()
    c.clip(new Path2D(belly))
    for (let j=0;j<12;j++) {
        c.save()
        c.translate(113,81)
        c.rotate(.125*j-.22)
        mark('M50 -16Q64 5 95 -3','#656565',1.06)
        c.restore()
    }
    c.restore()
    mark('M196 80C219 119 181 156 146 166Q131 172 110 171',black,1.4)
    // The coil crosses the paler underside. The negative space in
    // this turn should read even with the arm bent over the keyboard.
    mark('M62 145C69 114 107 108 129 135C150 161 104 179 78 165Q65 158 62 145',
        wash(96,138,111,170,'#4e4e4e','#191919',black,'#9b9b9b'))
    mark('M91 145C101 134 122 141 117 151C114 159 99 161 86 154Z',
        wash(93,143,107,162,grey,skin,'#e1e1e1'))
    mark('M85 155Q105 164 117 152M107 132Q136 138 123 154Q106 175 78 157','#4d4d4d',1.25)
    mark('M73 144C68 178 124 169 135 151M81 168Q115 183 144 157','#252525',.91)

    const back = 'M81 91C141 52 193 64 179 110C173 134 137 156 111 146C87 136 68 151 74 168C55 153 44 128 72 112C89 102 111 114 134 120C165 123 166 62 81 91Z'
    mark(back,wash(66,105,170,135,'#444',black,'#252525','#060606','#303030'))
    c.save()
    c.clip(new Path2D(back))
    c.translate(68,119)
    c.rotate(-.29)
    const light = wash(66,-33,65,56,'#828282','#464646','#898989','#bbbbbb')
    for(let i=0;i<16;i++) {
        for(let j=0;j<10;j++) {
            c.save()
            c.translate(i*8-5,j*9-50+(i%2)*4.5)
            mark('M-7 0Q-1 -1 0 -4.5Q3 -1 9 0',light,1.04)
            c.restore()
        }
    }
    c.restore()
    mark(back,'#333',1.18)
    mark('M181 65C229 65 217 128 238 146L245 154C214 144 205 115 205 94Q203 76 181 65Z',wash(199,131,215,119,grey,'#272727',mist))
    mark('M153 73Q191 53 212 79M212 141Q239 147 241 178',grey,.9)
    mark('M-4 127Q20 137 44 119Q39 133 59 134Q55 145 34 139Q56 142 47 164Q57 178 12 199Z',
        wash(13,114,50,153,'#474747',grey,skin,'#aaa',mist))
    for(let i=0;i<8;i++) {
        c.save()
        c.translate(5+3*Math.sin(i*.48),132+6.6*i)
        c.rotate(.28+i*.033)
        mark('M-10 5Q-1 -5 16 1','#6b6b6b',.86)
        c.restore()
    }
    mark('M0 121Q11 142 46 118M1 193Q35 196 51 164',black,1.05)
    mark('M12 86Q33 129 63 126Q45 143 26 126Q14 111 12 86',wash(21,101,39,133,mist,'#3e3e3e'))
    mark('M10 108Q20 125 43 135M58 98Q50 122 67 130M60 170Q100 206 148 169','#595959',.84)
    mark('M82 148C103 130 117 160 143 127Q133 143 109 141Q91 139 82 148',grey)
    mark('M144 92C143 76 174 61 184 97L181 109C180 78 161 70 144 92',grey)
    mark('M204 138Q205 160 233 166C269 175 274 210 242 222C282 221 289 178 237 165Q212 157 204 138',grey)
    mark('M159 81C147 75 129 78 114 83',grey,.75)
    // The thin end doubles back above the elbow. Keep the inside of
    // the bend pale where the larger scales turn away.
    mark('M130 182C175 177 193 142 201 107Q203 99 207 111C223 150 178 165 205 186Q220 198 238 174C214 217 182 192 188 164C171 179 143 185 130 182',
        wash(174,158,209,176,mist,'#333','#757575','#acacac'))
    mark('M202 116C213 145 171 176 209 194M184 164Q185 183 199 194M155 188Q177 182 186 172',grey,.87)
    mark('M64 150C60 132 94 119 121 132Q167 138 168 100M146 151C180 135 192 99 174 80','#555',.88)
    mark('M110 109C136 118 155 118 148 96Q146 86 134 82Q150 85 154 98C161 123 129 120 110 109',
        wash(118,102,155,100,skin,'#a5a5a5','#3a3a3a'))
    mark('M194 82Q202 116 171 146M158 156Q134 168 115 166M83 109Q101 95 114 101',grey,.73)
    mark('M70 97Q86 82 110 86Q80 89 79 105L61 110Q47 107 42 100Q55 105 70 97',
        wash(71,86,87,108,'#979797','#515151',skin))
    for(let i=0;i<8;i++){
        c.save()
        c.translate(24+7.7*i,86-5*Math.cos(i*.5))
        c.rotate(-.23+i*.028)
        mark('M-3 -23Q-6 -9 6 3M-6 -14L-1 -5','#989898',.83)
        c.restore()
    }
}

function currents(c: CanvasRenderingContext2D) {
    const { mark, wash } = tools(c)
    // Long tapered ribbons run down the forearm. Leave narrow channels
    // of clear skin between the waves, all the way to the bracelet.
    mark('M192 23Q251 -9 305 51Q324 73 386 48Q455 8 472 31Q451 30 460 53Q420 54 400 85Q367 121 324 89Q260 -5 192 23',
        wash(256,0,292,75,black,'#575757',grey,'#353535'))
    mark('M234 24Q266 31 293 66T373 96Q393 86 405 69Q354 118 308 62Q277 18 234 24',skin)
    mark('M218 12Q272 -8 331 58T423 42Q453 19 489 32M192 227Q209 207 246 230Q292 265 338 212T432 211Q464 241 485 193',grey,1.1)
    mark('M234 219C274 264 322 244 351 215Q316 244 262 212T214 219Q229 203 255 227Q238 222 234 219',grey)
    mark('M195 74Q225 92 250 78Q234 97 195 74M223 115Q247 111 257 131Q238 119 226 124Q210 125 213 99Z',grey)
    mark('M226 81C288 65 272 103 308 82Q293 111 250 89Q236 81 226 81',grey)
    // Swoop at the crook of the elbow and hooked return at the wrist.
    const ribbon = 'M221 128C245 127 261 153 286 138C312 123 278 91 254 98C273 75 316 66 367 89C402 106 426 92 438 74Q457 55 476 93C501 137 512 130 534 161C480 118 456 138 433 174C409 222 369 239 328 199L311 195L303 176Q275 160 262 155Q239 149 221 128'
    mark(ribbon,wash(320,82,299,181,'#313131','#111','#373737','#161616','#454545'))
    mark(ribbon,black,1.1)
    mark('M214 135Q227 167 264 164Q230 168 214 135M230 117C279 96 298 140 261 139C288 134 276 107 230 117',grey)
    mark('M252 102C282 99 296 134 276 141Q286 138 281 124Q279 103 252 102',grey)
    mark('M257 155C282 168 340 145 298 105Q287 94 269 93Q297 90 310 114Q332 157 278 158Z',mist)
    mark('M274 153C307 150 321 111 275 97Q299 104 301 121C308 133 291 152 274 153',skin)
    mark('M284 162Q336 147 299 98Q287 85 276 87Q292 82 315 115C321 146 344 146 310 160L284 162',grey)
    mark('M277 158C311 170 359 142 300 94Q311 100 318 91Q355 90 362 121Q343 138 346 154Q337 157 319 150L330 146C315 166 305 172 277 158',mist)
    mark('M304 98Q316 96 324 96Q351 91 359 121Q347 131 342 150Q335 151 333 148Q348 128 349 118Q342 101 327 101Z',black)
    mark('M315 101Q349 111 327 144Q337 115 315 101M307 120Q313 145 281 150Q306 148 307 120',skin)
    mark('M348 100Q367 114 363 130L351 154L385 162Q373 172 334 171Q363 176 372 170L406 160L363 147Q387 119 348 100',mist)
    mark('M366 87Q403 117 388 149Q408 122 366 87M354 195Q398 186 424 156Q414 182 371 194Q360 201 354 195',skin)
    mark('M343 182Q388 201 413 162Q394 181 343 182M434 86Q389 111 380 147Q381 114 434 86',grey)
    mark('M380 132C376 78 434 117 467 146Q407 111 404 130C399 145 426 159 453 139C438 166 401 161 392 141Q385 121 401 118Q417 114 434 129Q390 92 380 132',mist)
    mark('M393 156Q372 134 388 119Q371 138 393 156M406 134Q411 148 452 135Q416 154 406 134',skin)
    mark('M428 152Q464 131 491 173L476 165Q458 143 428 165L407 188Q409 175 428 152M417 169L443 189L467 168L480 211Q466 196 464 182L451 202Z',black)
    mark('M432 179Q456 194 475 144M443 123Q448 130 482 118M368 128Q370 131 365 149L385 156M247 142Q271 148 273 140',mist,1)
    mark('M402 197Q436 187 463 216M407 187C436 177 447 226 480 190M312 183C340 210 380 227 390 201',grey,1.1)
    mark('M297 92C319 100 336 110 327 123Q332 105 297 95M333 190Q390 211 422 165Q398 222 333 190M341 123Q320 172 295 163Q326 165 341 123',grey)
    mark('M248 141Q291 145 292 122M252 156Q305 184 328 130M315 166Q319 185 339 192M323 85Q385 89 369 151M412 153Q407 129 439 136',mist,.82)
    mark('M395 186Q437 169 470 195Q429 158 395 186M364 73Q418 58 436 91Q405 63 364 73',grey)
    mark('M188 245Q235 208 314 242Q335 258 370 227M268 46Q308 91 333 86',grey,.75)
    // Short, broken contours where the large dark ribbons roll over
    // the edge of the arm. Follow their sweep into the wrist.
    mark('M210 130C228 164 260 155 297 178C318 192 326 207 340 217C304 208 299 188 270 183Q219 174 210 130',
        wash(261,149,247,180,'#252525','#535353','#bfbfbf'))
    mark('M213 144Q222 173 274 176Q302 185 321 204M238 156Q249 163 282 173',mist,.98)
    mark('M253 193C285 184 310 223 335 221Q316 244 287 215L305 221Q282 196 253 193',
        wash(268,208,305,185,mist,'#454545','#373737'))
    mark('M244 195Q268 179 290 207M256 199Q281 199 291 220M283 184Q314 201 309 210M294 182Q320 191 331 210',grey,.95)
    mark('M225 77C251 45 293 89 337 84Q312 91 291 85Q271 70 248 68Q229 67 225 77',
        wash(253,64,276,88,grey,black,mist))
    mark('M248 62Q262 56 295 75M299 72Q303 79 323 83M237 73Q261 55 299 87M384 87Q399 80 411 67',grey,1.1)
    mark('M287 120Q311 146 274 149Q302 145 287 120M363 98Q388 131 363 142Q380 124 363 98M387 165Q355 181 329 171Q362 177 387 165',grey)
    c.save()
    c.clip(new Path2D(ribbon))
    // Broken lines of exposed skin and dotted work inside the dark curls.
    mark('M240 139C280 167 327 129 274 98M285 91C333 115 320 144 306 156M363 152Q384 100 341 95M333 175Q367 180 401 164M415 125Q429 131 441 145Q456 134 464 126',mist,.86)
    mark('M297 84Q317 93 323 108M382 159Q416 173 430 153M403 119C387 127 399 159 435 149M335 187Q364 207 399 191',grey,1.3)
    c.setLineDash([.34,2.38])
    mark('M247 141C279 157 307 132 282 109M317 98Q349 115 324 148M404 123Q391 139 422 150M348 192Q380 206 406 186M447 130Q410 103 395 119',mist,1.46)
    c.restore()
    mark('M413 88Q452 37 478 76Q441 59 413 88M433 86C476 61 468 95 493 75Q471 104 448 87Q441 81 433 86',
        wash(434,60,449,95,mist,'#333',grey))
    mark('M198 112Q207 101 220 107M225 130Q238 120 261 132M327 172Q370 187 408 166M378 90Q381 100 394 86M407 117Q423 114 442 128M417 176Q440 169 454 182',grey,.82)
}

function lotus(c: CanvasRenderingContext2D,x: number,y: number,r: number,turn: number) {
    const { mark, wash } = tools(c)
    c.save()
    c.translate(x,y)
    c.rotate(turn)
    c.scale(r,r)
    const step = Math.PI/6
    const outer = wash(66,-8,94,15,'#505050','#888',mist)
    const fold = wash(32,-9,74,7,grey,'#949494','#434343')
    const point = wash(24,-7,44,7,'#404040','#a0a0a0','#525252')
    for(let i=0;i<12;i++){
        c.rotate(step)
        mark('M54 -15Q72 -26 76 -16L96 0L75 17Q67 20 52 15',outer)
        mark('M54 -17L70 -19L91 0L70 19L54 17',black,1.36)
        mark('M55 -13L70 -15L86 0L70 15L55 13ZM53 -12L67 -11L80 0L67 11L53 12',skin,1.8)
        mark('M49 -9L64 -7L75 0L64 7L49 9',grey)
        mark('M58 0L65 -6L70 0L65 6Z',mist)
        mark('M92 -7L103 0L92 7L96 0Z',black)
        mark('M57 15L76 15L80 21L72 25Z',black)
    }
    c.rotate(step/2)
    for(let i=0;i<12;i++){
        c.rotate(step)
        mark('M24 -7Q42 -22 59 -10L70 0Q52 21 24 7Z',fold)
        mark('M24 -7Q42 -22 59 -10L70 0Q52 21 24 7M35 0Q51 -19 65 0Q50 19 35 0Z',mist,1.65)
        mark('M42 0Q53 -11 61 0Q53 11 42 0',black)
        mark('M36 -4Q52 -22 64 -6M36 5Q52 22 64 6',skin,1.18)
    }
    c.rotate(step/2)
    for (let i=0;i<12;i++) {
        c.rotate(step)
        mark('M10 0Q32 -17 47 0Q32 17 10 0',point)
        mark('M14 0Q31 -13 44 0Q31 13 14 0M22 0Q32 -7 39 0Q31 7 22 0',mist,1.6)
        mark('M0 0L18 -5L26 0L18 5Z',black)
    }
    c.restore()
}

function petals(c: CanvasRenderingContext2D) {
    const { mark, wash } = tools(c)
    // The soft peony below the elbow uses broad folded petals and
    // short separated strokes at their bases.
    const leaf = (x: number,y: number,r: number,s: number) => {
        c.save()
        c.translate(x,y)
        c.rotate(r)
        c.scale(s,s)
        mark('M0 0C11 -26 42 -9 63 -29Q57 3 33 4Q51 -6 46 -10Q26 6 0 0',wash(0,0,49,-18,black,'#494949','#b6b6b6'))
        mark('M1 0Q44 -4 57 -22M7 -3L20 -11M18 -3L34 -13',mist,1)
        mark('M-3 0Q9 -16 26 -14Q53 -12 65 -33Q58 -2 39 2',grey,.78)
        c.restore()
    }
    leaf(204,157,-.31,.86)
    leaf(193,124,-1,.87)
    leaf(167,196,.95,.81)
    leaf(372,209,.95,.77)
    leaf(233,148,-1,.74)
    leaf(218,139,2.1,1.05)
    leaf(241,210,.35,1.09)
    leaf(293,112,-1.23,1.31)
    leaf(276,127,-2.36,.98)
    leaf(350,181,.83,1.49)
    leaf(370,163,.68,1.53)
    leaf(382,164,1.2,1.56)
    leaf(359,143,-.69,1.6)
    leaf(329,96,-1.67,.88)
    leaf(389,116,-.69,1.05)
    leaf(387,166,.18,1.31)
    leaf(410,178,.95,.6)
    leaf(373,135,.19,1.13)
    mark('M367 145Q445 152 472 102Q457 149 427 151Q437 144 453 128Q425 156 367 145',
        wash(389,155,466,123,grey,mist))
    mark('M450 76Q451 111 435 122T419 155Q398 136 413 120T450 76M384 204Q400 253 440 224Q416 220 408 208T384 204',
        wash(405,116,456,197,'#989898',mist))
    mark('M404 141Q444 99 450 78M390 205Q410 228 436 224M396 151Q452 123 466 86',grey,.86)
    c.save()
    c.translate(342,152)
    c.scale(1,1.16)
    for (const [t,size,f] of [
        [.12,.91,1], [.97,1.17,.82], [2.28,1,.71], [3.48,.96,1.06], [4.52,1.21,.79],
        [5.67,1,.77], [.43,.86,.98], [1.71,.89,1], [3.14,.86,.89], [4.93,.77,.94],
    ]) {
        c.save()
        c.rotate(t)
        c.scale(size,f)
        const d='M0 0C4 -23 10 -41 37 -42Q48 -43 46 -33C59 -44 75 -19 64 -8Q80 12 61 22Q51 22 49 19C55 44 20 34 9 23Q1 13 0 0'
        mark(d,wash(0,7,67,-10,'#202020','#b3b3b3','#e7e7e7',skin,'#d0d0d0','#757575'))
        mark(d,'#6a6a6a',1)
        mark('M48 -33Q49 -28 42 -26Q54 -44 63 -21Q54 -27 48 -33M65 -9Q57 -11 56 -16Q60 -12 69 -13M49 19Q42 18 42 9Q56 28 62 12Q58 26 49 19',grey)
        mark('M3 0Q28 -16 29 -31M0 0Q29 -9 36 -21M10 13Q23 15 38 25M7 -11Q14 -27 24 -29M52 14Q50 9 44 6M66 2Q63 -2 52 -1','#939393',.78)
        mark('M30 -39C34 -23 20 -15 13 -7Q24 -21 19 -29M39 32Q28 24 33 11Q28 22 20 17Q30 28 39 32',grey)
        mark('M0 0Q15 6 25 -2Q10 10 7 10Q18 20 27 24Q5 21 0 0',grey)
        c.restore()
    }
    // The light outer lobes roll over a second, more tightly folded
    // ring. Leave the highlights open between the darker vanes.
    for(const [angle,sx,sy] of [[-.27,1,.95],[1.17,.77,1.04],[2.67,.9,.89],[4.42,.84,.73]]){
        c.save()
        c.rotate(angle)
        c.scale(sx,sy)
        mark('M5 0Q24 -7 33 -28C55 -28 56 -14 48 -8C57 -6 59 12 48 19Q43 10 34 14Q13 17 5 0',
            wash(7,8,48,-10,'#444','#a3a3a3',skin,'#ededed','#878787'))
        mark('M14 -6Q24 -14 33 -28Q51 -32 51 -17Q50 -8 39 -5M46 -8Q58 -10 54 11Q53 16 48 19Q42 7 28 15','#393939',1.28)
        mark('M41 -24Q55 -13 29 -4Q37 -13 41 -24M9 2Q14 15 34 4Q15 20 9 2M29 15Q50 5 47 -4Q56 7 48 18Q44 9 29 15',
            wash(9,-12,55,0,grey,'#222','#595959'))
        mark('M3 0Q20 4 33 -10M2 4Q14 22 32 21M57 -12Q72 1 54 15M41 -36Q47 -33 46 -30',grey,.93)
        c.restore()
    }
    for (let i=0;i<18;i++) {
        c.rotate(2.4)
        const t=5*Math.cos(i*17)
        mark(`M0 0Q9 0 ${18+t} 3`,grey,.71)
        mark(`M${18+t} 3q1 -3 3 -1q1 2 -3 1`,black,1)
    }
    c.restore()
    mark('M238 139Q272 143 308 110Q288 129 267 154Q283 131 240 147M311 139Q289 127 269 137Q293 118 311 139',black)
    mark('M191 62C260 113 279 17 332 56Q358 73 403 39Q435 16 488 36M328 55Q293 45 259 87Q242 103 199 84M305 240Q346 191 419 242Q446 261 489 219',grey,1.4)
    mark('M180 63Q207 76 231 78Q221 83 180 63M247 73C303 15 323 48 350 59Q324 48 300 55Q281 64 282 52L247 73M318 241Q371 211 422 242Q370 221 354 233Q337 241 318 241',grey)
}

function fans(c: CanvasRenderingContext2D) {
    const { mark, wash } = tools(c)
    // Stagger the short rows just inside the upper arm. One bar
    // threads through the shoulder piece and ends in a round point.
    mark('M78 118Q132 110 163 98L194 140L165 175L93 169Z',
        wash(87,140,183,117,'#b1b1b1','#e1e1e1','#d8d8d8',skin))
    for(let row=0;row<5;row++){
        for(let i=0;i<3;i++) {
            if(row===4 && i===2) continue
            c.save()
            c.translate(98+row*17+5*i,128+21*i+(row%2)*10-3*row)
            c.rotate(-.29+Math.sin(row*.7+i)*.11)
            c.scale(1.09-.04*row,1.06)
            mark('M-3 -17Q1 -10 8 -14L18 0L7 14Q1 10 -3 17Q2 4 -3 -17',skin,1.37)
            mark('M-5 -3L-1 -13L2 -12L-2 -3ZM-5 3L-1 13L2 12L-2 3Z',grey)
            for(let k=-5;k<=5;k++){
                c.save()
                c.rotate(.226*k)
                const r = 17.8-Math.abs(k)*.74
                mark(`M1.5 0L${r} -1.22L${r+1} 1.12Z`,k===3||k===1?'#464646':'#202020')
                c.restore()
            }
            c.restore()
        }
    }
    mark('M-8 145C26 152 39 149 64 167Q88 177 118 170L129 172L109 178C73 181 68 174 55 170Q17 161 -8 145',mist)
    mark('M-8 146C24 154 44 147 66 168Q82 176 115 171L122 170Q94 181 72 176C43 164 42 164 18 158Z','#232323')
    mark('M46 164C82 182 88 176 119 177Q98 178 79 183C71 182 55 172 49 172Z',black)
    mark('M79 188L123 182L140 185M135 178L94 190M109 196Q127 196 149 184',grey,1.3)
    mark('M108 205Q127 198 139 194L126 203L154 197Q139 208 117 208Z',black)
    mark('M121 177Q121 184 128 189L128 183L137 190L134 180Z',black)
    mark('M32 155C62 156 59 176 104 175C118 175 119 180 134 182Q157 184 163 174Q161 185 141 186C118 184 110 178 97 178Q69 179 55 167Z','#131313')
    mark('M53 163C81 191 109 169 132 190M80 182C97 188 130 180 149 198Q164 205 191 196',skin,1.83)
    mark('M61 176C76 194 104 174 131 189Q115 185 98 188Q72 193 61 176M139 190Q147 195 165 186C150 196 161 204 179 198Q157 212 151 201Z','#262626')
    mark('M131 186a6 6 0 1 1 12 0a6 6 0 1 1 -12 0',wash(131,186,143,186,'#191919','#414141'))
    mark('M142 201a3.6 3.6 0 1 1 7.2 0a3.6 3.6 0 1 1 -7.2 0',black)
    mark('M88 61Q108 27 136 74L167 90Q117 91 103 57Z',grey)
    mark('M8 32C91 -1 76 84 177 57M21 21C79 4 90 77 179 41M92 97Q126 65 184 102',grey,1.2)
    mark('M179 105Q214 83 199 130Q191 99 169 119Q197 94 204 84Q219 61 172 41Q205 46 213 75Q216 88 179 105M179 184Q174 197 194 207Q198 230 219 221Q203 217 201 201Q188 202 179 184',grey)
    mark('M146 193Q171 183 197 207Q215 221 239 217M167 202Q172 233 215 236M153 98Q198 67 172 56M189 102Q219 115 207 159M132 108Q172 115 199 88',grey,1)
    mark('M149 188L184 171L180 180L202 160Q201 182 212 192Q190 181 174 190Q183 182 175 180Z',grey)
    mark('M83 125L100 105L106 101L124 114L124 110L103 93L91 117Z M143 186L173 162L163 184L179 177L172 188L159 190L164 177Z','#3c3c3c')
    mark('M55 196L81 208L103 196M74 202L55 220Q37 227 24 231M90 120L97 98L110 103M131 104L147 109L155 100L171 101',grey,1.05)
}

function botanical(c: CanvasRenderingContext2D) {
    lotus(c,60,55,.36,.15)
    lotus(c,13,156,1.08,-.11)
    lotus(c,294,57,.49,.32)
    lotus(c,260,184,.62,.18)
    fans(c)
    petals(c)
}

// A little granular falloff and a cool, uneven grey wash keep the
// finer negative spaces clear at distance. Paint on a larger sheet
// before filtering to the two small regions in the workshop atlas.
export function sleeves(atlas: CanvasRenderingContext2D) {
    const tile = document.createElement('canvas')
    tile.width=960
    tile.height=520
    const c=tile.getContext('2d',{willReadFrequently:true})!
    c.scale(2,2)
    c.translate(1,2)
    c.lineJoin='round'
    c.lineCap='round'
    let seed=812
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
    for(const left of [false,true]) {
        c.fillStyle=skin
        c.fillRect(-1,-2,480,260)
        c.save()
        c.scale(413/478,1)
        if (left) {
            c.translate(0,-16)
            botanical(c)
            lotus(c,60,55+256,.36,.15)
            lotus(c,294,57+256,.49,.32)
        } else {
            c.translate(0,12)
            serpent(c)
            c.translate(0,-12)
            currents(c)
        }
        c.restore()
        if (!left) {
            // The dark curls break into two points and a flash on the
            // back of the hand. Both share the wrist's UV coordinates.
            const { mark } = tools(c)
            // Continue beyond the bracelet in the direction of the
            // metacarpals so there is no square edge at the wrist.
            mark('M387 72C409 75 419 118 450 140Q423 126 415 106Q406 87 387 72Z',grey)
            mark('M393 97Q408 122 427 128Q412 126 393 97M380 117Q393 121 415 118M386 122Q405 131 411 132',mist,1)
            mark('M379 128Q424 122 465 163Q441 148 415 145L406 154Q412 146 404 141Q438 145 452 155Q419 130 379 128',grey)
            mark('M383 126C414 126 424 141 437 141Q415 138 403 132Q423 132 443 146L436 145L458 163',
                black,.87)
            mark('M378 141Q407 143 426 161L422 152L450 177L430 165L434 175L407 155Q391 144 378 141',black)
            mark('M392 114C426 128 435 145 457 153M405 160Q413 159 430 177M409 128Q448 138 469 167',grey,.75)
            mark('M405 168L429 186L443 178L448 194L475 198L446 188L439 170L430 179Z',black)
            mark('M403 183Q433 191 468 213Q447 198 436 190Z',grey)
            mark('M410 114Q429 116 459 159M402 197Q436 195 471 224',grey,.96)
        }
        const data = c.getImageData(0,0,tile.width,tile.height)
        const p = data.data
        // Blend the handful of lines passing over the inside seam.
        // The first and last two texture pixels double as mip gutters.
        const stride=tile.width*4
        for(let j=0;j<20;j++){
            const y=(j+4)*stride
            const z=(tile.height-5-j)*stride
            const mix=.5*(1-j/20)**2
            for(let u=0;u<stride;u+=4){
                const delta=(p[z+u]-p[y+u])*mix
                p[y+u]+=delta
                p[z+u]-=delta
            }
        }
        p.copyWithin(0,(tile.height-8)*stride,(tile.height-4)*stride)
        p.copyWithin((tile.height-4)*stride,4*stride,8*stride)
        // A little ink spreads under the skin along dark edges. Store
        // the neighbour average in alpha before tinting the grey art.
        for(let i=stride*2;i<p.length-stride*2;i+=4) {
            p[i+3]=(p[i-8]+p[i+8]+p[i-2*stride]+p[i+2*stride])*.25
        }
        for(let i=0;i<p.length;i+=4) {
            const amount = 1-(.79*p[i]+.21*p[i+3])/255
            const gain = Math.min(1,amount*(left ? .89 : .995))
            const dot = (random()+random()-1)*(5+gain*17+gain*(1-gain)*152)
            const f = gain*(1-gain)
            p[i] = 233-184*gain-40*f+dot
            p[i+1] = 181-129*gain-13*f+dot
            p[i+2] = 150-96*gain+18*f+dot
            p[i+3] = 255
        }
        c.putImageData(data,0,0)
        // Pad the wrap before mipmapping. Distant views of the sofa
        // otherwise filter the transparent space beside the arm into it.
        const x=left?771:279
        atlas.drawImage(tile,0,500,960,16,x,1750,480,8)
        atlas.drawImage(tile,0,4,960,16,x,2018,480,8)
        atlas.drawImage(tile,0,0,2,520,x-6,1758,6,260)
        atlas.drawImage(tile,958,0,2,520,x+480,1758,6,260)
        atlas.drawImage(tile,x,1758,480,260)
    }
}
