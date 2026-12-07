# MapBiomas Venezuela · Explorador de Fuego

Dashboard estático en español para la Colección 1 (2015–2025). Incluye los 20 CSV originales (5 productos × estados, municipios, cuencas hidrográficas y biomas), las cuatro leyendas suministradas y una paleta propuesta para el último año quemado. No requiere npm, dependencias, API, base de datos ni credenciales.

## Licencia y cita de los datos

Los datos de MapBiomas son públicos, abiertos y gratuitos bajo licencia [Creative Commons CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), citando la fuente con el formato de los [términos de uso de MapBiomas Venezuela](https://venezuela.mapbiomas.org/terminos-de-uso/):

> MapBiomas – Colección 1 de la Serie anual de Mapas de Áreas Quemadas de Venezuela, consultada el [fecha] a través del enlace: [enlace]

La sección «Sobre los datos» muestra esta cita con la fecha del día y la dirección de la página; el pie y las imágenes PNG descargadas indican la licencia.

## Abrir localmente

Desde esta carpeta:

```sh
python3 -m http.server 8000
```

Abre http://localhost:8000. No abras index.html mediante file:// porque el navegador puede bloquear la carga de datos JSON.

## Desplegar en Vercel

1. Descomprime el ZIP y sube el contenido de esta carpeta (index.html, assets, data y README) a un repositorio Git.
2. Importa el repositorio en Vercel. Selecciona el preset **Other** (sin framework).
3. Usa la raíz del proyecto como directorio de salida; no configures un comando de compilación ni de instalación. El proyecto contiene `vercel.json` para servir directamente los archivos estáticos.
4. Pulsa Deploy. También funciona en Netlify, GitHub Pages o cualquier servidor de archivos estáticos.

## Estructura de la herramienta

La interfaz se organiza en secciones, una por pregunta, listadas en la barra lateral izquierda, con la URL compartible (por ejemplo `#severidad?region=biomas&unidad=Amazonía%7CAmazonía`):

- **Resumen**: superficie quemada por año, ranking de territorios, un análisis general y una tarjeta por producto con su cifra clave.
- **Cobertura**, **Estacionalidad**, **Severidad**, **Cicatrices** y **Última quema**: cada sección abre con su pregunta, su cifra destacada (la misma de la tarjeta del Resumen) y una frase que la complementa con los filtros vigentes. Debajo: gráfico principal con la lista de clases como leyenda y distribución, y un análisis de dos o tres párrafos calculado con el territorio y el período elegidos (incluye las advertencias de lectura propias de cada producto). El ranking de territorios está solo en el Resumen.
- **Descargas**: los CSV originales de todos los productos y divisiones (estados, municipios, cuencas hidrográficas y biomas) y las leyendas.

La barra lateral reúne la marca, las secciones y todos los filtros, y queda fija a la izquierda desde 1200 px. En pantallas más angostas se abre como panel desde el botón de menú, y sobre el contenido aparece una línea con los filtros vigentes que abre ese mismo panel. La división territorial y el territorio elegidos se mantienen al cambiar de sección.

Cada componente con datos tiene su propio botón de descarga con lo que muestra: los gráficos ofrecen sus datos en CSV o una imagen PNG (2×, con título, territorio, período, leyenda y fuente); la lista de clases y el ranking de territorios se descargan en CSV. Los archivos completos y las leyendas están en la pestaña **Descargas**.

## Diseño

- Paleta de interfaz: papel cálido (`#f5f2ec`), tinta carbón (`#1d1b19`) y dos acentos, definidos como variables en `assets/style.css`: brasa (`#d9581f`) para los datos de fuego y azul (`#2d6aa6`) para la navegación y la interacción (enlaces, territorio seleccionado, ranking, línea de promedio, descargas).
- Las clases de cobertura, severidad, mes y tamaño de cicatriz usan los colores oficiales de MapBiomas. El último año quemado usa una rampa propia del dashboard (de arena a brasa oscura), también registrada en `data/legend-last.csv`.
- Modo claro y oscuro: sigue la preferencia del sistema y se puede cambiar con el botón del encabezado (la elección se recuerda en el navegador). En modo oscuro, el calendario de quemas y el último año quemado usan rampas invertidas para que lo más intenso sea lo más luminoso; los CSV de leyenda conservan los colores originales.
- Fuentes incluidas en `assets/fonts/` (SIL Open Font License): Inter, para la interfaz y los títulos. No se cargan recursos externos.

## Contenido

- `index.html`: estructura de la página.
- `assets/style.css`: estilos responsivos.
- `assets/fonts/`: fuente Inter (subconjunto latino).
- `assets/app.js`: navegación, filtros, gráficos SVG, tablas y descargas. `SECTION_UI` define la presentación de cada producto.
- `assets/catalog.js`: configuración generada: período, divisiones territoriales (`regions`), productos, leyendas y archivos.
- `data/`: CSV originales, representaciones JSON para carga bajo demanda y leyendas descargables.

Las descargas de selección preservan campos y precisión de los registros originales, incluidos los identificadores con ceros iniciales. Las descargas de resumen agregan superficie por clase; no contienen los hexadecimales de las leyendas. El producto de último año quemado es una instantánea de 2025, no una serie anual. La selección de varios años acumula superficies anuales y no mide extensión única. El tamaño de cicatriz representa área por categoría, no conteo de eventos. Las combinaciones ausentes no se imputan como ceros. Los municipios se distinguen por estado y nombre; las cuencas por su identificador y nombre.

## Actualizar datos

Los archivos JSON son representaciones de los CSV, con `fields` y `rows` (valores como cadenas). Si se reemplazan datos, ejecutar `python3 scripts/refresh_data.py` para regenerar los JSON y los tamaños y conteos del catálogo. Para cambios de leyendas, revisar `assets/catalog.js` y `data/legend-*.csv`. No cambiar los códigos oficiales sin actualizar sus correspondencias.

Cada CSV debe tener al menos las columnas `year,unit_id,unit_name,class,class_label,area_ha` (cobertura añade `parent_class,parent_class_label`). El script avisa si falta alguna.

## Agregar una división territorial (por ejemplo, biomas)

No requiere cambios de código:

1. Copia los CSV en `data/` con el mismo patrón de nombre que los existentes, terminando en la clave de la división. Por ejemplo, `mapbiomas_venezuela_fire_collection1_annual_burned_coverage_v23_biomas.csv` (el prefijo de cada producto es su `csvPrefix` en `assets/catalog.js`).
2. En `assets/catalog.js`, agrega la división a `regions`:
   ```json
   {"key": "biomas", "label": "Biomas", "unitLabel": "name"}
   ```
   `unitLabel` puede ser `name` (solo el nombre) o `name_id` (nombre · identificador, como en municipios).
3. Ejecuta `python3 scripts/refresh_data.py`.

La nueva división aparece en el selector, en los rankings y en la tabla de descargas. Si falta el CSV de algún producto, el script lo avisa y la herramienta muestra ese producto como no disponible para esa división.

## Agregar un producto

Agrega el producto a `products` en `assets/catalog.js` (con `key`, `name`, `description`, `version`, `csvPrefix`, `legend`, `snapshot` y `legendSource`), su leyenda en `data/legend-<key>.csv`, los CSV en `data/` y ejecuta el script. Obtiene automáticamente una entrada en la barra lateral con una sección genérica (barras apiladas por año); para darle preguntas, métricas o un gráfico propios, agrega su entrada en `SECTION_UI` dentro de `assets/app.js`.
