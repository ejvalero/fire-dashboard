window.CATALOG = {
 "period": {
  "from": 2015,
  "to": 2025
 },
 "regions": [
  {
   "key": "estados",
   "label": "Estados",
   "unitLabel": "name"
  },
  {
   "key": "municipios",
   "label": "Municipios",
   "unitLabel": "name_id"
  },
  {
   "key": "cuencas",
   "label": "Cuencas hidrográficas",
   "unitLabel": "name"
  },
  {
   "key": "biomas",
   "label": "Biomas",
   "unitLabel": "name"
  }
 ],
 "products": [
  {
   "key": "coverage",
   "name": "Cobertura quemada",
   "description": "Superficie quemada según la cobertura y el uso de la tierra.",
   "version": "v23",
   "legend": [
    {
     "id": 1,
     "label": "Formaciones boscosas",
     "color": "#1F8D49",
     "parent": null
    },
    {
     "id": 3,
     "label": "Bosque",
     "color": "#1F8D49",
     "parent": 1
    },
    {
     "id": 4,
     "label": "Sabana arbolada",
     "color": "#7DC975",
     "parent": 1
    },
    {
     "id": 5,
     "label": "Manglar",
     "color": "#04381D",
     "parent": 1
    },
    {
     "id": 6,
     "label": "Bosque inundable",
     "color": "#026975",
     "parent": 1
    },
    {
     "id": 10,
     "label": "Herbazales y arbustales",
     "color": "#D6BC74",
     "parent": null
    },
    {
     "id": 12,
     "label": "Sabana/Herbazal",
     "color": "#D6BC74",
     "parent": 10
    },
    {
     "id": 11,
     "label": "Herbazal/Arbustal inundable",
     "color": "#519799",
     "parent": 10
    },
    {
     "id": 32,
     "label": "Planicie de marea hipersalina",
     "color": "#FC8114",
     "parent": 10
    },
    {
     "id": 66,
     "label": "Arbustal",
     "color": "#A89358",
     "parent": 10
    },
    {
     "id": 50,
     "label": "Herbazal/Arbustal xerófilo",
     "color": "#AD5100",
     "parent": 10
    },
    {
     "id": 77,
     "label": "Herbazal/Arbustal tepuyano",
     "color": "#86B074",
     "parent": 10
    },
    {
     "id": 81,
     "label": "Herbazal/Arbustal andino",
     "color": "#DFEB62",
     "parent": 10
    },
    {
     "id": 82,
     "label": "Herbazal/Arbustal andino inundable",
     "color": "#6FC179",
     "parent": 10
    },
    {
     "id": 14,
     "label": "Áreas agrícolas",
     "color": "#FFEFC3",
     "parent": null
    },
    {
     "id": 15,
     "label": "Uso pecuario/Tierras en descanso",
     "color": "#EDDE8E",
     "parent": 14
    },
    {
     "id": 18,
     "label": "Uso agrícola/Tierras en descanso",
     "color": "#E974ED",
     "parent": 14
    },
    {
     "id": 21,
     "label": "Uso agropecuario/Tierras en descanso",
     "color": "#FFEFC3",
     "parent": 14
    },
    {
     "id": 9,
     "label": "Plantación forestal",
     "color": "#7A6C00",
     "parent": 14
    },
    {
     "id": 22,
     "label": "Áreas sin vegetación",
     "color": "#D4271E",
     "parent": null
    },
    {
     "id": 23,
     "label": "Playa, duna o banco de arena",
     "color": "#FFA07A",
     "parent": 22
    },
    {
     "id": 68,
     "label": "Otras áreas naturales sin vegetación",
     "color": "#E97A7A",
     "parent": 22
    },
    {
     "id": 92,
     "label": "Roca expuesta",
     "color": "#D98A45",
     "parent": 22
    },
    {
     "id": 24,
     "label": "Uso urbano",
     "color": "#D4271E",
     "parent": 22
    },
    {
     "id": 30,
     "label": "Uso minero",
     "color": "#9C0027",
     "parent": 22
    },
    {
     "id": 25,
     "label": "Otras áreas antrópicas sin vegetación",
     "color": "#DB4D4F",
     "parent": 22
    },
    {
     "id": 26,
     "label": "Cuerpos de agua",
     "color": "#2532E4",
     "parent": null
    },
    {
     "id": 33,
     "label": "Río, lago u océano",
     "color": "#2532E4",
     "parent": 26
    },
    {
     "id": 34,
     "label": "Glaciar",
     "color": "#93DFE6",
     "parent": 26
    },
    {
     "id": 31,
     "label": "Acuicultura",
     "color": "#091077",
     "parent": 26
    }
   ],
   "snapshot": false,
   "legendSource": "Leyenda suministrada por MapBiomas Venezuela",
   "csvPrefix": "mapbiomas_venezuela_fire_collection1_annual_burned_coverage_v23_",
   "files": {
    "estados": {
     "csv": "mapbiomas_venezuela_fire_collection1_annual_burned_coverage_v23_estados.csv",
     "json": "coverage-estados.json",
     "rows": 2708,
     "size": 248352
    },
    "municipios": {
     "csv": "mapbiomas_venezuela_fire_collection1_annual_burned_coverage_v23_municipios.csv",
     "json": "coverage-municipios.json",
     "rows": 15855,
     "size": 1486967
    },
    "cuencas": {
     "csv": "mapbiomas_venezuela_fire_collection1_annual_burned_coverage_v23_cuencas.csv",
     "json": "coverage-cuencas.json",
     "rows": 9438,
     "size": 968266
    },
    "biomas": {
     "csv": "mapbiomas_venezuela_fire_collection1_annual_burned_coverage_v23_biomas.csv",
     "json": "coverage-biomas.json",
     "rows": 872,
     "size": 103649
    }
   }
  },
  {
   "key": "monthly",
   "name": "Mes quemado",
   "description": "Superficie clasificada según el mes de quema asignado en cada año.",
   "version": "v1",
   "legend": [
    {
     "id": 1,
     "label": "Enero",
     "color": "#A900FF",
     "parent": null
    },
    {
     "id": 2,
     "label": "Febrero",
     "color": "#6F02FF",
     "parent": null
    },
    {
     "id": 3,
     "label": "Marzo",
     "color": "#020AFF",
     "parent": null
    },
    {
     "id": 4,
     "label": "Abril",
     "color": "#0675FF",
     "parent": null
    },
    {
     "id": 5,
     "label": "Mayo",
     "color": "#06FFFF",
     "parent": null
    },
    {
     "id": 6,
     "label": "Junio",
     "color": "#FFEE00",
     "parent": null
    },
    {
     "id": 7,
     "label": "Julio",
     "color": "#FF7700",
     "parent": null
    },
    {
     "id": 8,
     "label": "Agosto",
     "color": "#FF0800",
     "parent": null
    },
    {
     "id": 9,
     "label": "Septiembre",
     "color": "#C20202",
     "parent": null
    },
    {
     "id": 10,
     "label": "Octubre",
     "color": "#8B0000",
     "parent": null
    },
    {
     "id": 11,
     "label": "Noviembre",
     "color": "#0AA602",
     "parent": null
    },
    {
     "id": 12,
     "label": "Diciembre",
     "color": "#83F27E",
     "parent": null
    }
   ],
   "snapshot": false,
   "legendSource": "Leyenda suministrada por MapBiomas Venezuela",
   "csvPrefix": "mapbiomas_venezuela_fire_collection1_monthly_burned_v1_",
   "files": {
    "estados": {
     "csv": "mapbiomas_venezuela_fire_collection1_monthly_burned_v1_estados.csv",
     "json": "monthly-estados.json",
     "rows": 3061,
     "size": 161497
    },
    "municipios": {
     "csv": "mapbiomas_venezuela_fire_collection1_monthly_burned_v1_municipios.csv",
     "json": "monthly-municipios.json",
     "rows": 25569,
     "size": 1386710
    },
    "cuencas": {
     "csv": "mapbiomas_venezuela_fire_collection1_monthly_burned_v1_cuencas.csv",
     "json": "monthly-cuencas.json",
     "rows": 13726,
     "size": 869655
    },
    "biomas": {
     "csv": "mapbiomas_venezuela_fire_collection1_monthly_burned_v1_biomas.csv",
     "json": "monthly-biomas.json",
     "rows": 804,
     "size": 64851
    }
   }
  },
  {
   "key": "severity",
   "name": "Severidad",
   "description": "Superficie quemada según la clase de severidad.",
   "version": "v23",
   "legend": [
    {
     "id": 1,
     "label": "Muy baja",
     "color": "#003F1B",
     "parent": null
    },
    {
     "id": 2,
     "label": "Baja",
     "color": "#8EE637",
     "parent": null
    },
    {
     "id": 3,
     "label": "Moderada",
     "color": "#FFD426",
     "parent": null
    },
    {
     "id": 4,
     "label": "Alta",
     "color": "#ED7513",
     "parent": null
    },
    {
     "id": 5,
     "label": "Muy Alta",
     "color": "#DB2024",
     "parent": null
    },
    {
     "id": 6,
     "label": "Extrema",
     "color": "#99151D",
     "parent": null
    }
   ],
   "snapshot": false,
   "legendSource": "Leyenda suministrada por MapBiomas Venezuela",
   "csvPrefix": "mapbiomas_venezuela_fire_collection1_severity_class_v23_",
   "files": {
    "estados": {
     "csv": "mapbiomas_venezuela_fire_collection1_severity_class_v23_estados.csv",
     "json": "severity-estados.json",
     "rows": 1498,
     "size": 78829
    },
    "municipios": {
     "csv": "mapbiomas_venezuela_fire_collection1_severity_class_v23_municipios.csv",
     "json": "severity-municipios.json",
     "rows": 14090,
     "size": 764862
    },
    "cuencas": {
     "csv": "mapbiomas_venezuela_fire_collection1_severity_class_v23_cuencas.csv",
     "json": "severity-cuencas.json",
     "rows": 6791,
     "size": 427801
    },
    "biomas": {
     "csv": "mapbiomas_venezuela_fire_collection1_severity_class_v23_biomas.csv",
     "json": "severity-biomas.json",
     "rows": 393,
     "size": 31714
    }
   }
  },
  {
   "key": "scar",
   "name": "Tamaño de cicatriz",
   "description": "Superficie quemada según el intervalo de tamaño de la cicatriz; no representa el número de cicatrices.",
   "version": "v2",
   "legend": [
    {
     "id": 1,
     "label": "Menos de 10 ha",
     "color": "#E8D392",
     "parent": null
    },
    {
     "id": 2,
     "label": "Entre 10 y 250 ha",
     "color": "#E0A731",
     "parent": null
    },
    {
     "id": 3,
     "label": "Entre 250 y 500 ha",
     "color": "#E58B2F",
     "parent": null
    },
    {
     "id": 4,
     "label": "Entre 500 y 5.000 ha",
     "color": "#D46B27",
     "parent": null
    },
    {
     "id": 5,
     "label": "Entre 5.000 y 10.000 ha",
     "color": "#96352A",
     "parent": null
    },
    {
     "id": 6,
     "label": "Entre 10.000 y 50.000 ha",
     "color": "#6D2422",
     "parent": null
    },
    {
     "id": 7,
     "label": "Entre 50.000 y 100.000 ha",
     "color": "#4A231C",
     "parent": null
    },
    {
     "id": 8,
     "label": "Más de 100.000 ha",
     "color": "#2B110C",
     "parent": null
    }
   ],
   "snapshot": false,
   "legendSource": "Leyenda suministrada por MapBiomas Venezuela",
   "csvPrefix": "mapbiomas_venezuela_fire_collection1_annual_burned_scar_size_range_v2_",
   "files": {
    "estados": {
     "csv": "mapbiomas_venezuela_fire_collection1_annual_burned_scar_size_range_v2_estados.csv",
     "json": "scar-estados.json",
     "rows": 976,
     "size": 61650
    },
    "municipios": {
     "csv": "mapbiomas_venezuela_fire_collection1_annual_burned_scar_size_range_v2_municipios.csv",
     "json": "scar-municipios.json",
     "rows": 7521,
     "size": 482939
    },
    "cuencas": {
     "csv": "mapbiomas_venezuela_fire_collection1_annual_burned_scar_size_range_v2_cuencas.csv",
     "json": "scar-cuencas.json",
     "rows": 3916,
     "size": 287372
    },
    "biomas": {
     "csv": "mapbiomas_venezuela_fire_collection1_annual_burned_scar_size_range_v2_biomas.csv",
     "json": "scar-biomas.json",
     "rows": 305,
     "size": 28842
    }
   }
  },
  {
   "key": "last",
   "name": "Último año quemado",
   "description": "Superficie según el último año de quema registrado hasta 2025; cada píxel se contabiliza una sola vez.",
   "version": "v2",
   "legend": [
    {
     "id": 2015,
     "label": "2015",
     "color": "#efe5d6",
     "parent": null
    },
    {
     "id": 2016,
     "label": "2016",
     "color": "#ebd4b9",
     "parent": null
    },
    {
     "id": 2017,
     "label": "2017",
     "color": "#e7c19c",
     "parent": null
    },
    {
     "id": 2018,
     "label": "2018",
     "color": "#e3aa7d",
     "parent": null
    },
    {
     "id": 2019,
     "label": "2019",
     "color": "#dc905e",
     "parent": null
    },
    {
     "id": 2020,
     "label": "2020",
     "color": "#d4743f",
     "parent": null
    },
    {
     "id": 2021,
     "label": "2021",
     "color": "#c45e2c",
     "parent": null
    },
    {
     "id": 2022,
     "label": "2022",
     "color": "#b04a1c",
     "parent": null
    },
    {
     "id": 2023,
     "label": "2023",
     "color": "#933815",
     "parent": null
    },
    {
     "id": 2024,
     "label": "2024",
     "color": "#75290d",
     "parent": null
    },
    {
     "id": 2025,
     "label": "2025",
     "color": "#561c06",
     "parent": null
    }
   ],
   "snapshot": true,
   "legendSource": "Paleta propuesta para el dashboard",
   "csvPrefix": "mapbiomas_venezuela_fire_collection1_last_burned_year_v2_",
   "files": {
    "estados": {
     "csv": "mapbiomas_venezuela_fire_collection1_last_burned_year_v2_estados.csv",
     "json": "last-estados.json",
     "rows": 278,
     "size": 14951
    },
    "municipios": {
     "csv": "mapbiomas_venezuela_fire_collection1_last_burned_year_v2_municipios.csv",
     "json": "last-municipios.json",
     "rows": 3329,
     "size": 183589
    },
    "cuencas": {
     "csv": "mapbiomas_venezuela_fire_collection1_last_burned_year_v2_cuencas.csv",
     "json": "last-cuencas.json",
     "rows": 1400,
     "size": 89247
    },
    "biomas": {
     "csv": "mapbiomas_venezuela_fire_collection1_last_burned_year_v2_biomas.csv",
     "json": "last-biomas.json",
     "rows": 71,
     "size": 5760
    }
   }
  }
 ]
};
