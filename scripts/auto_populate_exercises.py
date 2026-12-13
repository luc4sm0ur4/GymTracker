import io
import json
import os
import re
import unicodedata
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from difflib import get_close_matches
from PIL import Image, ImageSequence

TS_EXERCISES_FILE = "mobile/src/data/defaultExercises.ts"
OUT_ASSETS_DIR = "mobile/assets/exercises"
OUT_MAP_FILE = "mobile/src/data/exerciseMediaMap.ts"
RAW_OVERRIDE_DIR = "raw_exercises"

TARGET_SIZE = (300, 300)
WEBP_QUALITY = 68
MAX_WORKERS = 10

FREEDB_INDEX_URL = "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json"
FREEDB_IMG_BASE = "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/"
EXERCISEDB_KEY = os.environ.get("EXERCISEDB_API_KEY", "").strip()

# Dicionário de mapeamento preciso PT-BR -> Inglês para o catálogo do GymTracker
PT_TO_EN_EXERCISES = {
    # Peito
    "Supino Reto": "barbell bench press",
    "Supino Reto com Halteres": "dumbbell bench press",
    "Supino Reto na Máquina": "machine chest press",
    "Supino Reto no Smith": "smith machine bench press",
    "Supino Inclinado com Barra": "barbell incline bench press",
    "Supino Inclinado com Halteres": "dumbbell incline bench press",
    "Supino Inclinado Máquina": "incline chest press machine",
    "Supino Inclinado no Smith": "smith machine incline bench press",
    "Supino Declinado com Barra": "barbell decline bench press",
    "Supino Declinado com Halteres": "dumbbell decline bench press",
    "Supino Declinado na Máquina": "decline chest press machine",
    "Crucifixo Reto com Halteres": "dumbbell fly",
    "Crucifixo Inclinado com Halteres": "incline dumbbell fly",
    "Crucifixo na Máquina (Peck Deck)": "butterfly machine",
    "Crossover Polia Alta": "cable crossover",
    "Crossover Polia Média": "cable middle fly",
    "Crossover Polia Baixa": "low cable crossover",
    "Crucifixo Unilateral na Polia": "single arm cable fly",
    "Paralelas para Peito (Mergulho Inclinado)": "chest dip",
    "Flexão de Braços Tradicional": "push-up",
    "Flexão Declinada (Pés Elevados)": "decline push-up",
    "Pullover com Halter": "dumbbell pullover",

    # Costas
    "Puxada Alta": "cable lat pulldown",
    "Puxada Alta Pegada Supinada": "underhand cable pulldowns",
    "Puxada Alta com Triângulo": "v-bar pulldown",
    "Puxada Alta Unilateral na Polia": "single arm lat pulldown",
    "Puxada Articulada na Máquina": "machine lat pulldown",
    "Barra Fixa Pegada Pronada": "pull-up",
    "Barra Fixa Pegada Supinada (Chin-up)": "chin-up",
    "Barra Fixa Pegada Neutra": "neutral grip pull-up",
    "Graviton (Barra Fixa Assistida)": "assisted pull-up",
    "Remada Curvada": "barbell bent over row",
    "Remada Curvada Pegada Supinada": "reverse grip bent-over rows",
    "Remada Cavalinho (Barra T)": "t-bar row",
    "Remada Cavalinho Apoiada no Peito": "lying t-bar row",
    "Remada Unilateral com Halter (Serrote)": "one-arm dumbbell row",
    "Remada Baixa na Polia com Triângulo": "seated cable rows",
    "Remada Baixa Pegada Aberta Pronada": "wide grip seated cable row",
    "Remada Articulada na Máquina": "leverage iso row",
    "Remada Pendlay": "pendlay row",
    "Remada Invertida na Barra": "inverted row",
    "Pulldown na Polia Alta com Corda": "rope straight-arm pulldown",
    "Pulldown na Polia Alta com Barra Reta": "straight-arm pulldown",

    # Ombros
    "Desenvolvimento Militar com Barra em Pé": "standing military press",
    "Desenvolvimento Sentado com Barra": "seated barbell military press",
    "Desenvolvimento com Halteres Sentado": "seated dumbbell shoulder press",
    "Desenvolvimento Arnold": "arnold dumbbell press",
    "Desenvolvimento na Máquina": "machine shoulder press",
    "Desenvolvimento no Smith": "smith machine overhead shoulder press",
    "Elevação Lateral": "dumbbell lateral raise",
    "Elevação Lateral Sentado com Halteres": "seated side lateral raise",
    "Elevação Lateral Unilateral Inclinado": "one-arm incline lateral raise",
    "Elevação Lateral na Polia Baixa": "cable lateral raise",
    "Elevação Lateral na Máquina": "machine lateral raise",
    "Elevação Frontal com Halteres": "front dumbbell raise",
    "Elevação Frontal com Barra": "barbell front raise",
    "Elevação Frontal na Polia com Corda": "front cable raise",
    "Elevação Frontal com Anilha": "front plate raise",
    "Crucifixo Invertido com Halteres": "bent over dumbbell rear delt raise",
    "Crucifixo Invertido na Máquina": "reverse flyes",
    "Crucifixo Invertido na Polia Cruzada": "cable rear delt fly",
    "Face Pull na Polia com Corda": "face pull",
    "Remada Alta com Barra": "upright barbell row",

    # Bíceps
    "Rosca Direta": "barbell curl",
    "Rosca Direta com Barra W": "ez-bar curl",
    "Rosca Alternada com Halteres": "dumbbell alternate bicep curl",
    "Rosca Simultânea com Halteres": "dumbbell bicep curl",
    "Rosca Martelo com Halteres": "hammer curls",
    "Rosca Martelo na Polia com Corda": "cable hammer curls",
    "Rosca Scott com Barra W": "preacher curl",
    "Rosca Scott com Halter Unilateral": "one arm dumbbell preacher curl",
    "Rosca Scott na Máquina": "machine preacher curls",
    "Rosca Inclinada no Banco 45°": "incline dumbbell curl",
    "Rosca Concentrada": "concentration curls",
    "Rosca Direta na Polia Baixa": "cable bicep curl",
    "Rosca Bayesian na Polia": "behind the back cable curl",
    "Rosca Cruzada na Polia Alta": "overhead cable curl",
    "Rosca Spider no Banco Inclinado": "spider curl",
    "Rosca 21 com Barra": "barbell curl",

    # Tríceps
    "Tríceps Corda": "triceps pushdown - rope attachment",
    "Tríceps Pulley com Barra Reta": "triceps pushdown",
    "Tríceps Pulley com Barra V": "triceps pushdown - v-bar attachment",
    "Tríceps Pulley Unilateral": "cable one arm tricep extension",
    "Tríceps Testa com Barra W": "lying triceps press",
    "Tríceps Testa com Halteres": "lying dumbbell tricep extension",
    "Tríceps Testa na Polia": "cable lying triceps extension",
    "Tríceps Francês Bilateral com Halter": "standing dumbbell triceps extension",
    "Tríceps Francês Unilateral com Halter": "one arm overhead dumbbell extension",
    "Tríceps Francês na Polia com Corda": "cable rope overhead triceps extension",
    "Tríceps Coice com Halter": "tricep dumbbell kickback",
    "Tríceps Coice na Polia": "cable kickback",
    "Mergulho nas Paralelas (Foco Tríceps)": "dips - triceps version",
    "Mergulho no Banco": "bench dips",
    "Tríceps Máquina (Pressão)": "machine triceps extension",
    "Supino Fechado com Barra": "close-grip barbell bench press",
    "Flexão Diamante": "diamond push-ups",

    # Quadríceps
    "Agachamento Livre": "barbell full squat",
    "Agachamento Frontal com Barra": "front barbell squat",
    "Agachamento no Smith": "smith machine squat",
    "Agachamento Hack Machine": "hack squat",
    "Agachamento Búlgaro com Halteres": "split squat with dumbbells",
    "Agachamento Búlgaro no Smith": "smith machine split squat",
    "Agachamento Goblet com Halter": "goblet squat",
    "Agachamento Sissy": "sissy squat",
    "Agachamento Sumô com Halter": "dumbbell sumo squat",
    "Leg Press 45°": "leg press",
    "Leg Press Horizontal": "seated leg press",
    "Leg Press Unilateral 45°": "single leg press",
    "Cadeira Extensora": "leg extensions",
    "Cadeira Extensora Unilateral": "single-leg leg extension",
    "Afundo com Halteres (Passada Estática)": "dumbbell lunges",
    "Avanço Caminhando (Walking Lunge)": "walking lunge",
    "Passada no Smith": "smith machine lunge",
    "Step-Up no Banco com Halteres": "dumbbell step ups",

    # Glúteos
    "Elevação Pélvica com Barra (Hip Thrust)": "barbell hip thrust",
    "Elevação Pélvica na Máquina": "hip thrust machine",
    "Elevação Pélvica no Smith": "smith machine hip thrust",
    "Elevação Pélvica Unilateral": "single leg glute bridge",
    "Ponte de Glúteo no Solo com Barra": "barbell glute bridge",
    "Coice na Polia Baixa (Glute Kickback)": "glute kickback",
    "Coice na Máquina de Glúteo": "kickback machine",
    "Agachamento Sumô com Barra": "sumo squat",
    "Kettlebell Swing": "one-arm kettlebell swings",
    "Coice com Caneleira (4 Apoios)": "donkey kicks",

    # Posteriores
    "Mesa Flexora (Flexão Deitado)": "lying leg curls",
    "Cadeira Flexora (Flexão Sentado)": "seated leg curl",
    "Flexora Vertical Unilateral (Em Pé)": "standing leg curl",
    "Stiff com Barra": "stiff-legged barbell deadlift",
    "Stiff com Halteres": "stiff-legged dumbbell deadlift",
    "Levantamento Terra Romeno (RDL)": "romanian deadlift",
    "RDL Unilateral com Halter": "single leg romanian deadlift",
    "Bom Dia com Barra (Good Morning)": "good morning",
    "Flexão Nórdica": "nordic hamstring curl",
    "Flexão de Pernas na Bola Suíça": "ball leg curl",
    "Pull-Through na Polia Baixa": "pull through",

    # Abdômen
    "Abdominal Supra no Solo (Crunch)": "crunches",
    "Abdominal Supra na Polia Alta": "cable crunch",
    "Abdominal na Máquina": "ab crunch machine",
    "Abdominal Infra Elevação de Pernas": "flat bench lying leg raise",
    "Elevação de Pernas Suspenso na Barra": "hanging leg raise",
    "Elevação de Joelhos na Paralela": "hanging knee raise",
    "Abdominal Remador": "sit-up",
    "Pallof Press na Polia (Anti-Rotação)": "pallof press",
    "Prancha Isométrica Frontal": "plank",
    "Roda Abdominal (Ab Wheel Rollout)": "ab roller",
    "Vacuum Abdominal": "stomach vacuum",

    # Adutores e Abdutores
    "Cadeira Adutora": "thigh adductor",
    "Adução de Quadril na Polia Baixa": "cable hip adduction",
    "Adução de Quadril no Solo com Caneleira": "side lying hip adduction",
    "Agachamento Cossaco (Lateral)": "side lunge",
    "Prancha Lateral com Adução (Copenhagen)": "side bridge",
    "Cadeira Abdutora": "thigh abductor",
    "Cadeira Abdutora Inclinada à Frente": "thigh abductor",
    "Abdução de Quadril na Polia Baixa": "cable hip abduction",
    "Abdução de Quadril com Caneleira": "side lying hip abduction",
    "Abdução de Quadril em Pé na Máquina": "standing hip abduction",
    "Caminhada Lateral com Mini Band": "lateral band walk",

    # Panturrilhas
    "Panturrilha em Pé na Máquina": "standing calf raises",
    "Panturrilha em Pé no Smith": "smith machine calf raise",
    "Panturrilha Unilateral no Degrau": "standing dumbbell calf raise",
    "Panturrilha Sentado (Gêmeos Sentado)": "seated calf raise",
    "Panturrilha no Leg Press 45°": "calf press on the leg press machine",
    "Panturrilha no Leg Press Horizontal": "calf press",
    "Dorsiflexão Tibial Anterior": "tibialis raise",

    # Trapézio
    "Encolhimento de Ombros com Barra": "barbell shrug",
    "Encolhimento de Ombros com Halteres": "dumbbell shrug",
    "Encolhimento no Smith": "smith machine shrug",
    "Encolhimento por Trás com Barra": "barbell behind the back shrug",
    "Encolhimento na Polia Baixa": "cable shrugs",
    "Remada Alta na Polia": "upright cable row",
    "Y-Raise no Banco Inclinado": "incline dumbbell y-raise",

    # Antebraços
    "Rosca Inversa com Barra Reta": "reverse barbell curl",
    "Rosca Inversa com Barra W": "reverse ez-bar curl",
    "Rosca Inversa na Polia": "reverse cable curl",
    "Rosca de Punho com Barra": "palms-up barbell wrist curl over a bench",
    "Rosca de Punho Inversa com Barra": "palms-down wrist curl over a bench",
    "Caminhada do Fazendeiro (Farmer Walk)": "farmer's walk",
    "Rolo de Punho (Wrist Roller)": "wrist roller",

    # Oblíquos
    "Abdominal Bicicleta": "air bike",
    "Rotação Russa (Russian Twist)": "russian twist",
    "Flexão Lateral de Tronco na Polia": "cable side bend",
    "Flexão Lateral de Tronco com Halter": "dumbbell side bend",
    "Prancha Lateral": "side plank",
    "Woodchopper na Polia (Lenhador)": "standing cable wood chop",
    "Abdominal Oblíquo Cruzado no Solo": "cross-body crunch",

    # Lombar
    "Levantamento Terra Convencional": "barbell deadlift",
    "Meio Terra (Rack Pull)": "rack pulls",
    "Hiperextensão Lombar (Banco Romano)": "hyperextensions",
    "Extensão Lombar na Máquina": "back extension machine",
    "Superman Isométrico no Solo": "superman",
    "Perdigueiro (Bird-Dog)": "bird dog",

    # Cardio
    "Esteira — Caminhada Inclinada": "walking, treadmill",
    "Esteira — Corrida Contínua": "running, treadmill",
    "Esteira — Tiro HIIT": "sprint",
    "Bicicleta Ergométrica Vertical": "bicycling, stationary",
    "Bicicleta Spinning": "bicycling, stationary",
    "Simulador de Escadas": "stairmaster",
    "Elíptico (Transport)": "elliptical trainer",
    "Remo Indoor (Ergômetro)": "rowing, stationary",
    "Pular Corda": "rope jumping",
    "Air Bike (Assault Bike)": "air bike",
}

