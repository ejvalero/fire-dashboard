"""Rebuild JSON datasets and catalog file entries from the original CSVs.

For every product and every territorial division ("regions") declared in
assets/catalog.js, looks for data/<csvPrefix><region key>.csv. When the CSV
exists, it writes data/<product key>-<region key>.json and records its row
count and size in the catalog. When it is missing, the product is marked as
unavailable for that division and the dashboard shows it as such.

To add a division (e.g. biomes): add {"key": "biomas", "label": "Biomas",
"unitLabel": "name"} to "regions" in assets/catalog.js, put the CSVs in data/
with the same name pattern (..._biomas.csv) and run this script.
"""
import csv
import json
import sys
from pathlib import Path

REQUIRED = {'year', 'unit_id', 'unit_name', 'class', 'class_label', 'area_ha'}

root = Path(__file__).resolve().parents[1]
path = root / 'assets/catalog.js'
text = path.read_text(encoding='utf-8')
catalog = json.loads(text.removeprefix('window.CATALOG = ').strip().removesuffix(';'))

problems = 0
for product in catalog['products']:
    files = {}
    for region in catalog['regions']:
        name = f"{product['csvPrefix']}{region['key']}.csv"
        source = root / 'data' / name
        if not source.exists():
            print(f"aviso: falta data/{name}; '{product['name']}' no estará disponible para {region['label']}")
            continue
        with source.open(encoding='utf-8-sig', newline='') as file:
            reader = csv.DictReader(file)
            fields = reader.fieldnames or []
            missing = REQUIRED - set(fields)
            if missing:
                print(f"error: data/{name} no tiene las columnas {', '.join(sorted(missing))}")
                problems += 1
                continue
            rows = [[row[field] for field in fields] for row in reader]
        target = f"{product['key']}-{region['key']}.json"
        (root / 'data' / target).write_text(
            json.dumps({'fields': fields, 'rows': rows}, ensure_ascii=False, separators=(',', ':')),
            encoding='utf-8')
        files[region['key']] = {'csv': name, 'json': target, 'rows': len(rows), 'size': source.stat().st_size}
        print(f"ok: {target} · {len(rows)} filas")
    product['files'] = files

path.write_text('window.CATALOG = ' + json.dumps(catalog, ensure_ascii=False, indent=1) + ';\n', encoding='utf-8')
sys.exit(1 if problems else 0)
