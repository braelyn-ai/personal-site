import * as THREE from 'three'
import type { AppState } from '../types'
import berlin from './assets/berlin.webp'
import rides from './assets/rides.webp'
import urbex from './assets/urbex.webp'
import wall from './assets/wall.webp'

const prints = [
    { title: 'URBEX', photo: urbex, caption: 'PACIFIC STEEL CASTING', path: '/urbex/' },
    { title: 'WHY THIS', photo: berlin, caption: 'THE MAKING OF BRAELYN.AI', path: '/posts/the-making-of-braelyn-ai.html' },
    { title: 'RIDES', photo: rides, caption: 'TOKYO  /  IZU  /  FUJI', path: '/rides/' },
    { title: 'WALL', photo: wall, caption: 'NOTES ON THE WALL', path: '/wall/' },
]

// Printed matter is mounted on the doors and at the stairheads, so the blog
// can be discovered on foot as well as through the notebook.
function flyer(index: number) {
    const print = prints[index]
    const canvas = document.createElement('canvas')
    canvas.width = 640
    canvas.height = 896
    const ctx = canvas.getContext('2d')!
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.anisotropy = 4
    function draw(image?: HTMLImageElement) {
        ctx.fillStyle = '#d7ceb7'
        ctx.fillRect(0, 0, 640, 896)
        ctx.fillStyle = '#161618'
        ctx.fillRect(30, 188, 580, 540)
        if (image) {
            ctx.save()
            ctx.filter = index === 0 ? 'grayscale(100%) brightness(185%)' : 'grayscale(100%) contrast(120%)'
            const w = image.height * 580 / 540
            ctx.drawImage(image, (image.width - w) / 2, 0, w, image.height, 30, 188, 580, 540)
            ctx.restore()
        }
        ctx.font = '900 154px Arial, sans-serif'
        ctx.fillText(print.title, 20, 153, 596)
        ctx.font = 'bold 34px monospace'
        ctx.fillText(print.caption, 27, 784, 584)
        ctx.fillRect(30, 811, 582, 4)
        ctx.font = 'bold 30px monospace'
        ctx.fillText('BRAELYN.AI   /   00' + (index + 1), 27, 859)
        ctx.font = 'bold 68px Arial, sans-serif'
        ctx.fillText('↗', 553, 874)
        ctx.fillStyle = 'rgba(20,18,14,.18)'
        for (let i = 0; i < 896; i += 4) ctx.fillRect(0, i, 640, 1)
        for (const x of [138, 499]) {
            ctx.fillStyle = 'rgba(140,113,62,.42)'
            ctx.fillRect(x - 70, 0, 140, 38)
        }
        texture.needsUpdate = true
    }
    draw()
    const img = new Image()
    img.onload = () => draw(img)
    img.src = print.photo
    return new THREE.MeshBasicMaterial({ map: texture, color: 0xb9a598 })
}

export function addPosters(room: THREE.Group, state: AppState) {
    const materials = prints.map((_, i) => flyer(i))
    function mount(index: number, x: number, y: number, z: number, width: number, angle: number, tilt: number) {
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, width * 1.4), materials[index])
        mesh.position.set(x, y, z)
        mesh.rotation.set(0, angle, tilt, 'YXZ')
        mesh.userData.url = 'https://blog.braelyn.ai' + prints[index].path
        mesh.name = prints[index].title
        room.add(mesh)
        state.clubLinks.push(mesh)
    }
    for (let i = 0; i < 3; i++) mount(i, (i - 1) * 20, -18.8, 23.38, 8.4, 0, i * .041 - .03)
    mount(1, 44.16, 3.2, 1, 7.6, -Math.PI / 2, -.025)
    mount(3, -44.16, 3.2, 1, 7.6, Math.PI / 2, .024)
}