RESAMPLE = getattr(Image, "Resampling", Image).LANCZOS


def slugify(text: str) -> str:
    text = unicodedata.normalize("NFD", text.lower())
    text = "".join(c for c in text if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9]+", "-", text).strip("-")


def normalize_key(text: str) -> str:
    return slugify(text).replace("-", " ")


def fetch_bytes(url: str, headers: dict | None = None, timeout: int = 20) -> bytes:
    req_headers = {"User-Agent": "Mozilla/5.0 (GymTrackerBuilder/1.0)"}
    if headers:
        req_headers.update(headers)
    req = urllib.request.Request(url, headers=req_headers)
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read()


def compose_square_white(img: Image.Image) -> Image.Image:
    rgba = img.convert("RGBA")
    white_bg = Image.new("RGBA", rgba.size, (255, 255, 255, 255))
    composited = Image.alpha_composite(white_bg, rgba).convert("RGB")
    composited.thumbnail(TARGET_SIZE, RESAMPLE)

    canvas = Image.new("RGB", TARGET_SIZE, (255, 255, 255))
    offset = (
        (TARGET_SIZE[0] - composited.width) // 2,
        (TARGET_SIZE[1] - composited.height) // 2,
    )
    canvas.paste(composited, offset)
    return canvas


def save_animated_webp(pil_frames: list[Image.Image], durations: list[int], dst_path: str):
    if not pil_frames:
        return
    pil_frames[0].save(
        dst_path,
        format="WEBP",
        save_all=True,
        append_images=pil_frames[1:],
        duration=durations,
        loop=0,
        quality=WEBP_QUALITY,
        method=4,
    )


