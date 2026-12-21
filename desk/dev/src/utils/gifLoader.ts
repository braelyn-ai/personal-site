import { GifReader } from 'omggif'
import * as THREE from 'three'

// k2.gif contains full-size frames with "keep" disposal. Its decoder travels
// with the effect so it still works with a blocked CDN or a local preview.
export function decodeGIF(data: Uint8Array) {
    const gif = new GifReader(data)
    const frames: { until: number, texture: THREE.DataTexture }[] = []
    const pixels = new Uint8Array(gif.width * gif.height * 4)
    let duration = 0
    for (let i = 0; i < gif.numFrames(); i++) {
        gif.decodeAndBlitFrameRGBA(i, pixels)
        const texture = new THREE.DataTexture(pixels.slice(), gif.width, gif.height, THREE.RGBAFormat)
        texture.minFilter = texture.magFilter = THREE.LinearFilter
        texture.flipY = true
        texture.needsUpdate = true
        duration += Math.max(1, gif.frameInfo(i).delay) * 10
        frames.push({ until: duration, texture })
    }
    if (!duration) throw Error('Empty GIF')
    return (elapsedMs: number) => {
        const time = elapsedMs % duration
        return frames.find(frame => time < frame.until)!.texture
    }
}

export async function loadAnimatedGIF() {
    const response = await fetch('/k2.gif')
    if (!response.ok) throw Error('Missing GIF')
    return decodeGIF(new Uint8Array(await response.arrayBuffer()))
}
