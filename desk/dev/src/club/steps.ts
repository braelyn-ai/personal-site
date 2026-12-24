import { MathUtils, Vector2, Vector3, Vector4 } from 'three'
import type { Dancer } from './choreography'

const { smoothstep, smootherstep, lerp } = MathUtils
const { sin, cos, PI, floor } = Math
const mod = (x: number, n: number) => x - n*floor(x/n)

// Each row is a person's repertoire, starting with their favourite. Big
// travelling moves and the staggered drop need a full metre of space.
export enum Move {
    Sway, Rock, TwoStep, Reach, Stomp, Shuffle, Float, Sweep, Run, Punch,
    Pull, Pocket, Roll, Halo, Scissors, Drop, HeelToe, Wave,
}
const { Sway, Rock, TwoStep, Reach, Stomp, Shuffle, Float, Sweep, Run,
    Punch, Pull, Pocket, Roll, Halo, Scissors, Drop, HeelToe, Wave } = Move

// Breaks measured on the records, in beats. Use the same playhead as
// the feet. Seeking or re-entering the room must not restart a build.
const breaks: Record<string, [number,number][]> = {
    club:[[0,32],[172,192],[320,352],[448,456],[628,704],[816,832],[952,992]],
    sphinx:[[532,544]],
    temple:[[452,480]],
}
type Cue = { ease:number, lift:number }
export function crowdCue(cue: Cue, beats: number, record?: string) {
    cue.ease=cue.lift=0
    if (!record) return
    for (const [start,end] of breaks[record] ?? []) {
        if (beats<start || beats>=end+12) continue
        cue.ease=smoothstep(beats,start,start+3)*(1-smoothstep(beats,end-2,end))
        cue.lift=smoothstep(beats,end-4,end)*(1-smoothstep(beats,end+2,end+12))
        break
    }
}

const phrases = [
    [Sway, Rock, Float, Pocket, Sway, TwoStep, Wave, Rock],
    [Rock, Pocket, HeelToe, Sway, Wave, TwoStep, Roll, Float],
    [TwoStep, Scissors, Reach, TwoStep, Shuffle, Pocket, Stomp, Halo],
    [Reach, Halo, TwoStep, Wave, Roll, Scissors, Reach, Rock],
    [Stomp, Punch, Scissors, TwoStep, Stomp, Roll, HeelToe, Reach],
    [Shuffle, HeelToe, Pocket, Scissors, Rock, Shuffle, TwoStep, Halo],
    [Float, Wave, TwoStep, Sway, Pocket, Rock, Float, Roll],
    [Sweep, Halo, Punch, Drop, Scissors, Run, Pull, HeelToe],
    [Run, HeelToe, Scissors, Pull, Drop, Sweep, Shuffle, Halo],
    [Punch, Drop, Run, Halo, Sweep, HeelToe, Scissors, Pull],
    [Pull, Scissors, Sweep, Halo, Run, Punch, HeelToe, Drop],
]

function stepAt(p: Dancer, index: number) {
    const pattern = phrases[p.style]
    const opening=p.style===Sway || p.style===Float ? 0 : floor(p.phase)
    return pattern[mod(opening+(p.tint>.5 ? index : -index),pattern.length)]
}

export function phrase(dancer: Dancer, beats: number) {
    const { role, phase, style, tint } = dancer
    if (role !== 'floor' && role !== 'edge' && role !== 'balcony') {
        return { from:style, to:style, mix:0, length:1, count:beats }
    }
    const length = role==='edge' ? 8 : 12+4*(floor(phase*7)%4)
    const count = beats + 4*floor(tint*length/4)
    const index = floor(count/length)
    return {
        from:stepAt(dancer,index), to:stepAt(dancer,index+1), count, length,
        mix: smoothstep(count-index*length,length-2,length),
    }
}

