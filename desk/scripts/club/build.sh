#!/usr/bin/env bash
# Run in desk/. Supply an unpacked copy of desk/public if Git LFS isn't installed.
set -euo pipefail
tmp=$(mktemp -d)
echo "Blender sources and uncompressed exports in $tmp"
for model in hall crowd scope warehouse; do
    blender --background --python-exit-code 1 --python "scripts/club/$model.py" -- "${1:-public}" "$tmp/$model.glb"
    node_modules/.bin/gltf-transform meshopt "$tmp/$model.glb" "dev/src/club/assets/$model.glb"
done
cp "$tmp/footprint.png" dev/src/club/assets/

# Previously the wall alone was three draws of 60k triangles, and a tiny
# bagel was 53k. Keep the existing UVs, textures, materials and silhouettes.
source_dir=${1:-public}
prop() {
    local cli=node_modules/.bin/gltf-transform
    "$cli" weld "$source_dir/$2" "$tmp/$1-weld.glb"
    "$cli" simplify "$tmp/$1-weld.glb" "$tmp/$1.glb" --ratio 0.1 --error "$3"
    "$cli" meshopt "$tmp/$1.glb" "dev/src/club/assets/$1.glb"
}
prop wall 'Industrial Factory Wall 3D Model (1).glb' 0.003
prop bike 'Yamaha R1 3D Model.glb' 0.002
prop car "Mazda RX-7 Akagi's White Comet Remake/scene.glb" 0.002
prop plane cessna172.glb 0.009
prop bagel everything_bagel.glb 0.013

# No geometry simplification on the hinge, glass, keyboard or CRT.
node_modules/.bin/gltf-transform webp "$source_dir/door.glb" dev/src/club/assets/door.glb --quality 92
node_modules/.bin/gltf-transform meshopt "$source_dir/computer/scene_converted.glb" dev/src/club/assets/monitor.glb
node scripts/club/textures.mjs "$source_dir" dev/src/club/assets/plane.glb
