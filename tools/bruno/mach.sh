# Bruno in Blender bauen (pip install bpy) und verkleinern: bash tools/bruno/mach.sh
cd "$(dirname "$0")" && python bruno.py bruno.glb bruno.blend && node klein.mjs bruno.glb ../../assets/v7/bruno.glb