// Key a wrist in the unbent torso's coordinates, mirrored by side. Negative
// widths cross the sternum. Cubic tangents carry momentum around corners.
type Mark = [width: number, height: number, forward: number, roll: number]
function track(out: Vector4, path: Mark[], t: number) {
    const n=path.length, k=floor(t), f=t-k
    const a=path[mod(k-1,n)], b=path[mod(k,n)], c=path[mod(k+1,n)], d=path[mod(k+2,n)]
    const d0=.5*f*(1-f)*(1-f), d1=.5*f*f*(f-1), u=f*f*(3-2*f)
    for (let i=0;i<4;i++) out.setComponent(i,lerp(b[i],c[i],u)+d0*(c[i]-a[i])+d1*(d[i]-b[i]))
    return out
}

// Coil, cut across the chest, recoil and open the arm. The two sides
// pass at different heights and depths so the forearms can cross.
const slice: Mark[] = [
    [-1.25,10.96,2.18,1.15], [.22,11.31,2.57,.82], [2.91,10.38,2.4,.51], [2.43,8.73,1.86,.28],
    [.63,8.52,1.85,.85], [1.73,9.12,2.36,.74], [2.82,10.96,2.62,.36], [1.04,11.37,2.86,.82],
]
// One arm frames the crown as the other catches at the waist.
const arch: Mark[] = [
    [1.65,9.49,2.28,.63], [3.23,11,2.63,.88], [2.33,13.07,1.73,1.33], [.59,14.55,.97,1.54],
    [1,14.36,1.64,1.23], [2.52,12.85,2.28,.86], [2.43,10.56,2.19,.44], [1.13,9.15,1.74,.22],
]
const guard: Mark[] = [
    [1.26,9.77,2.09,.9], [1.73,10.59,2.61,.71], [1.85,11.23,2.38,.69], [1.43,11.91,2.11,.57],
    [.62,11.67,4.48,1.31], [1.17,10.18,3.82,1.26], [1.96,8.96,2.37,.78], [1.55,9.13,1.81,.67],
]

function movement() {
    return {
        center:new Vector3(), hips:new Vector3(), chest:new Vector3(), head:new Vector3(),
        hands:[new Vector4(),new Vector4()], grip:new Vector2(), trail:new Vector2(),
        boots:[new Vector4(),new Vector4()], pitch:new Vector2(),
    }
}
export type Movement = ReturnType<typeof movement>

// The landing mark is a function of the actual impact beat, independent
// of the changing upper-body blend. Keep its yaw as well as its position.
function mark(out: Vector4, p: Dancer, k: number, s: number, lead: number, move: Move) {
    const { phase,role,energy }=p
    const side=s*lead, bar=PI*k/2
    const width=1.13+.116*cos(phase*3)
    const x=s*width, z=.23*s*sin(phase*2.4), yaw=s*(.15+.09*sin(phase))
    if (move===Drop) {
        const t=mod(k,8)
        // Open the trailing foot out to the side before taking weight.
        if (t>=2 && t<6) return side>0 ? out.set(s*1.02,.85,2.07,yaw) : out.set(s*1.6,.85,-3.23,s*1.29)
        return out.set(x,.85,z,yaw)
    }
    if (role==='edge') {
        const travel=PI*k/4+phase
        const depth=move===Run ? 1.34*cos(bar+.79) : .32*sin(bar+phase)
        return out.set(x+1.25*sin(travel)+.16*sin(travel*2),.85,
            z+.84*cos(travel)+depth, yaw+.42*cos(travel))
    }
    if (move===Sway || move===Float || move===Wave) return out.set(x,.85,z,yaw)
    const turn=sin(bar+.84)
    const slide=move===TwoStep || move===Halo || move===Shuffle
    const swivel=move===HeelToe || move===Scissors
    const travel=slide ? .43*lead : swivel ? .22 : .103
    const depth=move===Shuffle ? .62 : move===Stomp ? .5 : .25
    return out.set(x+travel*energy*turn,.85,z+depth*cos(bar+.44)*energy,
        yaw+(swivel ? .46 : .13)*turn)
}

