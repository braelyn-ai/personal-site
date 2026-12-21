"""Generate a small copy of the original scope. Preserve the live screen and its UVs."""
import bpy
import sys
from pathlib import Path

source, dest = sys.argv[sys.argv.index('--') + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(Path(source) / 'scope/scene.gltf'))
for obj in bpy.context.scene.objects:
    if obj.type != 'MESH':
        continue
    if obj.name.startswith('Cube.012_Material.102'):
        obj.name = 'Cube012_Material102_0'
        continue
    mesh = obj.data
    for layer in list(mesh.uv_layers):
        mesh.uv_layers.remove(layer)
    if len(mesh.polygons) > 160:
        decimate = obj.modifiers.new('Panel details', 'DECIMATE')
        decimate.ratio = 0.13
        obj.modifiers.new('Keep hard edges', 'WEIGHTED_NORMAL').keep_sharp = True
bpy.ops.export_scene.gltf(filepath=dest, export_apply=True, export_animations=False)
