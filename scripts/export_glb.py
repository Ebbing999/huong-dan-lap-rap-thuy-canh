import json
import os
import struct
import sys
import bpy

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_DIR = os.path.dirname(SCRIPT_DIR)
DEFAULT_BLEND_PATH = os.path.join(os.path.dirname(PROJECT_DIR), "mo_hinh_thuy_canh_3_tang_tuoi_tu_dong.blend")
GLB_PATH = os.path.join(PROJECT_DIR, "assets", "models", "hydroponic_system.glb")
STEPS_JSON_PATH = os.path.join(PROJECT_DIR, "data", "steps.json")

ASSEMBLY_COLLECTIONS = [
    "01_Frame_Structure",
    "02_Hydroponic_Trays",
    "03_Plants_and_Roots",
    "04_LED_Lighting",
    "05_MultiLayer_Mica",
    "06_Auto_Irrigation_System",
]

EXCLUDED_COLLECTIONS = {"07_Studio_Env"}
EXPORTABLE_TYPES = {"MESH", "CURVE", "EMPTY"}

PROCEDURAL_MICA_ALPHAS = {
    "Mat_Mica_L1_Clear": 0.12,
    "Mat_Mica_L2_FrostedMint": 0.34,
    "Mat_Mica_L3_AccentEmerald": 0.58,
    "Mat_Mica_Back_FrostedWhite": 0.85,
}

EXPECTED_BLEND_MATERIALS = {
    "Mat_Mica_L1_Clear": 0.12,
    "Mat_Mica_L2_FrostedMint": 0.34,
    "Mat_Mica_L3_AccentEmerald": 0.58,
    "Mat_Mica_Back_FrostedWhite": 0.85,
    "Mat_Nutrient_Water": 0.58,
    "Mat_Reservoir_Water": 0.86,
    "Mat_Reservoir_SmokedClear": 0.14,
    "Mat_SupplyPipe_Aqua": 0.72,
    "Mat_WaterTube_ClearBlue": 0.78,
    "Mat_Mica_Back_Edge": 0.92,
    "Mat_Mica_L1_Edge": 0.82,
    "Mat_Mica_L2_Edge": 0.92,
    "Mat_Mica_L3_Edge": 0.96,
}


def ensure_blend_loaded():
    if bpy.data.collections.get("01_Frame_Structure") is None:
        if not os.path.isfile(DEFAULT_BLEND_PATH):
            raise FileNotFoundError(f"Source blend file not found: {DEFAULT_BLEND_PATH}")
        bpy.ops.wm.open_mainfile(filepath=DEFAULT_BLEND_PATH)


def get_principled_bsdf(mat):
    if not mat.node_tree:
        return None
    for node in mat.node_tree.nodes:
        if node.type == "BSDF_PRINCIPLED":
            return node
    return None


def fix_materials_in_memory():
    for mat_name, target_alpha in PROCEDURAL_MICA_ALPHAS.items():
        mat = bpy.data.materials.get(mat_name)
        if mat is None:
            raise RuntimeError(f"Expected material not found in .blend: {mat_name}")
        bsdf = get_principled_bsdf(mat)
        if bsdf is None:
            raise RuntimeError(f"Principled BSDF not found on material: {mat_name}")
        alpha_input = bsdf.inputs.get("Alpha")
        if alpha_input is None:
            raise RuntimeError(f"Alpha input missing on material: {mat_name}")

        # Disconnect procedural Layer Weight -> Map Range link so glTF exports constant Alpha
        for link in list(alpha_input.links):
            mat.node_tree.links.remove(link)
        alpha_input.default_value = target_alpha

        if hasattr(mat, "blend_method"):
            mat.blend_method = "BLEND"
        if hasattr(mat, "surface_render_method"):
            mat.surface_render_method = "BLENDED"

    # Verify all expected transparent materials have constant alpha < 1.0 and BLEND mode
    for mat_name, expected_alpha in EXPECTED_BLEND_MATERIALS.items():
        mat = bpy.data.materials.get(mat_name)
        if mat is None:
            raise RuntimeError(f"Expected transparent material missing: {mat_name}")
        bsdf = get_principled_bsdf(mat)
        if bsdf is None:
            raise RuntimeError(f"Principled BSDF missing on {mat_name}")
        alpha_input = bsdf.inputs.get("Alpha")
        if alpha_input.links:
            raise RuntimeError(f"Unexpected Alpha link remains on {mat_name}")
        if abs(alpha_input.default_value - expected_alpha) > 0.02:
            raise RuntimeError(
                f"Material {mat_name} Alpha={alpha_input.default_value:.3f}, expected ~{expected_alpha:.3f}"
            )
        if hasattr(mat, "blend_method") and mat.blend_method != "BLEND":
            mat.blend_method = "BLEND"
        if hasattr(mat, "surface_render_method") and mat.surface_render_method != "BLENDED":
            mat.surface_render_method = "BLENDED"


