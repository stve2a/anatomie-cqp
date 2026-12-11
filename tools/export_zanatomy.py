"""
Conversion du modèle Z-Anatomy (.blend) en fichiers .glb légers, un par système.

Utilisation (Blender 4.x, en ligne de commande) :
    blender -b Startup.blend --python export_zanatomy.py -- <dossier_de_sortie>

Chaque structure (os, muscle, organe...) reste un objet séparé.
Le nom anglais d'origine est conservé dans les "extras" glTF (userData.zname côté Three.js),
ainsi que le calque d'affichage (userData.layer) et le côté (userData.side = l / r / '').

Licence du modèle : Z-Anatomy, CC BY-SA 4.0, dérivé de BodyParts3D (DBCLS).
"""
import bpy, sys, os, re

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = argv[0] if argv else os.path.join(os.path.dirname(bpy.data.filepath), 'glb')
os.makedirs(OUT, exist_ok=True)

# Fraction de polygones conservée par système (décimation) et minimum par objet.
SYSTEMS = {
    'squelette':     dict(src='1: Skeletal system',              ratio=0.22, min_faces=250),
    'articulations': dict(src='3: Joints',                        ratio=0.30, min_faces=120),
    'muscles':       dict(src='4: Muscular system',               ratio=0.13, min_faces=200),
    'cardio':        dict(src='5: Cardiovascular system',         ratio=0.05, min_faces=40),
    'nerveux':       dict(src='7: Nervous system & Sense organs', ratio=0.06, min_faces=60),
    'organes':       dict(src='8: Visceral systems',              ratio=0.35, min_faces=150),
    'peau':          dict(src='9: Regions of human body',         ratio=0.60, min_faces=60),
    'insertions':    dict(src='2: Muscular insertions',           ratio=0.10, min_faces=30),
}
# Zones d'origine (.o) et de terminaison (.e) des muscles sur les os : "Biceps brachii.e1r"
INSERTION = re.compile(r'^(.*)\.(o|e)\d*([lr])$')

SKIP = re.compile(r'((?<!tensor )fascia|segment of liver|mucosa of stomach|bursa|sheath|aponeurosis of|hairs|eyelash|eyebrow|nail|'
                  r'perionyx|tooth|incisor|canine|molar|premolar|ossicle|incus|malleus|'
                  r'stapes|cells of ethmoid|sinus of|pleura|omentum|mesocolon|taenia|'
                  r'meso-appendix|central canal|dura|arachnoid|ventricle of brain)', re.I)
RESP = re.compile(r'(lung|bronch|trachea|larynx|laryngo|epiglott|pharynx|nasopharynx|'
                  r'oropharynx|mucosa of nasal|diaphragm|intercostal)', re.I)
# Objets "fragments" de l'atlas (repères, faces articulaires...) à ne pas exporter.
SKIP_SUFFIX = re.compile(r'\.(j|g|t|s|i|o|e)$')

superficial = set()
bonus = bpy.data.collections.get('Superficial muscles')
if bonus:
    superficial = {o.name for o in bonus.all_objects}

dg = bpy.context.evaluated_depsgraph_get()
scene_export = bpy.data.scenes.new('EXPORT')

def base_and_side(name):
    m = re.match(r'^(.*)\.(l|r)$', name)
    return (m.group(1), m.group(2)) if m else (name, '')

report = []
for sysname, cfg in SYSTEMS.items():
    src = bpy.data.collections.get(cfg['src'])
    if not src:
        print('Collection introuvable :', cfg['src']); continue
    col = bpy.data.collections.new('EXP_' + sysname)
    scene_export.collection.children.link(col)
    total_in = total_out = n = 0
    for obj in src.all_objects:
        if obj.type not in ('MESH', 'CURVE') or obj.hide_get() or obj.hide_viewport:
            continue
        ins = INSERTION.match(obj.name) if sysname == 'insertions' else None
        if sysname == 'insertions' and not ins:
            continue
        if not ins and (SKIP_SUFFIX.search(obj.name) or SKIP.search(obj.name)):
            continue
        ev = obj.evaluated_get(dg)
        try:
            me = bpy.data.meshes.new_from_object(ev, preserve_all_data_layers=False, depsgraph=dg)
        except RuntimeError:
            continue
        if me is None or len(me.polygons) < 4:
            continue
        me.transform(obj.matrix_world)
        me.materials.clear()
        for layer in list(me.uv_layers):
            me.uv_layers.remove(layer)
        new = bpy.data.objects.new('N%04d' % n, me)
        col.objects.link(new)
        base, side = base_and_side(obj.name)
        layer = sysname
        if ins:
            base, side = ins.group(1), ins.group(3)
            new['kind'] = 'origine' if ins.group(2) == 'o' else 'insertion'
        if sysname == 'muscles':
            layer = 'muscles_superficiels' if obj.name in superficial else 'muscles_profonds'
            if RESP.search(base):
                layer = 'respiratoire'
        elif sysname == 'organes' and RESP.search(base):
            layer = 'respiratoire'
        new['zname'] = base
        new['side'] = side
        new['layer'] = layer
        faces = len(me.polygons)
        ratio = min(1.0, max(cfg['ratio'], cfg['min_faces'] / faces))
        if ratio < 0.98:
            mod = new.modifiers.new('dec', 'DECIMATE')
            mod.ratio = ratio
        total_in += faces
        total_out += int(faces * ratio)
        n += 1
    report.append((sysname, n, total_in, total_out))

bpy.context.window.scene = scene_export
for sysname, *_ in report:
    for c in scene_export.collection.children:
        c.hide_render = False
    for o in scene_export.objects:
        o.select_set(o.users_collection[0].name == 'EXP_' + sysname)
    path = os.path.join(OUT, sysname + '.glb')
    bpy.ops.export_scene.gltf(
        filepath=path, export_format='GLB', use_selection=True,
        export_apply=True, export_extras=True, export_materials='NONE',
        export_texcoords=False, export_normals=True, export_yup=True,
        export_animations=False, export_skins=False, export_morph=False,
    )

for r in report:
    print('EXPORT %-14s objets=%5d faces=%9d -> ~%8d' % r)
