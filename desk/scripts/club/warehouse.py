"""Build the daylight room. Run from desk/ with scripts/club/build.sh."""
import os
import sys
from pathlib import Path
import bpy

sys.path.insert(0, str(Path(__file__).parent))
sys.path.insert(0, str(Path(__file__).parent / 'home'))
from mesh import finish_scene
from architecture import build_shell
from fc import build_fc
from bikes import build_bikes
from enduro import build_enduros
from listening import build_audio
from plants import build_garden
from kitchen import kitchen
from interior import listening_area
from bedroom import bedroom
from ellie import guest
from workshop import build_workshop
from mural import build_mural
from cameras import camera_shelf
from rebuild import build_rebuild

bpy.ops.wm.read_factory_settings(use_empty=True)
dest = Path(sys.argv[-1]).resolve()
build_shell()
build_fc(Path(sys.argv[-2]))
build_bikes()
build_enduros()
build_audio()
build_garden()
kitchen()
bedroom()
listening_area()
guest()
build_workshop()
build_mural()
camera_shelf()
build_rebuild()
finish_scene(not os.environ.get('DRAFT_LOFT'),dest)
bpy.ops.wm.save_as_mainfile(filepath=str(dest.with_suffix('.blend')))
bpy.ops.export_scene.gltf(filepath=str(dest), export_apply=True, export_animations=False,
                         export_vertex_color='ACTIVE', export_materials='EXPORT')