def gif_bytes_to_webp(raw_bytes: bytes, dst_path: str):
    with Image.open(io.BytesIO(raw_bytes)) as im:
        frames = []
        durations = []
        for frame in ImageSequence.Iterator(im):
            frames.append(compose_square_white(frame))
            durations.append(max(40, int(frame.info.get("duration", 80))))
        save_animated_webp(frames, durations, dst_path)


def dual_frames_to_webp(img0_bytes: bytes, img1_bytes: bytes, dst_path: str):
    with Image.open(io.BytesIO(img0_bytes)) as f0, Image.open(io.BytesIO(img1_bytes)) as f1:
        c0 = compose_square_white(f0)
        c1 = compose_square_white(f1)
        # Cria transição suave entre posição inicial e final
        mid = Image.blend(c0, c1, 0.5)
        frames = [c0, mid, c1, mid]
        durations = [650, 140, 650, 140]
        save_animated_webp(frames, durations, dst_path)


def load_freedb_index() -> dict[str, list[str]]:
    print("Baixando índice open-source (free-exercise-db)...")
    raw = fetch_bytes(FREEDB_INDEX_URL)
    items = json.loads(raw.decode("utf-8"))
    index: dict[str, list[str]] = {}
    for entry in items:
        name = entry.get("name", "")
        images = entry.get("images", [])
        if name and images:
            index[normalize_key(name)] = images
    print(f"Índice carregado: {len(index)} exercícios disponíveis.")
    return index


