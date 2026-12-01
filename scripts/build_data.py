"""Construye los JSON del sitio Río Indio a partir del Excel base y la geometría de corregimientos.

Uso:
    python scripts/build_data.py RUTA_EXCEL RUTA_GEOJSON_CORREGIMIENTOS

- RUTA_EXCEL: "Datos de los distritos alrededor de Río Indio" (compilado por la UCGP).
- RUTA_GEOJSON_CORREGIMIENTOS: límites de corregimientos 2024 (Panama_Corregimientos_Boundaries_2024).
Escribe data/*.json. Requiere openpyxl y shapely.
"""
import json
import re
import sys
import unicodedata
from pathlib import Path

import openpyxl
from shapely.geometry import shape, mapping, box, MultiPolygon
from shapely.geometry.polygon import orient

OUT = Path(__file__).resolve().parent.parent / "data"
DISTRITOS = {"PENONOME", "DONOSO", "CHAGRES", "CAPIRA"}


def norm(s):
    if s is None:
        return ""
    s = unicodedata.normalize("NFKD", str(s)).encode("ascii", "ignore").decode()
    s = s.upper().replace("(CABECERA)", "").replace("CABECERA", "")
    s = re.sub(r"[^A-Z0-9 ]", " ", s)
    return re.sub(r"\s+", " ", s).strip()


def num(v):
    if v is None or v in ("..", "-", "", "'"):
        return None
    try:
        return float(v)
    except (TypeError, ValueError):
        return None


def pct(a, b, nd=1):
    if a is None or not b:
        return None
    return round(100.0 * a / b, nd)


def key(dist, corr):
    c = norm(corr)
    if c == "MIGUEL DE LA BORDA":
        c = "MIGUEL DE LA BORDA"
    if c == "CIRI DE LOS SOTOS":
        c = "CIRI DE LOS SOTOS"
    return f"{norm(dist)}|{c}"


# Afectación según la hoja "Introducción" del Excel base (polígono MIVIOT).
AFECTACION = {
    "PENONOME|RIO INDIO": 1, "PENONOME|CHIGUIRI ARRIBA": 1,
    "CAPIRA|CIRI GRANDE": 2, "CAPIRA|CIRI DE LOS SOTOS": 2, "CAPIRA|EL CACAO": 2, "CAPIRA|SANTA ROSA": 2,
    "COLON|CIRICITO": 3,
    "DONOSO|RIO INDIO": 4, "CHAGRES|LA ENCANTADA": 4,
    "DONOSO|GOBEA": 5, "CHAGRES|SALUD": 5,
}
AFECT_TXT = {
    1: "Inundación directa y reasentamiento",
    2: "Inundación parcial, trasvase y reasentamiento",
    3: "Túnel de trasvase",
    4: "Presa, inundación y reasentamiento",
    5: "Polígono de influencia, sin inundación",
    0: "Resto del distrito",
}

