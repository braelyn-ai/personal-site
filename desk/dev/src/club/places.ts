// The recorder and the admin floor plans share an origin, cell size (0.5 m)
// and orientation. Keep IDs stable when scenery changes. They live in daily totals.
export const plans = {
    club: { name: 'Club', offset: 0, cols: 43, rows: 31 },
    floor: { name: 'Warehouse', offset: 2000, cols: 38, rows: 37 },
    loft: { name: 'Upstairs', offset: 4000, cols: 38, rows: 37 },
}

export type Plan = keyof typeof plans
export const zones = {
    entry: 'Front door', desk: 'Desk', gallery: 'Gallery', stairs: 'Club stairs',
    floor: 'Dance floor', podium: 'Rear podium', booth: 'DJ booth', washroom: 'Washroom',
    passage: 'Passage', garage: 'Lift bay', workshop: 'Workbench', bikes: 'Street bikes',
    supermotos: 'Supermotos', lounge: 'Lounge',
    hi_fi: 'Listening area', kitchen: 'Kitchen', landing: 'Stairs & landing',
    cabin: 'Driver’s seat', visuals: 'Visuals', backrooms: 'Backrooms',
}

export type Zone = keyof typeof zones

export const actions = {
    enter: 'Open the door', social: 'Social link', stand: 'Stand up', sit: 'Return to chair',
    terminal: 'Terminal', notebook: 'Notebook', article: 'Blog post or archive',
    github: 'GitHub Octocat', bagel: 'Bagel ratings', ipod: 'iPod', r1: 'Model R1', rx7: 'Model RX-7',
    powder: 'Powder', scope: 'Change light show', button: 'Inspect red button', emergency: 'Press red button',
    stairs: 'Take the stairs', podium: 'Walk to podium', dance: 'Dance on the floor',
    dance_podium: 'Dance on the podium', hands: 'Raise hands', booth: 'Inspect DJ booth', poster: 'Why This poster',
    lift: 'Operate lift', lights: 'Pop-up headlights', cabin: 'Sit in RX-7', bedroom: 'Try bedroom door',
    todo: 'Read spark plug note', plugs: 'Collect spark plugs', hood: 'Open RX-7 hood', install: 'Install spark plugs', start_rx7: 'Start RX-7',
    rebuild: 'Mazda 13B', fridge: 'Open fridge', ellie: 'Visit Ellie', mt10: 'Yamaha MT-10 SP', duke: 'Super Duke',
    exc500: 'KTM 500 EXC-F', fe501: 'Husqvarna FE 501s', blue: 'Blue Shoei', orange: 'Orange Shoei',
    vinyl: 'Play or pause vinyl', moon_palace: 'Moon Palace sleeve', cold_earth: 'Cold Earth sleeve',
    local_record: 'Play local audio', temple: 'Pick up Temple', give_temple: 'Give Temple to DJ',
    mix_temple: 'Mix in Temple',
    // Historical visits can still contain the former photo viewer actions.
    photo_driver: 'Photo · driver’s seat', photo_hood: 'Photo · hood',
    xt5: 'Fujifilm X-T5', mju: 'Olympus Stylus Epic', a7: 'Minolta α-7', gr3: 'Ricoh GR III ING Edition', fe: 'Nikon FE',
}

export type ActionId = keyof typeof actions

export const deskEggs = {
    r1: 'R1', rx7: 'RX-7', backrooms: 'Backrooms Button', octocat: 'GitHub Octocat',
    bagel: 'Bagels Blog', notepad: 'Notepad', ipod: 'iPod Touch', powder: 'Powder Pile',
    terminal: 'Terminal', zork: 'Running Zork', zork_completed: 'Completing Zork', rmrf: 'RMRF/',
}

export const eggs = {
    ...deskEggs,
    cabin: 'Brap Brap', ellie: 'Hi, Ellie!', podium: 'Above the Crowd', mix: 'Back to Back',
    cheese: 'The Cheese Vault', collection: 'Four of a Kind', contact_sheet: 'Contact Sheet',
}

export type EggId = keyof typeof eggs

export function cellId(plan: Plan, col: number, row: number) {
    const { cols, rows, offset } = plans[plan]
    return col < 0 || col >= cols || row < 0 || row >= rows ? -1 : offset + Math.floor(row) * cols + Math.floor(col)
}

export interface Spot { zone: Zone, cell: number }

// Club is drawn with the DJ to the right. Turn at the passage and the
// warehouse reads as you see it on entry, looking up towards the kitchen.
export function locate(x: number, z: number, upstairs: boolean, atDesk: boolean, onPodium: boolean): Spot {
    if (x >= -74) {
        const zone = x < -44.8 ? 'passage' : atDesk ? 'desk' : z > 95 ? 'washroom' :
            Math.abs(x) > 30 && z >= 10 && z < 39 ? 'stairs' : z < 24 ? 'gallery' :
            onPodium ? 'podium' : 'floor'
        return { zone, cell: cellId('club', (z + 4) / 4, (48 - x) / 4) }
    }
    const u = (79 - z) / 8, v = (x + 74) / 8
    const above = upstairs || (u < -7.52 && v < -5.42 && v >= -12.64)
    const zone = above ? 'landing' : v < -13 ? 'kitchen' :
        u < -6.68 && v > -5.42 ? 'hi_fi' : u < -3 ? 'lounge' :
        u > 4.5 ? (v > -4.4 ? 'supermotos' : 'workshop') : v < -8.13 ? 'bikes' : 'garage'
    return { zone, cell: cellId(above ? 'loft' : 'floor', 2 * (u + 9.5), 2 * (v + 18.5)) }
}
