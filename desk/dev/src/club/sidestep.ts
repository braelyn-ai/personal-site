import { MathUtils, Vector2, Vector4 } from 'three'
import type { Dancer } from './choreography'
import { walkable } from './path'
import { steps, type Movement } from './steps'

const { smoothstep, smootherstep, lerp, clamp } = MathUtils

// One pair of footsteps, relative to the dancer's original place on the
// floor. The takeoff marks can come from the dance or a previous sidestep.
export class Sidestep {
    readonly offset = new Vector2()
    readonly target = new Vector2()
    progress = 1
    tuck = 0
    delay = 0
    private duration = 1
    private reversing = false
    private readonly from = new Vector2()
    private readonly local = new Vector2()
    private readonly feet = [new Vector4(), new Vector4()]
    private readonly takeoff = [new Vector4(), new Vector4()]
    private readonly landing = [new Vector4(), new Vector4()]
    private readonly pitch = new Vector2()
    private readonly heel = new Vector2()
    private startTuck = 0
    private startTurn = 0
    private turn = 0
    private twist = 0
    private lead = 0
    // One look per encounter. A visitor who stops to dance shouldn't
    // have a permanent audience, even with the music paused.
    private noticed = -Infinity
    private bearing = 0
    private elevation = 0
    glance = 0

    constructor(readonly person: Dancer) {}

    get active() { return this.progress<1 || this.target.lengthSq()>0 }

    reset() {
        this.progress = 1
        this.turn = this.tuck = this.delay = 0
        this.noticed = -Infinity
        this.glance = 0
        this.offset.set(0,0)
        this.target.set(0,0)
    }

    notice(dx: number, dz: number, now: number, dt: number, passing: boolean) {
        const { yaw, size, phase, tint } = this.person
        const range = Math.hypot(dx,dz)
        const first = this.noticed===-Infinity
        if (first) {
            if (!passing) return false
            this.noticed = now
        }
        const elapsed = now-this.noticed
        const lead = .145+.075*tint
        const hold = .48+.22*(.5+.5*Math.sin(phase))
        this.glance = smoothstep(elapsed,0,lead+.055)*(1-smoothstep(elapsed,hold,hold+.39))
        if (elapsed<hold+.39) {
            const angle = Math.atan2(dx,dz)-yaw
            // Follow the short arc across the back of the head. Pick one
            // shoulder to look over instead of flipping from +pi to -pi.
            if (first) this.bearing = Math.atan2(Math.sin(angle),Math.cos(angle))
            const delta = angle-this.bearing
            const turn = Math.atan2(Math.sin(delta),Math.cos(delta))
            this.bearing += clamp(turn,-5.5*dt,5.5*dt)
            this.elevation = Math.atan2(12.8*size-13,Math.max(3,range))
        } else if (range>10 && !passing) this.noticed=-Infinity
        return elapsed>=lead
    }

    begin(destination: Vector2, seconds: number, dance: Movement) {
        this.from.copy(this.offset)
        this.startTuck = this.tuck
        this.startTurn = this.turn
        const { breadth, yaw, phase } = this.person
        const c = Math.cos(yaw), s = Math.sin(yaw)
        const x = destination.x-this.from.x, z = destination.y-this.from.y
        this.local.set(c*x-s*z, s*x+c*z).divideScalar(breadth)
        this.lead = (Math.abs(this.local.x)<.2 ? Math.sin(phase) : this.local.x)>0 ? 1 : 0
        const returning = destination.lengthSq()===0
        this.twist = returning ? 0 : (this.lead ? 1 : -1)*(.46+.13*Math.cos(phase*3))*Math.min(1,this.local.length()/2)
        this.heel.copy(this.active ? this.pitch : dance.pitch)
        for (let i=0; i<2; ++i) {
            const side = i*2-1
            this.takeoff[i].copy(this.active ? this.feet[i] : dance.boots[i])
            if (returning) this.landing[i].copy(dance.boots[i])
            else this.landing[i].set(side*.95,.85,-side*.28*this.twist,side*.13+.32*this.twist)
        }
        this.target.copy(destination)
        this.reversing = false
        this.progress = 0
        this.duration = seconds
    }

