import * as THREE from 'three'
import { armPivot, radius, type Handoff } from './handoff'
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

export function templeDeck(scene: THREE.Group, quest: TempleQuest, action: Handoff, palms: THREE.IUniform) {
    const stylus = scene.getObjectByName('Booth_stylus_Iron')!
    const platter = scene.getObjectByName('Booth_side_Iron')!
    const fader = scene.getObjectByName('Booth_fader_Iron')!
    const home = fader.position.x
    const arm = new THREE.Group()
    arm.position.copy(armPivot)
    scene.add(arm)
    arm.attach(stylus)
    // The label and rim are slightly proud of the playing surface.
    const profile = [
        [.058,.029],[.76,.029],[.77,.016],[2.28,.016],[2.31,.019],[radius,.009],
        [radius,-.009],[2.31,-.018],[.058,-.018],[.058,.029],
    ].map(([r,y]) => new THREE.Vector2(r,y))
    const cartridge = new THREE.Vector3()
    const record = new THREE.Mesh(new THREE.LatheGeometry(profile.reverse(),96), new THREE.ShaderMaterial({
        uniforms: { label: { value: pressing() }, cartridge: { value: cartridge }, palms },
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
    record.name = 'Booth Temple'
    // The static architecture pass uses immutable world bounds. Each of
    // these parts moves or is hidden independently of the booth.
    for (const mesh of [platter,stylus,fader,record]) mesh.userData.moving = true
    record.visible = false
    scene.add(record)
    return () => {
        platter.visible = quest.available
        fader.position.x = home+action.fader
        arm.rotation.set(-action.armLift,action.armYaw,0,'YXZ')
        record.visible = action.showing
        if (!record.visible) return
        cartridge.set(-1.99,-.191,2.77).applyQuaternion(arm.quaternion).add(armPivot)
        record.position.copy(action.center)
        record.rotation.set(action.tilt,Math.PI-action.spin,0)
    }
}