# Lugares poblados con impacto según la ACP (presentación de agosto de 2025) y la LBSD (dic. 2024).
ACP = [
    # (lugar, impacto, distrito, corregimiento ACP)
    *[(n, "Permanente", "PENONOME", "RIO INDIO") for n in [
        "Boquilla de Las Postreras", "Las Postreras", "San Cristóbal", "La Arenosa", "Coquillo de Uracillo",
        "Las Quebradas de Uracillo", "Quebrada La Conga", "El Silencio No.1", "El Barrero", "El Águila",
        "Pueblo Nuevo (P)", "Silencito", "El Higueronal", "Manguesal", "La Sardina", "Boca de Uracillo",
        "El Harino", "Palma Real", "Cabecera de Quebrada El Coca", "Pon La Olla", "El Limón No.1 (P)",
        "Tres Hermanas (P)", "La Mina", "Quebrada Jacumilla", "Quebrada El Macho"]],
    *[(n, "Parcial", "PENONOME", "RIO INDIO") for n in [
        "Cigua", "El Ají", "El Ladrillal de San Cristóbal", "El Silencio Arriba", "La Mona", "Tierra Buena"]],
    *[(n, "Permanente", "CAPIRA", "CIRI DE LOS SOTOS / SANTA ROSA") for n in [
        "Los Uveros (P) de Chagres", "Quebrada Los Cedros", "El Limón No.1 (P)", "Tres Hermanas (P)", "Los Frailes",
        "El Torno", "Piedra Amarilla", "El Tornito", "Torno Abajo"]],
    ("Pueblo Nuevo", "Parcial", "CAPIRA", "SANTA ROSA"), ("Tres Hermanas", "Parcial", "CAPIRA", "CIRI DE LOS SOTOS"),
    ("Riecito Abajo", "Parcial", "CAPIRA", "SANTA ROSA"), ("Pueblo Nuevo", "Parcial", "CAPIRA", "CIRI DE LOS SOTOS"),
    ("Nuevo Limón", "Parcial", "CAPIRA", "SANTA ROSA"), ("Los Uveros Arriba", "Parcial", "CAPIRA", "CIRI DE LOS SOTOS"),
    ("El Hijonal Arriba", "Parcial", "CAPIRA", "CIRI DE LOS SOTOS"),
    *[(n, "Permanente", "CHAGRES", "LA ENCANTADA") for n in [
        "Barriada San Antonio", "Quebrada La Conga Abajo", "Cerro El Clavo", "Tres Hermanas", "El Saíno", "Los Uveros (P)"]],
    *[(n, "Parcial", "CHAGRES", "LA ENCANTADA") for n in ["Los Santos", "El Nancito", "Los Cedros"]],
    *[(n, "Actividades conexas", "CHAGRES", "LA ENCANTADA") for n in [
        "El Congo", "Nueva Arenosa", "Boca Chica o Nueva Esperanza"]],
]


# Nombres distintos entre la capa de límites 2024 y el Excel base.
GEO_ALIAS = {
    "PENONOME|VICTORIANO LORENZO": "PENONOME|GENERAL VICTORIANO LORENZO",
    "PENONOME|TUCUE": "PENONOME|BOCA DE TUCUE",
    "PENONOME|REICITO": "PENONOME|RIECITO",
}


def load(path):
    return openpyxl.load_workbook(path, data_only=True)


def census_rows(ws, start):
    """Hojas del Censo 2023 por corregimiento: provincia y distrito se arrastran hacia abajo."""
    out = {}
    dist = None
    for r in list(ws.iter_rows(values_only=True))[start:]:
        if r[1]:
            dist = r[1]
        if not r[2] or not dist:
            continue
        if norm(r[2]) == "TOTAL":
            out[f"{norm(dist)}|__TOTAL"] = r
            continue
        out[key(dist, r[2])] = r
    return out