    advance(dt: number, blocked: boolean, urgent: boolean) {
        // If the visitor doubles back during recovery, pull the leading
        // foot back along its arc. The other foot is still carrying weight.
        const returning = this.target.lengthSq()===0
        if (returning && blocked && this.progress<.54) this.reversing = true
        const pace = this.reversing ? -1.5 : urgent && !returning ? 1.5 : 1
        const t = this.progress = MathUtils.clamp(this.progress+pace*dt/this.duration,0,1)
        const body = smoothstep(t,.11,.88)
        const transfer = smoothstep(t,0,.81)
        this.offset.lerpVectors(this.from,this.target,body)
        this.tuck = lerp(this.startTuck,this.target.lengthSq() ? 1 : 0,transfer)
        this.turn = lerp(this.startTurn,this.twist,transfer)
        // Subtract the root's travel from each ankle independently. While
        // a sole is planted it stays at a fixed point in world space.
        const settle = 1-smoothstep(t,0,.14)
        const lift = .42+.42*Math.min(1,this.local.length()/3)
        for (let i=0; i<2; ++i) {
            const flight = i===this.lead ? smootherstep(t,.055,.465) : smootherstep(t,.535,.945)
            const rise = 4*flight*(1-flight)
            const foot = this.feet[i].lerpVectors(this.takeoff[i],this.landing[i],flight)
            foot.x += this.local.x*(flight-body)
            foot.z += this.local.y*(flight-body)
            // Finish settling a heel already in the air as the weight shifts.
            foot.y = .85+(foot.y-.85)*settle+rise*lift
            this.pitch.setComponent(i,this.heel.getComponent(i)*settle+rise*(.29-.38*flight))
        }
        if (this.reversing && t===0) {
            this.target.copy(this.from)
            this.progress = 1
        }
    }

    // Keep dancing from the waist up. Load the supporting knee, settle
    // over the leading foot and draw the elbows in as the visitor passes.
    apply(motion: Movement) {
        if (this.active) this.shiftWeight(motion)
        if (!this.glance) return
        const { center, hips, chest, head } = motion
        const look = this.glance
        const yaw = clamp(this.bearing,-1.82,1.82)
        // The rig stores absolute angles. Let the head lead, then bring
        // the shoulders round for a pass behind the dancer. Keep some nod.
        const shoulders = look*look
        hips.y = lerp(hips.y,.115*yaw,shoulders*.8)
        chest.y = lerp(chest.y,.4*yaw,shoulders*.93)
        head.y = lerp(head.y,clamp(yaw,chest.y-1.19,chest.y+1.19),look*.97)
        head.x = lerp(head.x,this.elevation+clamp((center.y-7.36)*.16,-.32,.08),look*.83)
        head.z *= 1-.64*look
    }

    private shiftWeight({ boots, pitch, center, hips, chest, head, hands }: Movement) {
        const { progress, tuck, turn, local } = this
        const transfer = Math.sin(Math.PI*progress)
        pitch.copy(this.pitch)
        for (let i=0; i<2; ++i) {
            boots[i].copy(this.feet[i])
            hands[i].x = lerp(hands[i].x,(i*2-1)*1.48,tuck*.62)
            hands[i].z = lerp(hands[i].z,1.56,tuck*.59)
        }
        center.x = center.x*(1-.79*tuck) - .081*local.x*Math.sin(2*Math.PI*progress)
        center.z *= 1-.81*tuck
        // A wide travelling move can leave the trailing ankle well outside
        // the hips. Carry weight between both marks until the foot releases.
        const balance = .78*transfer*transfer
        center.x = lerp(center.x,(boots[0].x+boots[1].x)*.5,balance)
        center.z = lerp(center.z,(boots[0].z+boots[1].z)*.5,balance)
        center.y = lerp(center.y,6.91,.54*tuck)-(.13+.24*Math.min(1,local.length()/3))*transfer*transfer
        hips.y = lerp(hips.y,.34*turn,.75*tuck)
        chest.y = lerp(chest.y,turn,.78*tuck)
        chest.z -= .028*local.x*transfer
        head.y -= .76*turn
    }
}