function swingFoot(out: Vector4, dest: Vector4, p: Dancer, count: number, length: number, s: number,
    lead: number, clearance: number) {
    const age=mod(count-(s===lead ? 0 : 1),2)
    const k=Math.round(count-age)
    const move=stepAt(p,floor(k/length))
    mark(out,p,k,s,lead,move)
    if (age<=1) return 0
    const next=stepAt(p,floor((k+2)/length))
    mark(dest,p,k+2,s,lead,next)
    const flight=smootherstep(age,1.025,1.975)
    out.lerp(dest,flight)
    // Let the heel leave first. A shuffle snaps up early, while the
    // high stomp hangs at its apex and comes down late on the kick.
    const fast=move===Shuffle || move===Run
    const weight=4*flight*(1-flight)*(1+(fast ? .53 : move===Stomp ? -.47 : .12)*(.5-flight))
    const planted=move===Sway || move===Float || move===Wave || (move===Drop && (mod(k,8)===2 || mod(k,8)===3))
    if (weight===0 || planted && move===next) return 0
    const edge=p.role==='edge'
    const lift=edge ? 1.41+.34*cos(count*PI/2+p.phase) : p.energy*(
        move===Stomp ? .86 : fast ? .65 : move===Pocket || move===Rock ? .24 : .44)
    const spread=move===Halo ? 1.46 : move===HeelToe ? -.23 : move===Sweep ? .78 : .18
    out.x+=weight*s*spread*(edge ? 1 : .53)*clearance
    out.y+=weight*lift
    out.z+=weight*(fast ? 2.96*flight-1.42 : move===Punch || move===Stomp ? 1.26 : .29)*(edge ? 1 : .56)
    out.w+=weight*s*(move===HeelToe ? -.64 : .115)
    return weight*lift*(fast ? .52-.65*flight : .32-.22*flight)
}

