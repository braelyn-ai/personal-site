// The long sides of the upper galleries and the short return over the
// stairs have identical pipe sections. Measure forward from each pair of
// boots to the centreline of the top tube, in the actor's local frame.
export const gallery = { floor: -8.775, height: 7.605, setback: 2.71, radius: .16 }

export type Guest = {
    lead: number
} & (
    { role: 'gallery', activity: 'hang' | 'watch' | 'listen' } |
    { role: 'pillar', activity: 'fold' | 'rest' | 'ear' } |
    { role: 'washroom', activity: 'rinse' | 'hair' | 'talk' | 'listen' | 'wait' | 'rest' }
)

type Placement = Guest & {
    x: number, z: number, yaw: number, outfit: number, size: number, breadth: number,
    phase: number, energy: number, style: number, tint: number
}
export const guests: Placement[] = []

function add(p: Guest, x: number, z: number, yaw: number, outfit: number, size: number, breadth: number, phase: number) {
    guests.push({ ...p, x,z,yaw,outfit,size,breadth,phase, style:0, energy:.33, tint:.51+.41*Math.sin(phase*2.35) })
}
function rail(side: number, along: number, activity: 'hang' | 'watch' | 'listen',
    lead: number, outfit: number, size: number, breadth: number, phase: number) {
    const back = gallery.setback*breadth
    const x = side ? side*(32.5+back) : along
    const z = side ? along : 42+back
    add({ role:'gallery',activity,lead },x,z,side ? -side*Math.PI/2 : Math.PI,outfit,size,breadth,phase)
}

// Pairs share a glance between phrases. Leave gaps along the rail for
// the pillars, their collars and the cables running along the windows.
rail(-1,55.8,'watch',1,5,1.015,.97,2.1)
rail(-1,62.2,'listen',-1,10,.992,.91,4.2)
rail(-1,83.8,'hang',1,0,1.024,1.02,6.6)
rail(-1,104.7,'watch',-1,15,.99,.97,8.5)
rail(1,59.2,'hang',-1,9,1,.948,3.8)
rail(1,78.2,'listen',-1,7,1.02,1.02,5.6)
rail(1,84.8,'watch',1,1,.988,.923,7.3)
rail(1,106.7,'hang',1,4,1.032,1,1.5)
rail(0,39.7,'watch',1,8,1.009,.958,9.3)

// Backs against the unlit faces of the piers, toes clear of the plinth.
add({role:'pillar',activity:'fold',lead:1},-32.74,52.10,0,2,.996,.966,1.7)
add({role:'pillar',activity:'rest',lead:-1},32.72,51.98,0,15,1.011,.984,4.1)
add({role:'pillar',activity:'ear',lead:-1},32.83,75.98,0,13,.956,.978,6.1)
add({role:'pillar',activity:'rest',lead:-1},-32.66,91.96,Math.PI,3,1.033,.989,11.3)

add({role:'washroom',activity:'rinse',lead:1},-8.4,127.85,Math.PI,7,1.006,.981,9.27)
add({role:'washroom',activity:'hair',lead:-1},8.4,127.81,Math.PI,12,.962,.96,2.62)
add({role:'washroom',activity:'wait',lead:1},6.76,148.38,-.275,0,1.026,1.034,6.34)
add({role:'washroom',activity:'talk',lead:1},34.54,147.45,.818,14,.985,.945,7.1)
add({role:'washroom',activity:'listen',lead:-1},40.16,152.68,-2.324,5,1.05,1.021,3.6)
add({role:'washroom',activity:'rest',lead:1},-37.39,134.31,0,4,.972,.933,4.99)

// Unlike the dancers, a guest leaning on a fixed surface can't sidestep
// the visitor. Reserve their space on the lower floor only.
const downstairs = guests.filter(p=>p.role!=='gallery')
export function occupied(x: number, z: number) {
    if (z<41 || z<120 && Math.abs(x)<29) return false
    for (const p of downstairs) {
        // Keep the same width as the base of the column. This leaves
        // a straight route from either side aisle to the guided walks.
        if (p.role==='pillar') {
            if (Math.abs(x-Math.sign(p.x)*33)<3.3 && Math.abs(z-p.z)<2.78) return true
        } else if ((x-p.x)**2+(z-p.z)**2 < 3.17**2) return true
    }
    return false
}
