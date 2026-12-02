# Río Indio: mapa social del área del embalse

Sitio estático (HTML, CSS y d3) para la reunión MEF–ACP. Tiene tres pestañas:

- **Resumen**: situación de partida de los corregimientos del polígono del proyecto, organizada por pobreza e ingreso, vivienda, agua y saneamiento, educación, salud y medios de vida. Pobreza, IPM, vivienda y servicios vienen de la base de datos del MEF; las cifras del censo de la ACP (LBSD 2024) van al lado.
- **Mapa social**: mapa de corregimientos en tres cortes (situación actual, prevista y verificada), ficha por corregimiento y tabla de las comunidades con impacto según la ACP, cruzadas con el Censo 2023.
- **Datos para la ACP**: lista de datos a solicitar, opciones de piloto, elementos del convenio y fuentes.

## Actualizar los datos

Los JSON de `data/` se generan con:

```bash
pip install openpyxl shapely
python scripts/build_data.py "Datos_de_los_distrito_alrededor_de_rio_indio.xlsx" "Panama_Corregimientos_Boundaries_2024.json"
```

El Excel base no se versiona (está en `.gitignore`). Los límites de corregimientos 2024 vienen del repositorio público `rcastroz/mapas`.

## Ver en local

```bash
python -m http.server 8000
```

y abrir http://localhost:8000.

## Publicar en Render

New → Static Site → conectar este repositorio. Build command vacío y Publish directory `.` (o usar el `render.yaml`).