def try_fetch_exercisedb_gif(en_query: str) -> bytes | None:
    if not EXERCISEDB_KEY:
        return None
    try:
        encoded = urllib.parse.quote(en_query)
        url = f"https://exercisedb.p.rapidapi.com/exercises/name/{encoded}?limit=1"
        raw = fetch_bytes(
            url,
            headers={
                "X-RapidAPI-Key": EXERCISEDB_KEY,
                "X-RapidAPI-Host": "exercisedb.p.rapidapi.com",
            },
        )
        results = json.loads(raw.decode("utf-8"))
        if isinstance(results, list) and results and results[0].get("gifUrl"):
            return fetch_bytes(results[0]["gifUrl"])
    except Exception:
        return None
    return None


def process_single_exercise(
    pt_name: str,
    freedb_index: dict[str, list[str]],
    freedb_keys: list[str],
) -> tuple[str, str | None, str]:
    slug = slugify(pt_name)
    out_filename = f"{slug}.webp"
    out_path = os.path.join(OUT_ASSETS_DIR, out_filename)

    # 1. Já existe gerado anteriormente (cache local)
    if os.path.exists(out_path) and os.path.getsize(out_path) > 500:
        return pt_name, out_filename, "cache"

    # 2. Override manual em raw_exercises/
    if os.path.isdir(RAW_OVERRIDE_DIR):
        for fname in os.listdir(RAW_OVERRIDE_DIR):
            if slugify(os.path.splitext(fname)[0]) == slug:
                with open(os.path.join(RAW_OVERRIDE_DIR, fname), "rb") as f:
                    gif_bytes_to_webp(f.read(), out_path)
                return pt_name, out_filename, "local"

    en_query = PT_TO_EN_EXERCISES.get(pt_name, normalize_key(pt_name))

    # 3. Tenta ExerciseDB 3D GIF (se EXERCISEDB_API_KEY estiver definida)
    gif_bytes = try_fetch_exercisedb_gif(en_query)
    if gif_bytes:
        gif_bytes_to_webp(gif_bytes, out_path)
        return pt_name, out_filename, "exercisedb-3d"

    # 4. Fallback automático: free-exercise-db (GitHub Public Domain)
    norm_en = normalize_key(en_query)
    img_paths = freedb_index.get(norm_en)
    if not img_paths and freedb_keys:
        matches = get_close_matches(norm_en, freedb_keys, n=1, cutoff=0.58)
        if matches:
            img_paths = freedb_index[matches[0]]

    if img_paths:
        try:
            url0 = FREEDB_IMG_BASE + urllib.parse.quote(img_paths[0])
            b0 = fetch_bytes(url0)
            if len(img_paths) >= 2:
                url1 = FREEDB_IMG_BASE + urllib.parse.quote(img_paths[1])
                b1 = fetch_bytes(url1)
                dual_frames_to_webp(b0, b1, out_path)
            else:
                gif_bytes_to_webp(b0, out_path)
            return pt_name, out_filename, "freedb"
        except Exception:
            pass

    return pt_name, None, "fallback-svg"


