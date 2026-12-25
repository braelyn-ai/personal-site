import * as THREE from 'three'
import { armPivot, mm, radius, separation, spindle, type Handoff } from './handoff'
import { turntablePrint } from './decks'
import { Transport } from './transport'
import fragmentShader from './vinyl.frag?raw'
import type { TempleQuest } from './templeQuest'

function pressing() {
    // Paper centre in the sleeve colours, with a clear area for the spindle.
    const paper = document.createElement('canvas')
    paper.width = paper.height = 512
    const ctx = paper.getContext('2d')!
    ctx.fillStyle = '#ede7d5'
    ctx.fillRect(0,0,512,512)
    ctx.fillStyle = '#f86332'
    ctx.fillRect(0,0,512,199)
    ctx.fillStyle = '#193383'
    ctx.fillRect(0,309,512,9)
    ctx.fillRect(0,325,512,4)
    ctx.fillStyle = '#12151a'
    ctx.textAlign = 'center'
    ctx.font = 'bold 28px Arial'
    ctx.fillText('LEN FAKI',256,100)
    ctx.font = '900 78px Arial'
    ctx.fillText('TEMPLE',256,174)
    ctx.font = 'bold 24px Arial'
    ctx.fillText('FIGURE',113,266)
    ctx.fillText('33 ⅓',394,266)
    ctx.font = 'bold 32px Arial'
    ctx.fillText('Ø [PHASE] REMIX',256,388)
    ctx.font = '18px monospace'
    ctx.fillText('FUSION REMIXES 01/03',256,426)
    const texture = new THREE.CanvasTexture(paper)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.anisotropy = 4
    return texture
}

export function templeDeck(scene: THREE.Group, quest: TempleQuest, action: Handoff,
    palms: THREE.IUniform, angles: THREE.Vector2) {
    const transport = new Transport()
    const fader = scene.getObjectByName('Booth_fader_Iron')!
    const home = fader.position.x
    fader.userData.moving = true
    const resident = turntablePrint(), guest = pressing()
    // The label and rim are slightly proud of the playing surface.
    const profile = [
        [.058,.029],[.76,.029],[.77,.016],[2.28,.016],[2.31,.019],[radius,.009],
        [radius,-.009],[2.31,-.018],[.058,-.018],[.058,.029],
    ].map(([r,y]) => new THREE.Vector2(r,y))
    const record = new THREE.LatheGeometry(profile.reverse(),96)
    const drives = transport.decks.map(deck => {
        const offset = deck.side < 0 ? separation : 0
        const pin = spindle.clone()
        pin.x -= offset
        const stylus = scene.getObjectByName('Booth_stylus'+(deck.side < 0 ? 'L' : 'R')+'_Iron')!
        const arm = new THREE.Group()
        arm.position.copy(armPivot)
        arm.position.x -= offset
        scene.add(arm)
        arm.attach(stylus)

        const cartridge = new THREE.Vector3()
        const labelUV = new THREE.Vector4()
        const label = { value: resident }
        const disc = new THREE.Mesh(record, new THREE.ShaderMaterial({
            uniforms: { label, labelUV: { value: labelUV }, cartridge: { value: cartridge }, palms },
            vertexShader: `
                varying vec3 local, world, radial, up;
                void main() {
                    local = position;
                    world = (modelMatrix*vec4(position,1.)).xyz;
                    radial = mat3(modelMatrix)*vec3(position.x,0.,position.z);
                    up = mat3(modelMatrix)[1];
                    gl_Position = projectionMatrix*viewMatrix*vec4(world,1.);
                }`,
            fragmentShader,
        }))
        disc.name = 'Booth record '+(deck.side < 0 ? 'L' : 'R')
        // The architecture pass only knows the booth's immutable bounds.
        disc.userData.moving = stylus.userData.moving = true
        scene.add(disc)
        return () => {
            arm.rotation.set(-deck.lift,deck.yaw,0,'YXZ')
            disc.visible = !!deck.title
            if (!disc.visible) return
            cartridge.set(-1.99,-.191,2.77).applyQuaternion(arm.quaternion).add(arm.position)
            if (deck.title === 'temple') {
                label.value = guest
                labelUV.set(.5,.5,.65,-.65)
                disc.position.copy(action.center)
                disc.rotation.set(action.tilt,Math.PI-deck.angle,0)
            } else {
                label.value = resident
                labelUV.set((deck.title === 'sphinx' ? 237 : 123)/452,176/352,1/(452*mm),1/(352*mm))
                disc.position.copy(pin)
                disc.rotation.set(0,-deck.angle,0)
            }
        }
    })
    return (track: HTMLAudioElement | undefined, dt: number, still: boolean) => {
        transport.update(track,quest,action,dt,still)
        angles.set(transport.decks[0].angle,transport.decks[1].angle)
        fader.position.x = home+transport.fader
        for (const move of drives) move()
        return transport.fader/.46
    }
}