def main(xlsx, geo_path):
    wb = load(xlsx)
    C = {}

    # --- Pobreza por corregimiento (MEF/BM, IPM-C, MIDES, PASE-U) ---
    rows = list(wb["Pobreza correg"].iter_rows(values_only=True))
    for r in rows[5:]:
        if not r[4] or not r[6]:
            continue
        k = key(r[5], r[6])
        C[k] = {
            "id": k, "provincia": r[4], "distrito": str(r[5]).title(), "corregimiento": str(r[6]).title()
            .replace("(Cabecera)", "(cabecera)").replace(" De ", " de ").replace(" La ", " La "),
            "poblacion": num(r[7]), "ipm_2010": num(r[8]), "ipm_2023": num(r[9]),
            "pext_2011": num(r[10]), "pext_2015": num(r[11]), "pext_2023": num(r[12]),
            "pgen_2011": num(r[13]), "pgen_2015": num(r[14]), "pgen_2023": num(r[15]),
            "ingreso_pc": num(r[23]), "pinf_gen": num(r[17]), "pinf_ext": num(r[18]),
            "hogares": num(r[21]), "gini": num(r[27]),
            "pase_u": num(r[35]), "mides": num(r[41]), "red_oport": num(r[47]), "r120": num(r[44]),
        }

    # Ciricito (distrito de Colón) no está en el Excel base: se toma de la LBSD de la ACP (INEC 2023, IPM-C 2023).
    C["COLON|CIRICITO"] = {
        "id": "COLON|CIRICITO", "provincia": "Colón", "distrito": "Colón", "corregimiento": "Ciricito",
        "poblacion": 3174, "hogares": 891, "ipm_2023": 30, "nota": "Fuera del Excel base; datos de la LBSD (ACP, 2025).",
    }

    # --- Censo 2023: demografía, seguro social, discapacidad ---
    for k, r in census_rows(wb["Info. varias"], 4).items():
        if k not in C:
            continue
        t = num(r[3])
        C[k].update({
            "pct_nacio_mismo_lugar": pct(num(r[15]), num(r[14])),
            "pct_indigena": pct((num(r[18]) or 0) - (num(r[29]) or 0), num(r[18])),
            "pct_afro": pct((num(r[30]) or 0) - (num(r[38]) or 0), num(r[30])),
            "pct_sin_seguro": pct(num(r[45]), num(r[39])),
            "pct_discapacidad": pct(num(r[47]), num(r[46])),
            "pct_menores_18": pct(sum(num(x) or 0 for x in r[4:7]), t),
            "pct_60_mas": pct(sum(num(x) or 0 for x in r[12:14]), t),
        })

    # --- Educación ---
    for k, r in census_rows(wb["Inf. educación"], 4).items():
        if k not in C:
            continue
        C[k].update({
            "pct_analfabeta": pct(num(r[5]), num(r[3])),
            "pct_estudia": pct(num(r[7]), num(r[6])),
            "pct_nunca_asistio": pct(num(r[11]), num(r[3])),
            "pct_sin_titulo": pct(num(r[13]), num(r[12])),
            "pct_universitario": pct(sum(num(x) or 0 for x in r[18:22]), num(r[12])),
        })

    # --- Vivienda ---
    for k, r in census_rows(wb["Inf. vivienda"], 4).items():
        if k not in C:
            continue
        tv = num(r[17])
        prec_par = sum(num(x) or 0 for x in (r[20], r[22], r[23], r[24]))  # quincha/adobe, palma, otros, sin paredes
        C[k].update({
            "viviendas": num(r[10]),
            "pct_vivienda_propia": pct(num(r[13]), num(r[10])),
            "pct_paredes_precarias": pct(prec_par, tv),
            "pct_paredes_madera": pct(num(r[19]), tv),
            "pct_techo_palma": pct(num(r[31]), num(r[25])),
            "pct_piso_tierra": pct(num(r[37]), num(r[33])),
        })

    # --- Agua ---
    for k, r in census_rows(wb["Inf. Agua"], 4).items():
        if k not in C:
            continue
        t = num(r[3])
        acued = sum(num(x) or 0 for x in r[4:7])
        no_mej = sum(num(x) or 0 for x in (r[8], r[9], r[10], r[11]))  # pozo no protegido, superficial, lluvia, río
        C[k].update({
            "pct_acueducto": pct(acued, t),
            "pct_agua_no_mejorada": pct(no_mej, t),
            "pct_agua_rio": pct(num(r[11]), t),
            "horas_agua_seca": round(num(r[27]), 1) if num(r[27]) is not None else None,
            "pct_agua_7dias_seca": pct(num(r[26]), num(r[19])),
        })

    # --- Saneamiento, electricidad, basura, combustible ---
    for k, r in census_rows(wb["Inf. otros servicios"], 4).items():
        if k not in C:
            continue
        t = num(r[3])
        C[k].update({
            "pct_sin_sanitario": pct(num(r[7]), t),
            "pct_letrina": pct(num(r[6]), t),
            "pct_sanitario_compartido": pct(num(r[10]), num(r[8])),
            "pct_sin_electricidad_red": pct(t - sum(num(x) or 0 for x in r[18:21]) if t else None, t),
            "pct_panel_solar": pct(num(r[21]), t),
            "pct_basura_quema": pct(sum(num(x) or 0 for x in r[30:34]), t),
            "pct_lena": pct(num(r[37]), t),
        })

    # --- Ocupación (Censo 2023) ---
    for k, r in census_rows(wb["Inf. ocupación"], 6).items():
        if k not in C:
            continue
        t = num(r[3])
        C[k].update({
            "ocupados": t,
            "pct_ocup_agro": pct(num(r[15]), num(r[14])),
            "pct_cuenta_propia": pct(num(r[40]), num(r[36])),
            "pct_trab_familiar": pct(num(r[43]), num(r[36])),
            "pct_empleo_gobierno": pct(num(r[37]), num(r[36])),
        })

    # --- Tenencia de la tierra (Censo Agropecuario 2024) ---
    dist = None
    for r in list(wb["tenencia tierra"].iter_rows(values_only=True))[5:]:
        name = r[1]
        if not name:
            continue
        n = norm(name)
        if (n in DISTRITOS or n == "COLON") and "cabecera" not in str(name).lower():
            dist = n
            continue
        if not dist:
            continue
        k = key(dist, name)
        if k in C:
            tot = num(r[3])
            C[k].update({
                "explot_agro": num(r[2]), "sup_agro_ha": round(tot, 1) if tot else None,
                "pct_sup_sin_titulo": pct(num(r[6]), tot),
                "pct_sup_colectiva": pct(num(r[8]), tot),
            })

    # --- Ganado (Censo Agropecuario 2024) ---
    dist = None
    for r in list(wb["ganado"].iter_rows(values_only=True))[4:]:
        if not r[0]:
            continue
        indent = len(r[0]) - len(r[0].lstrip(" "))
        n = norm(r[0])
        if indent == 3:
            dist = n
            continue
        if indent >= 6 and dist:
            k = key(dist, r[0])
            if k in C:
                C[k].update({"explot_ganado": num(r[1]), "cabezas_ganado": num(r[2])})

    # --- Escuelas (MEDUCA, matrícula 2026) ---
    esc = []
    for r in list(wb["Inst. educativas"].iter_rows(values_only=True))[4:]:
        if not r[6] or not r[8] or not isinstance(r[9], (int, float)):
            continue
        k = key(str(r[6]).strip(), str(r[7]).strip())
        esc.append({"id": k, "centro": r[8], "matricula": r[9], "media": num(r[14]) or 0, "estatus": r[3]})
        if k in C:
            c = C[k]
            c["escuelas"] = c.get("escuelas", 0) + 1
            c["matricula"] = c.get("matricula", 0) + (r[9] or 0)
            if (num(r[14]) or 0) > 0:
                c["escuelas_con_media"] = c.get("escuelas_con_media", 0) + 1

    # --- Instalaciones de salud (MINSA 2024) ---
    sal = []
    for r in list(wb["Inst. salud"].iter_rows(values_only=True))[2:]:
        if not r[2] or not r[3]:
            continue
        d = norm(re.sub(r"\d.*", "", str(r[2])))
        cn = norm(str(r[3]).replace(".", " "))
        if d == "PENONOME" and cn in ("PENONOME", "CABECERA"):
            cn = "PENONOME"
        k = f"{d}|{cn}"
        if k not in C:
            alt = [kk for kk in C if kk.startswith(d + "|") and kk.split("|")[1].startswith(cn[:8])]
            k = alt[0] if alt else k
        funciona = str(r[8] or "").strip().lower().startswith("funciona")
        sal.append({"id": k, "lugar": str(r[4]).title() if r[4] else None, "tipo": str(r[5]).capitalize(),
                    "nombre": r[6], "estado": r[8]})
        if k in C:
            c = C[k]
            c["inst_salud"] = c.get("inst_salud", 0) + 1
            c["inst_salud_funcionan"] = c.get("inst_salud_funcionan", 0) + (1 if funciona else 0)

    for c in C.values():
        c["afectacion"] = AFECTACION.get(c["id"], 0)
        c["afectacion_txt"] = AFECT_TXT[c["afectacion"]]
        if c.get("inst_salud"):
            c["pct_salud_funciona"] = pct(c["inst_salud_funcionan"], c["inst_salud"], 0)
        if c.get("matricula") and c.get("poblacion"):
            c["matricula_x1000"] = round(1000 * c["matricula"] / c["poblacion"], 1)
        if c.get("mides") and c.get("poblacion"):
            c["mides_x100"] = round(100 * c["mides"] / c["poblacion"], 1)

    # --- Lugares poblados (pobreza por ingreso, Censo 2023) ---
    lps = []
    for r in list(wb["Pobreza lugar poblado"].iter_rows(values_only=True))[3:]:
        if not r[4] or norm(r[4]) not in DISTRITOS:
            continue
        lps.append({
            "id": key(r[4], r[6]), "codigo": f"{r[1]:02d}{int(r[3]):02d}{int(r[5]):02d}{int(r[7]):03d}" if r[7] else None,
            "lugar": r[8], "poblacion": r[9],
            "pgen": round(100 * r[10], 1) if isinstance(r[10], (int, float)) else None,
            "pext": round(100 * r[11], 1) if isinstance(r[11], (int, float)) else None,
        })

    # Cruce de las comunidades de la ACP con los lugares poblados del Censo 2023 (por nombre, dentro del distrito).
    def lp_norm(s):
        s = norm(s).replace(" P ", " ").replace("NO 1", "NO1").replace("NO 2", "NO2")
        s = re.sub(r"\bP$", "", s).strip()
        return s

    by_dist = {}
    for lp in lps:
        by_dist.setdefault(lp["id"].split("|")[0], []).append(lp)
    comunidades = []
    for lugar, imp, dist, corr in ACP:
        target = lp_norm(lugar)
        cands = [lp for lp in by_dist.get(dist, []) if lp_norm(lp["lugar"]) == target]
        pref = [c for c in cands if c["id"].split("|")[1] in corr]
        m = (pref or cands)
        comunidades.append({
            "lugar": lugar, "impacto": imp, "distrito": dist.title().replace("Penonome", "Penonomé"),
            "corregimiento_acp": corr.title().replace("Rio", "Río").replace("Ciri", "Cirí").replace(" De ", " de "),
            "censo_id": m[0]["id"] if len(m) == 1 else None,
            "censo_lugar": m[0]["lugar"] if len(m) == 1 else None,
            "censo_codigo": m[0]["codigo"] if len(m) == 1 else None,
            "poblacion_2023": m[0]["poblacion"] if len(m) == 1 else None,
            "pgen": m[0]["pgen"] if len(m) == 1 else None,
            "pext": m[0]["pext"] if len(m) == 1 else None,
            "coincidencias": len(m),
        })
    for c in C.values():
        cs = [x for x in comunidades if x["censo_id"] == c["id"]]
        c["acp_permanente"] = sum(1 for x in cs if x["impacto"] == "Permanente")
        c["acp_parcial"] = sum(1 for x in cs if x["impacto"] != "Permanente")

    # --- Pobreza por distrito (todas) para referencia nacional ---
    dis = []
    for r in list(wb["Pobreza distrito"].iter_rows(values_only=True))[1:]:
        if not r[3] or not isinstance(r[5], (int, float)):
            continue
        dis.append({"provincia": r[2], "distrito": r[3], "personas": r[5], "ingreso_pc": r[6],
                    "pgen": round(100 * r[7], 1), "pext": round(100 * r[11], 1), "gini": r[10]})
    tot = sum(d["personas"] for d in dis)
    nacional = {
        "pgen": round(sum(d["pgen"] * d["personas"] for d in dis) / tot, 1),
        "pext": round(sum(d["pext"] * d["personas"] for d in dis) / tot, 1),
        "ingreso_pc": round(sum(d["ingreso_pc"] * d["personas"] for d in dis) / tot, 0),
    }
    distritos = [d for d in dis if norm(d["distrito"]) in DISTRITOS]

    # --- Mortalidad por distrito (tasa por mil) ---
    mort = {}
    for r in wb["defunciones y tasa mortalidad"].iter_rows(values_only=True):
        if r[0] and norm(r[0]) in DISTRITOS and isinstance(r[10], (int, float)):
            mort[norm(r[0])] = {"defunciones_2025": r[5], "tasa_2021": round(r[6], 2), "tasa_2025": round(r[10], 2)}
    for d in distritos:
        d.update(mort.get(norm(d["distrito"]), {}))

    # --- Geometría ---
    g = json.load(open(geo_path, encoding="utf-8"))
    study, ctx = [], []
    for f in g["features"]:
        p = f["properties"]
        k = key(p["Distrito"], p["Corregimiento"])
        if k == "DONOSO|MIGUEL DE LA BORDA" or norm(p["Corregimiento"]).startswith("MIGUEL DE LA BORDA"):
            k = "DONOSO|MIGUEL DE LA BORDA"
        k = GEO_ALIAS.get(k, k)
        f["_k"] = k
        if k in C:
            study.append(f)
    sb = box(*shape({"type": "GeometryCollection", "geometries": [s["geometry"] for s in study]}).bounds).buffer(0.12)
    for f in g["features"]:
        if f in study:
            continue
        if shape(f["geometry"]).intersects(sb):
            ctx.append(f)

    def simp(f, tol, unidad):
        geom = shape(f["geometry"]).simplify(tol, preserve_topology=True)
        # d3 espera el anillo exterior en sentido horario (al revés de RFC 7946).
        if geom.geom_type == "Polygon":
            geom = orient(geom, sign=-1.0)
        else:
            geom = MultiPolygon([orient(g, sign=-1.0) for g in geom.geoms])
        gj = mapping(geom)

        def rnd(o):
            if isinstance(o, (list, tuple)):
                if o and isinstance(o[0], (int, float)):
                    return [round(o[0], 4), round(o[1], 4)]
                return [rnd(x) for x in o]
            return o
        gj = {"type": gj["type"], "coordinates": rnd(gj["coordinates"])}
        return {"type": "Feature", "properties": {"unidad": unidad, "nombre": f["properties"]["Corregimiento"],
                                                   "distrito": f["properties"]["Distrito"]}, "geometry": gj}

    feats = [simp(f, 0.0015, f["_k"]) for f in study] + [simp(f, 0.004, None) for f in ctx]
    missing = [k for k in C if k not in {f["_k"] for f in study}]

    OUT.mkdir(exist_ok=True)
    def dump(name, obj):
        (OUT / name).write_text(json.dumps(obj, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    dump("mapa.json", {"type": "FeatureCollection", "features": feats})
    dump("corregimientos.json", sorted(C.values(), key=lambda c: (c["distrito"], c["corregimiento"])))
    dump("comunidades_acp.json", comunidades)
    dump("lugares_poblados.json", lps)
    dump("escuelas.json", esc)
    dump("salud.json", sal)
    dump("distritos.json", {"nacional": nacional, "distritos": distritos})
    print("corregimientos", len(C), "sin geometria", missing)
    print("comunidades ACP", len(comunidades), "con cruce unico", sum(1 for c in comunidades if c["censo_id"]))
    print("geo estudio", len(study), "contexto", len(ctx))


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