def collect_assembly_objects():
    seen = set()
    selected = []
    counts_by_col = {}

    for col_name in ASSEMBLY_COLLECTIONS:
        col = bpy.data.collections.get(col_name)
        if col is None:
            raise RuntimeError(f"Collection not found: {col_name}")
        col.hide_viewport = False
        col.hide_render = False
        col_count = 0
        for obj in col.all_objects:
            if obj.type not in EXPORTABLE_TYPES:
                continue
            if obj.name in seen:
                continue
            seen.add(obj.name)
            selected.append(obj)
            col_count += 1
        counts_by_col[col_name] = col_count

    return selected, counts_by_col


def unhide_collection_hierarchy(layer_col):
    if layer_col.collection.name in EXCLUDED_COLLECTIONS:
        return
    layer_col.hide_viewport = False
    layer_col.exclude = False
    for child in layer_col.children:
        unhide_collection_hierarchy(child)


def select_for_export(objects):
    if bpy.context.mode != "OBJECT":
        bpy.ops.object.mode_set(mode="OBJECT")

    unhide_collection_hierarchy(bpy.context.view_layer.layer_collection)
    bpy.ops.object.select_all(action="DESELECT")

    for obj in objects:
        obj.hide_viewport = False
        obj.hide_render = False
        obj.hide_set(False)
        obj.select_set(True)

    if objects:
        bpy.context.view_layer.objects.active = objects[0]

    actual_selected = {obj.name for obj in bpy.context.selected_objects}
    expected_names = {obj.name for obj in objects}
    if actual_selected != expected_names:
        missing = sorted(expected_names - actual_selected)
        extra = sorted(actual_selected - expected_names)
        raise RuntimeError(f"Selection mismatch! missing={missing[:10]}, extra={extra[:10]}")


def read_glb_json(glb_path):
    with open(glb_path, "rb") as f:
        header = f.read(12)
        if len(header) < 12:
            raise RuntimeError("Invalid GLB file (too short)")
        magic, version, total_len = struct.unpack("<4sII", header)
        if magic != b"glTF" or version != 2:
            raise RuntimeError(f"Unexpected GLB header: magic={magic}, version={version}")
        chunk_header = f.read(8)
        chunk_len, chunk_type = struct.unpack("<I4s", chunk_header)
        if chunk_type != b"JSON":
            raise RuntimeError(f"First GLB chunk is not JSON: {chunk_type}")
        json_bytes = f.read(chunk_len)
    return json.loads(json_bytes.decode("utf-8")), total_len