// The feet, hips, ribs and gaze use different clocks. Slow dancers take
// four kicks to transfer weight. Faster dancers catch the syncopation
// with their shoulders while the knees still absorb each downbeat.
function body(out: Movement, move: Move, p: Dancer, t: number, lead: number, clearance: number, music: Cue) {
    const { energy,phase,role,tint }=p
    const edge=role==='edge'
    const quiet=move===Sway || move===Float || move===Wave
    const low=move===Pocket || move===Rock
    const heavy=move===Stomp || move===Punch
    const cut=move===Sweep || move===Scissors
    const vibe=sin(phase*17.64)
    const beat=PI*t, long=beat*.25+phase
    const step=beat+.16*vibe*sin(2*beat)
    const delay=.29+.18*vibe
    const slow=sin(long+.63*vibe)
    const weight=lead*sin(step-.13), follow=lead*sin(step-delay)
    const rock=quiet ? slow : low || move===Halo ? lead*sin(beat*.5+.27) : weight
    const intensity=1-(.16+.22*tint)*music.ease+.08*music.lift
    const power=energy*(.89+.084*sin(long*.5+phase)+.065*vibe*cos(beat))*intensity
    const kick=.5+.5*cos(2*beat-.06)
    const sink=kick*(1-(.24+.18*vibe)*(1-kick))
    const bounce=power*(quiet ? .196 : low ? .34 : heavy ? .69 : .48)*sink
    const wave=move===Wave ? sin(.5*beat-.8) : 0
    const k=mod(t,8)
    const drop=move===Drop ? smoothstep(k,1.52,3.35)*(1-smoothstep(k,4.21,6.12)) : 0
    const spread=edge ? cos(long)*.28 : move===HeelToe ? .2*follow : .084*slow
    // Wind the shoulder up before the wrist crosses the body, once per
    // two beats. On the return the other shoulder takes the lead.
    const whip=lead*cos(.5*beat+.39)
    const turn=power*(cut ? .43*whip : move===Punch ? -.36*whip : quiet ? .11*slow :
        move===Halo ? -.23*whip : low ? .14*rock : .23*lead*cos(step+.42))
    const angle=quiet ? .14*sin(long-.46) : (move===Halo ? -.149*whip : .084*follow*power)+.043*slow
    const lean=.067+.054*cos(long+.2)+.052*vibe+(heavy ? .263 : .118)*bounce+.19*wave+.132*drop
    const travel=edge && move!==Drop ? 1.22*sin(long-.27)+.14*sin(2*long) : 0
    const sway=quiet ? .61*slow : (edge ? .27 : .45)*rock*power
    out.center.set(travel+sway*(1-drop),7.36-(edge ? .398 : .182)-bounce+(quiet ? .063*sin(long) : 0)
        -drop*(2.94-bounce),-.135+(edge && move!==Drop ? .78*cos(long-.27) : .11*cos(step))-.18*wave+.26*drop)
    out.hips.set(.045-.076*wave,spread+turn*.48,-.079*rock*(1-drop))
    out.chest.set(lean,spread-turn+.096*sin(long+.36),angle+.054*wave)
    const glance=.58*smoothstep(sin(.37*long+phase),.53,.95)*vibe
    const nod=quiet || low ? .057*cos(beat+.71*phase) : (.052+.104*power)*cos(2*beat-2*delay-.39)
    const answer=!quiet && !edge && !cut && move!==Halo && move!==Punch
    const front=smoothstep(energy,.54,1.08)
    out.head.set(lean*.63+nod+.097*sin(long*.68)+.17*wave-(move===Reach ? .23 : 0)-.12*music.lift*front,
        spread-.54*turn+.17*sin(.5*long)+glance,-.41*angle+(quiet ? .068*slow : .055*sin(step-delay)))
    // Let long hair catch up to the shoulder after each turn. Deriving
    // the lag from the beat also works when a dancer was off screen.
    const recoil=quiet ? .09*cos(long) : (cut ? .27*lead*sin(.5*beat-.24) : .144*follow)*power
    out.trail.set(recoil-.38*turn+.079*slow,-.06-.22*bounce-.37*Math.abs(recoil))

    for (let i=0;i<2;i++) {
        const s=i*2-1, side=s*lead
        const arm=out.hands[i]
        const arc=step-delay-.12+.11*vibe
        const stroke=.5+.5*side*cos(arc), pull=stroke*stroke
        const circle=.5*beat+.6*vibe+s
        const bar=t-delay/PI+(side>0 ? 0 : 2)
        const loose=.3+.21*sin(long+s)
        let grip=loose
        switch (move) {
            case Sway:
                if (side>0 && tint>.33) arm.set(1.45+.32*slow,8.63+.42*sin(long-.37),1.87+.28*slow,.7)
                else arm.set(2.06-.18*s*slow,6.87+.31*s*sin(long-.72),.81+.45*cos(long+s),.17)
                break
            case Float:
                arm.set(1.43+.4*sin(long+s),9.5+1.13*cos(long+s)+.58*s*slow,1.93+.47*s*slow,.58)
                grip=.13
                break
            case Wave:
                arm.set(1.86+.44*cos(circle),8.36+1.16*sin(circle),1.7+.51*cos(circle),.51+.31*wave)
                break
            case Pocket:
                arm.set(1.58-.65*stroke,8.76+.92*side+.53*sin(circle),2.18+.45*stroke,.41)
                grip=.58+.21*side
                break
            case Rock:
                if (side<0) arm.set(2.07+.15*slow,6.83+.28*rock,.91+.53*rock,.19)
                else arm.set(1.66+.36*sin(long+s),9.1+.75*s*rock,1.72+.75*stroke,.42)
                break
            case TwoStep:
                arm.set(1.93-.88*stroke,7.79+2.9*pull-.32*sink,1.35+1.44*stroke,.42-.37*pull)
                grip=.54+.29*stroke
                break
            case Reach:
            case Pull: {
                const rise=move===Pull ? .53+.42*side*cos(circle-s) : .28+.72*smoothstep(sin(long+s*1.78),-.45,.79)
                arm.set(1.94+.83*sin(circle),9.72+rise*4.11+.53*stroke,2.21-.88*rise+.48*stroke,1.16-.48*rise)
                grip=move===Pull ? .52+.44*rise : .17+.52*tint
                break
            }
            case Run:
            case Shuffle:
                arm.set(2.18-1.11*stroke,7.44+3.69*stroke+.22*sin(circle),.54+2.52*stroke,.37)
                grip=.77
                break
            case Stomp:
                arm.set(1.78-1.28*pull,10.88-1.87*sink+.35*slow-.49*side,2.24+1.23*pull,.86)
                grip=.72+.26*sink
                break
            case Roll:
                arm.set(1.46+1.04*cos(circle),9.39+1.36*sin(circle),2.25+.64*s*follow,.79+.32*cos(circle))
                grip=.28+.22*cos(circle-.34)
                break
            case HeelToe:
                arm.set(2.26+sin(arc-.37*s)*.56,7.68+stroke*.87,1.42+.76*cos(circle),.41)
                grip=.45+.21*side
                break
            case Sweep:
            case Scissors:
                track(arm,slice,bar*2)
                if (move===Sweep) arm.x+=1.79*smoothstep(arm.x,1.1,3)
                grip=.88-.65*smoothstep(arm.x,.04,2.13)
                break
            case Halo:
                track(arm,arch,bar*2+4)
                grip=.16+.64*smoothstep(arm.y,10.32,14.18)
                break
            case Punch:
                track(arm,guard,bar*2)
                grip=.95
                break
            case Drop:
                track(arm,guard,t-1.08+side*.41)
                arm.x=lerp(arm.x,1.39-.54*side,drop)
                arm.y=lerp(arm.y,10.94+1.02*side,drop)
                arm.z=lerp(arm.z,3.66+.48*side,drop)
                arm.w=lerp(arm.w,1.25,drop)
                grip=.76+.21*drop
                break
        }
        // A solo response over a four-bar phrase. Only the more active
        // dancers join in, with a second wave just as the bass returns.
        if (answer) {
            const solo=smoothstep(cos(.125*beat+phase*1.72+side*1.21),.39,.93)*(1-.66*music.ease)
            const join=music.lift*(side>0 ? smoothstep(vibe,-.89,.12) : smoothstep(tint,.67,.95))
            const high=front*(1-(1-solo)*(1-join))
            arm.x=lerp(arm.x,2.13+.84*sin(circle*.5),high)
            arm.y=lerp(arm.y,14.48+.43*cos(arc-.31),high)
            arm.z=lerp(arm.z,1.53+.4*follow,high)+3.6*high*(1-high)
            grip=lerp(grip,.25+.65*tint,high)
        }
        out.grip.setComponent(i,grip)
        const volume=(edge ? 1 : Math.min(1,.32+power*.69))*(.71+.29*clearance)
        arm.x=s*(1.9+(arm.x-1.9)*volume+.132*sin(long+s))
        arm.y=7.21+(arm.y-7.21)*volume+.12*sin(circle+phase)
        arm.z=1.01+(arm.z-1.01)*volume+.15*cos(circle+s)
        arm.w=s*(arm.w+.18*sin(long+s)+.12*sin(arc-.31))
    }
}