def main():
    os.makedirs(OUT_ASSETS_DIR, exist_ok=True)

    with open(TS_EXERCISES_FILE, "r", encoding="utf-8") as f:
        ts_content = f.read()

    exercise_names = re.findall(r"name:\s*'([^']+)'", ts_content)
    print(f"Total de exercícios no catálogo: {len(exercise_names)}")

    freedb_index = load_freedb_index()
    freedb_keys = list(freedb_index.keys())

    mapped_files: dict[str, str] = {}
    stats = {"cache": 0, "local": 0, "exercisedb-3d": 0, "freedb": 0, "fallback-svg": 0}

    with ThreadPoolExecutor(max_workers=MAX_WORKERS) as executor:
        futures = {
            executor.submit(process_single_exercise, name, freedb_index, freedb_keys): name
            for name in exercise_names
        }

        for idx, future in enumerate(as_completed(futures), 1):
            pt_name, webp_file, source = future.result()
            stats[source] = stats.get(source, 0) + 1
            if webp_file:
                mapped_files[pt_name] = webp_file
            if idx % 20 == 0 or idx == len(exercise_names):
                print(f"[{idx}/{len(exercise_names)}] processados...")

    # Gera mobile/src/data/exerciseMediaMap.ts em ordem determinística
    lines = [
        "// Gerado automaticamente por scripts/auto_populate_exercises.py",
        "import { ImageSourcePropType } from 'react-native';",
        "",
        "export const EXERCISE_MEDIA_MAP: Record<string, ImageSourcePropType> = {",
    ]

    for name in exercise_names:
        webp_file = mapped_files.get(name)
        if webp_file:
            safe_name = name.replace("\\", "\\\\").replace("'", "\\'")
            lines.append(f"  '{safe_name}': require('../../assets/exercises/{webp_file}'),")

    lines.append("};")
    lines.append("")

    with open(OUT_MAP_FILE, "w", encoding="utf-8") as f:
        f.write("\n".join(lines))

    print("\nConcluído!")
    print(f"Vinculados: {len(mapped_files)}/{len(exercise_names)} exercícios")
    print(f"Detalhes: {stats}")
    print(f"Mapa salvo em: {OUT_MAP_FILE}")


if __name__ == "__main__":
    main()