// Probe gaps to either side of the projected path once per step. Prefer
// the nearest side unless a neighbour, column or wall is in the way.
function landing(out: Vector2, step: Sidestep, nearby: Sidestep[], nx: number, nz: number, dx: number, dz: number, space: number) {
    const { x,z } = step.person
    const { x:ox,y:oz } = step.offset
    const across = nx*dx+nz*dz
    const lateral = across+nx*ox+nz*oz
    const side = lateral<0 ? -1 : 1
    let best = Infinity
    out.copy(step.offset)
    for (const sign of [side,-side]) {
        const width = space-sign*lateral
        if (width<=0) continue
        for (const skew of [0,.5,-.5,.87,-.87]) for (const less of [0,.72,1.3]) {
            if (width<=less) continue
            const reach = sign*Math.min(width-less,4.52/Math.hypot(1,skew))
            const u = ox+(nx-nz*skew)*reach, v = oz+(nz+nx*skew)*reach
            // Leave room for one more shuffle if the visitor doubles back
            // into a dancer who has already stepped to the usual limit.
            const reachLimit = step.active ? 5.64 : 4.78
            const scale = Math.max(1,Math.hypot(u,v)/reachLimit)
            const tx=x+u/scale, tz=z+v/scale
            if (!walkable(tx,tz) || !walkable((x+ox+tx)/2,(z+oz+tz)/2) ||
                Math.abs(tx)>43.5 || Math.abs(tx)>28 && tz<39.4) continue
            const gap = sign*(across+nx*u/scale+nz*v/scale)
            // After a U-turn the nearest shoulder can be backed against
            // the limit of its reach. Check the whole step to the other
            // side so they don't step through the visitor on the way.
            const ax=u/scale-ox, az=v/scale-oz
            const t=clamp(-((dx+ox)*ax+(dz+oz)*az)/(ax*ax+az*az+.0001),0,1)
            const clearance=Math.hypot(dx+ox+t*ax,dz+oz+t*az)
            // Crossing in front is only worth it from near the centreline.
            let cost = skew*skew + 3*(space-gap)**2 + (sign===side ? 0 : 1.65+6*Math.abs(lateral))
            cost += 92*Math.max(0,3.04-gap)**2+164*Math.max(0,2.88-clearance)**2
            if (cost>=best) continue
            for (const other of nearby) {
                const rx=tx-other.person.x, rz=tz-other.person.z
                const room = Math.min(Math.hypot(rx,rz), Math.hypot(rx-other.target.x,rz-other.target.y),
                    Math.hypot(rx-other.offset.x,rz-other.offset.y))
                cost += 2*Math.max(0,5-room)**2+5*Math.max(0,3.8-room)**2
            }
            if (cost<best) {
                out.set(u/scale,v/scale)
                best = cost
                if (cost===0) return
            }
        }
    }
}