def verify_glb_and_steps(expected_names):
    if not os.path.isfile(GLB_PATH):
        raise RuntimeError(f"GLB output missing: {GLB_PATH}")

    gltf, total_len = read_glb_json(GLB_PATH)
    nodes = gltf.get("nodes", [])
    node_names = {n.get("name") for n in nodes if "name" in n}

    missing_objects = sorted(expected_names - node_names)
    if missing_objects:
        raise AssertionError(f"Missing {len(missing_objects)} object nodes in GLB: {missing_objects[:10]}")

    missing_cols = [c for c in ASSEMBLY_COLLECTIONS if c not in node_names]
    if missing_cols:
        raise AssertionError(f"Missing collection nodes in GLB: {missing_cols}")

    for excluded in ("07_Studio_Env", "Hero_Camera", "Studio_Backdrop", "AreaLight_Tier1_5000K"):
        if excluded in node_names:
            raise AssertionError(f"Excluded studio/light node leaked into GLB: {excluded}")

    materials = {m.get("name"): m for m in gltf.get("materials", []) if "name" in m}
    mica_l1 = materials.get("Mat_Mica_L1_Clear")
    if not mica_l1:
        raise AssertionError("Mat_Mica_L1_Clear missing in GLB materials")
    l1_alpha = mica_l1.get("pbrMetallicRoughness", {}).get("baseColorFactor", [1, 1, 1, 1])[3]
    l1_mode = mica_l1.get("alphaMode", "OPAQUE")
    if not (l1_alpha < 0.25 and l1_mode == "BLEND"):
        raise AssertionError(f"Mat_Mica_L1_Clear check failed: alpha={l1_alpha}, alphaMode={l1_mode}")

    mat_report = []
    for mat_name in EXPECTED_BLEND_MATERIALS:
        m = materials.get(mat_name)
        if not m:
            raise AssertionError(f"Transparent material missing in GLB: {mat_name}")
        alpha_val = m.get("pbrMetallicRoughness", {}).get("baseColorFactor", [1, 1, 1, 1])[3]
        alpha_mode = m.get("alphaMode", "OPAQUE")
        if alpha_mode != "BLEND":
            raise AssertionError(f"Material {mat_name} exported with alphaMode={alpha_mode} (expected BLEND)")
        mat_report.append(f"{mat_name}(alpha={alpha_val:.2f}, mode={alpha_mode})")

    print(f"[GLB OK] File: {GLB_PATH} ({total_len:,} bytes / {total_len / (1024 * 1024):.2f} MB)")
    print(f"[GLB OK] Total glTF nodes: {len(nodes)} | All {len(expected_names)} assembly objects + {len(ASSEMBLY_COLLECTIONS)} collections verified.")
    print(f"[GLB OK] Transparent BLEND materials ({len(mat_report)}): " + ", ".join(mat_report))

    if os.path.isfile(STEPS_JSON_PATH):
        with open(STEPS_JSON_PATH, "r", encoding="utf-8") as f:
            steps_doc = json.load(f)
        steps = steps_doc.get("steps", [])
        if len(steps) != 17:
            raise AssertionError(f"Expected 17 steps (step-00..step-16), got {len(steps)}")
        if not steps[0].get("showAllAtStep", False) or steps[0].get("newObjects"):
            raise AssertionError("step-00 must have showAllAtStep=true and empty newObjects")

        seen_step_objs = []
        dups = []
        seen_set = set()
        for step in steps[1:]:
            objs = step.get("newObjects", [])
            for name in objs:
                if name in seen_set:
                    dups.append((step.get("id"), name))
                seen_set.add(name)
                seen_step_objs.append(name)
            for bom_item in step.get("bom", []):
                for nn in bom_item.get("nodeNames", []):
                    if nn not in expected_names:
                        raise AssertionError(f"Unknown nodeName '{nn}' in {step.get('id')} BOM '{bom_item.get('partId')}'")

        if dups:
            raise AssertionError(f"Duplicate objects across step-01..16: {dups[:10]}")
        missing_in_steps = sorted(expected_names - seen_set)
        extra_in_steps = sorted(seen_set - expected_names)
        if missing_in_steps or extra_in_steps:
            raise AssertionError(
                f"Step coverage mismatch! missing={missing_in_steps[:10]} (count={len(missing_in_steps)}), "
                f"extra={extra_in_steps[:10]} (count={len(extra_in_steps)})"
            )
        print(
            f"[STEPS OK] {len(steps)} steps verified in {STEPS_JSON_PATH}; "
            f"step-01..step-16 union covers {len(seen_set)}/{len(expected_names)} objects (0 duplicates, 0 missing)."
        )
    else:
        print(f"[STEPS INFO] {STEPS_JSON_PATH} not found; skipping steps coverage cross-check.")


def main():
    ensure_blend_loaded()
    fix_materials_in_memory()

    assembly_objects, counts_by_col = collect_assembly_objects()
    expected_names = {obj.name for obj in assembly_objects}
    if len(expected_names) != 311:
        raise AssertionError(f"Expected 311 exportable objects, found {len(expected_names)}: {counts_by_col}")

    print("[COLLECT OK] Assembly counts by collection:", json.dumps(counts_by_col))
    select_for_export(assembly_objects)

    os.makedirs(os.path.dirname(GLB_PATH), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=GLB_PATH,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_yup=True,
        export_hierarchy_full_collections=True,
        export_materials="EXPORT",
        export_lights=False,
        export_cameras=False,
        export_extras=False,
    )

    verify_glb_and_steps(expected_names)


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print(f"[EXPORT ERROR] {exc}", file=sys.stderr)
        sys.exit(1)
