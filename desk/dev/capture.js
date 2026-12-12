// Run against the staged desk at its rest pose before the arm starts moving.
// Voxelize visible triangles at 7 cm spacing into a 14 cm lattice.
export function capture(scene) {
  const size = [112, 48, 64],
    grid = new Uint8Array(112 * 48 * 64)
  scene.updateMatrixWorld(true)
  function vertex(mesh, i) {
    const a = mesh.geometry.attributes.position
    const p = mesh.position
      .clone()
      .fromBufferAttribute(a, i)
      .applyMatrix4(mesh.matrixWorld)
    return p.multiplyScalar(1 / 0.14).add({ x: 56, y: 8, z: 32 })
  }
  scene.traverseVisible((mesh) => {
    if (!mesh.isMesh || mesh.material.transparent) return
    const { index, attributes } = mesh.geometry
    const point = (i) => vertex(mesh, index ? index.getX(i) : i)
    const value =
      mesh.material.metalness > 0.6
        ? 1
        : mesh.material.map?.isCanvasTexture
          ? 3
          : 2
    for (let i = 0; i < (index || attributes.position).count; i += 3) {
      const a = point(i),
        b = point(i + 1),
        c = point(i + 2)
      if (
        ['x', 'y', 'z'].some(
          (key, k) =>
            Math.max(a[key], b[key], c[key]) < 0 ||
            Math.min(a[key], b[key], c[key]) >= size[k],
        )
      )
        continue
      const steps = Math.max(
        1,
        Math.ceil(
          2 * Math.max(a.distanceTo(b), a.distanceTo(c), b.distanceTo(c)),
        ),
      )
      b.sub(a).divideScalar(steps)
      c.sub(a).divideScalar(steps)
      for (let j = 0; j <= steps; j++)
        for (let k = 0; k <= steps - j; k++) {
          const x = Math.floor(a.x + b.x * j + c.x * k),
            y = Math.floor(a.y + b.y * j + c.y * k),
            z = Math.floor(a.z + b.z * j + c.z * k)
          if (x >= 0 && x < 112 && y >= 0 && y < 48 && z >= 0 && z < 64)
            grid[x + 112 * (y + 48 * z)] = value
        }
    }
  })
  return grid
}