// Scratch data is reused for every person. Blend targets before solving
// the bones so wrists follow unbroken arcs and limb lengths stay fixed.
export function steps(music: Cue = { ease:0, lift:0 }) {
    const a=movement(), b=movement(), target=new Vector4()
    return (p: Dancer, beats: number, clearance: number) => {
        const lead=sin(p.phase*2.67)>0 ? 1 : -1
        const { from,to,mix,count,length }=phrase(p,beats+.018*sin(p.phase*34))
        body(a,from,p,count,lead,clearance,music)
        if (mix) {
            body(b,to,p,count,lead,clearance,music)
            a.center.lerp(b.center,mix)
            a.hips.lerp(b.hips,mix)
            a.chest.lerp(b.chest,mix)
            a.head.lerp(b.head,mix)
            a.grip.lerp(b.grip,mix)
            a.trail.lerp(b.trail,mix)
            for(let i=0;i<2;i++) a.hands[i].lerp(b.hands[i],mix)
        }
        for(let i=0;i<2;i++) {
            const pitch=swingFoot(a.boots[i],target,p,count,length,2*i-1,lead,clearance)
            // Hold the same landing marks when the bass cuts out. The
            // airborne boot clears the floor by a smaller amount.
            a.boots[i].y=.85+(a.boots[i].y-.85)*(1-.48*music.ease)
            a.pitch.setComponent(i,pitch*(1-.48*music.ease))
        }
        return a
    }
}