export function passingCrowd(people: Dancer[], music: Parameters<typeof steps>[0]) {
    const states = people.map(p=>p.role==='floor' || p.role==='edge' ? new Sidestep(p) : undefined)
    const dancers = states.filter((p): p is Sidestep => !!p)
    const neighbours = dancers.map(a=>dancers.filter(b=>a!==b &&
        (a.person.x-b.person.x)**2+(a.person.z-b.person.z)**2 < 15**2))
    const sample = steps(music)
    const spot = new Vector2(), home = new Vector2(), heading = new Vector2()
    let lastX=0, lastZ=0, previous=-1

    // Sample the dancers where their feet are now, not at their reserved
    // landing spots. Shorten the stride in a group and yield to the person
    // directly ahead. A clear path to either side stays open immediately.
    function pace(position: Vector2, direction: Vector2, travel: number) {
        const length = direction.length()
        if (!length || !travel) return 1
        const ux=direction.x/length, uz=direction.y/length
        let density=0, space=1
        for (const step of dancers) {
            let dx=step.person.x+step.offset.x-position.x
            let dz=step.person.z+step.offset.y-position.y
            const d2=dx*dx+dz*dz
            if (d2>=100) continue
            density += 1-smoothstep(d2,9,100)
            // When doubling back, yield to an ankle already in flight
            // across our new course, until the dancer has put it down.
            if (step.progress<1) {
                const x=step.target.x-step.offset.x, z=step.target.y-step.offset.y
                const t=clamp(-(x*dx+z*dz)/(x*x+z*z+.0001),0,1)
                dx+=x*t
                dz+=z*t
            }
            const ahead=dx*ux+dz*uz
            if (ahead<=0 || ahead>7.5) continue
            const across=Math.abs(dx*uz-dz*ux)
            const lane = 1-smoothstep(across,1.9-.76*step.tuck,3.8-.51*step.tuck)
            space = Math.min(space,1-.94*lane*(1-smoothstep(ahead,2.95,7.5)))
            // Even a long frame shouldn't put the camera inside a dancer
            // while their weight is still on the foot in front of us.
            if (across<2.6) {
                const gap = ahead-Math.sqrt(2.6**2-across*across)
                // A glancing pass can brush a shoulder. Hard-stopping on
                // a tangent could pin both people against a neighbour.
                const brush = smoothstep(across,2.09,2.6)
                space = Math.min(space,Math.max(0,gap)/travel+brush)
            }
        }
        return space*(1-.41*smoothstep(density,.95,3.45))
    }

    function update(px: number, pz: number, now: number, beat: number, period: number, onLevel: boolean, course?: Vector2) {
        const dt = now-previous
        const vx=px-lastX, vz=pz-lastZ, travel=Math.hypot(vx,vz)
        const cut = previous<0 || dt>.45 || travel>3.5
        previous=now
        lastX=px
        lastZ=pz
        const speed = !cut && dt>0 ? Math.min(26,travel/dt) : 0
        // Prefer steering input through a turn. Guided walks and coasting
        // use actual displacement. Looking around in place has no heading.
        if (course?.lengthSq()) heading.copy(course).normalize()
        else if (speed<=.7) heading.set(0,0)
        else heading.set(vx/travel,vz/travel)
        const { x:ux, y:uz } = heading
        // Account for the last few centimetres of momentum in a turn.
        const coast = speed>.7 ? Math.min(.045/dt,1.2/travel) : 0
        const x0=px+vx*coast, z0=pz+vz*coast

        for (let i=0; i<dancers.length; ++i) {
            const step = dancers[i]
            if (cut || !onLevel) step.reset()
            if (!onLevel) continue
            const p=step.person, dx=p.x-x0, dz=p.z-z0
            if (!step.active && !step.glance && dx*dx+dz*dz>18*18) continue
            const ahead = dx*ux+dz*uz, across = dx*uz-dz*ux
            const space = (p.role==='edge' ? 4.65 : 4.19)+.17*Math.sin(p.phase)
            const seconds = period*(1.15+.12*Math.cos(p.phase*2))
            const distance = Math.hypot(dx,dz)
            // Check the committed landing spot as well as home. A hard
            // turn into someone's new spot can prompt one more short step.
            const tx=dx+step.target.x, tz=dz+step.target.y
            const along = tx*ux+tz*uz
            const margin = step.active ? 2.95 : space-.42
            const lateral = Math.abs(tx*uz-tz*ux)
            const approaching = along>0 && along<Math.max(6.6,speed*(seconds+.1)+1.2) && lateral<margin
            const close = Math.hypot(tx,tz)<margin-.24
            // Let the dancer see the approach before shifting weight. Only
            // a few neighbours glance across a clear lane as we pass them.
            const incoming = along>0 && along<Math.max(6.6,speed*(seconds+.29)+1.4) && lateral<margin
            const passing = p.tint>.53 && along>0 && along<4.2 && lateral<5.4
            const ready = step.notice(px-p.x-step.offset.x,pz-p.z-step.offset.y,now,Math.max(0,dt),
                incoming || passing || close)
            const rushed = cut || speed>0 && along<2+speed*.32
            // Finish transferring weight before changing course. Replanning
            // with both legs spread would yank the hips off the support foot.
            if ((approaching || close) && (ready || rushed || step.active) && step.progress===1) {
                if (approaching) landing(spot,step,neighbours[i],uz,-ux,dx,dz,space)
                else {
                    const d = Math.hypot(tx,tz)
                    const nx = d ? tx/d : 1, nz = d ? tz/d : 0
                    landing(spot,step,neighbours[i],nx,nz,dx,dz,space)
                }
                if (spot.distanceToSquared(step.target)>.15) {
                    const time = approaching && speed ? clamp((along-2)/speed,.27,seconds) : seconds
                    step.begin(spot,time,sample(p,beat,1))
                    step.delay=.26+.26*p.tint
                }
            }
            if (!step.active) continue
            if (distance<space+1.6 || ahead>0 && ahead<Math.max(7.25,speed) && Math.abs(across)<space) {
                step.delay=.26+.26*p.tint
            } else if (step.progress===1 && (step.delay-=dt)<=0) {
                // Both boots of the underlying routine touch down on a kick.
                // Rejoin that exact pair of marks, even after a long pause.
                const kick = Math.ceil(beat+1)
                step.begin(home,(kick-beat)*period,sample(p,beat===0 ? 0 : kick,1))
                continue
            }
            if (step.progress<1) {
                const x=dx+step.offset.x, z=dz+step.offset.y
                const front=x*ux+z*uz
                const urgent=front>0 && front<speed*.34 && Math.abs(x*uz-z*ux)<2.78
                step.advance(cut ? 1 : Math.max(0,dt),approaching || close,urgent)
            }
        }
    }
    return { states, update, pace }
}
