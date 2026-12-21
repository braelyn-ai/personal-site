import type { Texture, Vector2 } from 'three'

// The original GLB puts the front page and the binding in separate UV
// islands of the same mesh. Draw and pick in a single canvas coordinate system.
export const page = { width: 1024, height: 1448, count: 5, first: 312, spacing: 192, archive: 1280 }

export function fitSheet(texture: Texture) {
    texture.flipY = false
    texture.repeat.set(2.46, 1.94)
    texture.offset.set(-.56 * texture.repeat.x, -.335 * texture.repeat.y)
    texture.anisotropy = 4
    texture.updateMatrix()
}

export function blogRow(texture: Texture, count: number, uv: Vector2) {
    const point = texture.transformUv(uv.clone())
    if (point.x < .04 || point.x > .96) return -1
    const y = point.y * page.height
    if (y >= page.archive - 42 && y <= page.archive + 80) return count
    const row = Math.floor((y - page.first + 30) / page.spacing)
    return row >= 0 && row < count ? row : -1
}
