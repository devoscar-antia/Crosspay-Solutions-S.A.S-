-- ═══════════════════════════════════════════════════════════════════════
-- 🚀 CONSULTAS ESPACIALES AVANZADAS - ANÁLISIS ADICIONAL
-- ═══════════════════════════════════════════════════════════════════════
-- 
-- Análisis geográficos avanzados para responder preguntas complejas
-- 
-- ═══════════════════════════════════════════════════════════════════════

\echo '═══════════════════════════════════════════════════════════'
\echo '🔬 ANÁLISIS ESPACIALES AVANZADOS'
\echo '═══════════════════════════════════════════════════════════'

-- ═══════════════════════════════════════════════════════════════════════
-- 📊 ANÁLISIS 1: MAPA DE CALOR - Densidad por kilómetro cuadrado
-- ═══════════════════════════════════════════════════════════════════════

\echo ''
\echo '📊 ANÁLISIS 1: Densidad por km² (Heatmap)'
\echo '─────────────────────────────────────────────────────────'

-- Crear grid de 1km x 1km y calcular densidad
WITH grid AS (
  SELECT 
    FLOOR(ST_X(geom) * 100) / 100 as grid_lng,
    FLOOR(ST_Y(geom) * 100) / 100 as grid_lat,
    COUNT(*) as densidad,
    STRING_AGG(DISTINCT localidad, ', ') as localidades
  FROM consultorios_pediatricos
  GROUP BY FLOOR(ST_X(geom) * 100), FLOOR(ST_Y(geom) * 100)
)
SELECT 
  ROW_NUMBER() OVER (ORDER BY densidad DESC) as ranking,
  densidad as consultorios_por_km2,
  localidades,
  grid_lng as lng_grid,
  grid_lat as lat_grid,
  CASE 
    WHEN densidad >= 10 THEN '🔴 Muy Alta'
    WHEN densidad >= 5 THEN '🟠 Alta'
    WHEN densidad >= 2 THEN '🟡 Media'
    ELSE '🟢 Baja'
  END as nivel_densidad
FROM grid
ORDER BY densidad DESC
LIMIT 30;

-- ═══════════════════════════════════════════════════════════════════════
-- 📊 ANÁLISIS 2: CLUSTERING DBSCAN
-- ═══════════════════════════════════════════════════════════════════════

\echo ''
\echo '📊 ANÁLISIS 2: Clustering DBSCAN (500m, min 3 puntos)'
\echo '─────────────────────────────────────────────────────────'

-- Clustering espacial usando ST_ClusterDBSCAN
WITH clusters AS (
  SELECT 
    id,
    nombre,
    localidad,
    ST_ClusterDBSCAN(geom, eps := 0.005, minpoints := 3) OVER() as cluster_id,
    geom
  FROM consultorios_pediatricos
)
SELECT 
  cluster_id,
  COUNT(*) as num_consultorios,
  STRING_AGG(DISTINCT localidad, ', ') as localidades_cluster,
  ST_AsText(ST_Centroid(ST_Collect(geom))) as centroide,
  ROUND((ST_Area(ST_ConvexHull(ST_Collect(geom))::geography) / 1000000)::numeric, 2) as area_km2
FROM clusters
WHERE cluster_id IS NOT NULL  -- Excluir puntos aislados (noise)
GROUP BY cluster_id
ORDER BY num_consultorios DESC;

-- Puntos aislados (no pertenecen a ningún cluster)
SELECT 
  COUNT(*) as consultorios_aislados,
  ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM consultorios_pediatricos), 2) as porcentaje
FROM (
  SELECT 
    ST_ClusterDBSCAN(geom, eps := 0.005, minpoints := 3) OVER() as cluster_id
  FROM consultorios_pediatricos
) clustered
WHERE cluster_id IS NULL;

-- ═══════════════════════════════════════════════════════════════════════
-- 📊 ANÁLISIS 3: VORONOI DIAGRAM - Áreas de influencia
-- ═══════════════════════════════════════════════════════════════════════

\echo ''
\echo '📊 ANÁLISIS 3: Diagrama de Voronoi - Áreas de influencia'
\echo '─────────────────────────────────────────────────────────'

-- Crear polígonos de Voronoi (área de influencia de cada consultorio)
-- Cada punto del polígono está más cerca de ese consultorio que de cualquier otro
WITH voronoi AS (
  SELECT 
    (ST_Dump(ST_VoronoiPolygons(ST_Collect(geom)))).geom as voronoi_geom
  FROM consultorios_pediatricos
),
consultorio_voronoi AS (
  SELECT 
    c.id,
    c.nombre,
    c.localidad,
    v.voronoi_geom
  FROM consultorios_pediatricos c
  JOIN voronoi v ON ST_Contains(v.voronoi_geom, c.geom)
)
SELECT 
  localidad,
  COUNT(*) as num_consultorios,
  ROUND(AVG(ST_Area(voronoi_geom::geography) / 1000000)::numeric, 2) as area_influencia_promedio_km2,
  ROUND(MIN(ST_Area(voronoi_geom::geography) / 1000000)::numeric, 2) as area_min_km2,
  ROUND(MAX(ST_Area(voronoi_geom::geography) / 1000000)::numeric, 2) as area_max_km2
FROM consultorio_voronoi
WHERE localidad IS NOT NULL
GROUP BY localidad
ORDER BY area_influencia_promedio_km2 DESC
LIMIT 15;

-- ═══════════════════════════════════════════════════════════════════════
-- 📊 ANÁLISIS 4: LÍNEAS DE DESEO (Desire Lines)
-- ═══════════════════════════════════════════════════════════════════════

\echo ''
\echo '📊 ANÁLISIS 4: Conexiones entre localidades'
\echo '─────────────────────────────────────────────────────────'

-- Calcular "líneas de deseo" entre centroides de localidades
WITH centroides AS (
  SELECT 
    localidad,
    COUNT(*) as num_consultorios,
    ST_Centroid(ST_Collect(geom)) as centroide
  FROM consultorios_pediatricos
  WHERE localidad IS NOT NULL
  GROUP BY localidad
)
SELECT 
  c1.localidad as origen,
  c2.localidad as destino,
  c1.num_consultorios as consultorios_origen,
  c2.num_consultorios as consultorios_destino,
  ROUND(ST_Distance(c1.centroide::geography, c2.centroide::geography)::numeric / 1000, 2) as distancia_km,
  ST_AsText(ST_MakeLine(c1.centroide, c2.centroide)) as linea_wkt
FROM centroides c1
CROSS JOIN centroides c2
WHERE c1.localidad < c2.localidad  -- Evitar duplicados
ORDER BY distancia_km
LIMIT 20;

-- ═══════════════════════════════════════════════════════════════════════
-- 📊 ANÁLISIS 5: NEAREST NEIGHBOR INDEX (Índice de vecino más cercano)
-- ═══════════════════════════════════════════════════════════════════════

\echo ''
\echo '📊 ANÁLISIS 5: Índice de Vecino Más Cercano (NNI)'
\echo '─────────────────────────────────────────────────────────'

-- Calcular NNI para detectar clustering vs dispersión
WITH nearest_neighbor AS (
  SELECT 
    c1.id,
    MIN(ST_Distance(c1.geom::geography, c2.geom::geography)) as distancia_vecino_cercano
  FROM consultorios_pediatricos c1
  CROSS JOIN consultorios_pediatricos c2
  WHERE c1.id != c2.id
  GROUP BY c1.id
),
stats AS (
  SELECT 
    AVG(distancia_vecino_cercano) as distancia_observada,
    COUNT(*) as num_puntos,
    -- Área de Bogotá aproximada: 1775 km²
    1775000000 as area_m2
  FROM nearest_neighbor
),
nni AS (
  SELECT 
    distancia_observada,
    0.5 * SQRT(area_m2 / num_puntos) as distancia_esperada,
    distancia_observada / (0.5 * SQRT(area_m2 / num_puntos)) as indice_nni
  FROM stats
)
SELECT 
  ROUND(distancia_observada::numeric, 2) as distancia_promedio_observada_m,
  ROUND(distancia_esperada::numeric, 2) as distancia_esperada_aleatoria_m,
  ROUND(indice_nni::numeric, 3) as nearest_neighbor_index,
  CASE 
    WHEN indice_nni < 1 THEN '🔴 CLUSTERING - Consultorios concentrados'
    WHEN indice_nni > 1 THEN '🟢 DISPERSIÓN - Consultorios dispersos'
    ELSE '🟡 ALEATORIO - Distribución aleatoria'
  END as interpretacion
FROM nni;

-- ═══════════════════════════════════════════════════════════════════════
-- 📊 ANÁLISIS 6: EJES DE CONCENTRACIÓN
-- ═══════════════════════════════════════════════════════════════════════

\echo ''
\echo '📊 ANÁLISIS 6: Ejes viales con mayor concentración'
\echo '─────────────────────────────────────────────────────────'

-- Analizar direcciones para identificar vías con más consultorios
WITH vias AS (
  SELECT 
    CASE 
      WHEN direccion ILIKE '%KR 65%' OR direccion ILIKE '%CARRERA 65%' THEN 'Carrera 65 (Av. Las Américas)'
      WHEN direccion ILIKE '%KR 7%' OR direccion ILIKE '%CARRERA 7%' THEN 'Carrera 7'
      WHEN direccion ILIKE '%CL 26%' OR direccion ILIKE '%CALLE 26%' THEN 'Calle 26 (Av. El Dorado)'
      WHEN direccion ILIKE '%KR 68%' OR direccion ILIKE '%CARRERA 68%' THEN 'Carrera 68 (Av. Boyacá)'
      WHEN direccion ILIKE '%CL 80%' OR direccion ILIKE '%CALLE 80%' THEN 'Calle 80'
      WHEN direccion ILIKE '%KR 30%' OR direccion ILIKE '%CARRERA 30%' THEN 'Carrera 30 (NQS)'
      WHEN direccion ILIKE '%CL 127%' OR direccion ILIKE '%CALLE 127%' THEN 'Calle 127'
      WHEN direccion ILIKE '%CL 100%' OR direccion ILIKE '%CALLE 100%' THEN 'Calle 100'
      ELSE 'Otras vías'
    END as via_principal,
    *
  FROM consultorios_pediatricos
)
SELECT 
  via_principal,
  COUNT(*) as num_consultorios,
  STRING_AGG(DISTINCT localidad, ', ') as localidades
FROM vias
WHERE via_principal != 'Otras vías'
GROUP BY via_principal
ORDER BY num_consultorios DESC;

-- ═══════════════════════════════════════════════════════════════════════
-- 📊 ANÁLISIS 7: ZONAS DESATENDIDAS (Cold Spots)
-- ═══════════════════════════════════════════════════════════════════════

\echo ''
\echo '📊 ANÁLISIS 7: Identificación de Zonas Desatendidas'
\echo '─────────────────────────────────────────────────────────'

-- Crear grid y encontrar celdas sin cobertura en radio de 2km
WITH grid AS (
  SELECT 
    lng,
    lat,
    ST_SetSRID(ST_MakePoint(lng, lat), 4326) as punto
  FROM 
    generate_series(-74.20, -74.00, 0.02) as lng,
    generate_series(4.50, 4.80, 0.02) as lat
),
coverage AS (
  SELECT 
    g.lng,
    g.lat,
    EXISTS(
      SELECT 1 
      FROM consultorios_pediatricos c
      WHERE ST_DWithin(g.punto::geography, c.geom::geography, 2000)
    ) as tiene_cobertura
  FROM grid g
)
SELECT 
  'Puntos con cobertura' as categoria,
  COUNT(*) as total,
  ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM coverage), 2) as porcentaje
FROM coverage
WHERE tiene_cobertura = true
UNION ALL
SELECT 
  'Puntos SIN cobertura',
  COUNT(*),
  ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM coverage), 2)
FROM coverage
WHERE tiene_cobertura = false;

-- Localidades con menor densidad
\echo ''
\echo 'Localidades con MENOR densidad de consultorios:'
SELECT 
  localidad,
  COUNT(*) as num_consultorios,
  ROUND((ST_Area(ST_ConvexHull(ST_Collect(geom))::geography) / 1000000)::numeric, 2) as area_km2,
  ROUND(COUNT(*) / NULLIF((ST_Area(ST_ConvexHull(ST_Collect(geom))::geography) / 1000000), 0), 2) as densidad_consultorios_km2
FROM consultorios_pediatricos
WHERE localidad IS NOT NULL
GROUP BY localidad
HAVING COUNT(*) >= 3
ORDER BY densidad_consultorios_km2 ASC
LIMIT 10;

-- ═══════════════════════════════════════════════════════════════════════
-- 📊 ANÁLISIS 8: ÍNDICE DE ELLISON-GLAESER (Concentración geográfica)
-- ═══════════════════════════════════════════════════════════════════════

\echo ''
\echo '📊 ANÁLISIS 8: Índice de Concentración Geográfica'
\echo '─────────────────────────────────────────────────────────'

-- Calcular varianza de la distribución espacial
WITH localidad_stats AS (
  SELECT 
    localidad,
    COUNT(*) as consultorios,
    COUNT(*) * 1.0 / (SELECT COUNT(*) FROM consultorios_pediatricos) as proporcion
  FROM consultorios_pediatricos
  WHERE localidad IS NOT NULL
  GROUP BY localidad
),
gini AS (
  SELECT 
    SUM(proporcion * proporcion) as herfindahl_index,
    1.0 / COUNT(*) as minimo_posible
  FROM localidad_stats
)
SELECT 
  ROUND(herfindahl_index::numeric, 4) as indice_herfindahl,
  ROUND(((herfindahl_index - minimo_posible) / (1 - minimo_posible))::numeric, 4) as indice_concentracion,
  CASE 
    WHEN (herfindahl_index - minimo_posible) / (1 - minimo_posible) > 0.7 THEN '🔴 Alta concentración'
    WHEN (herfindahl_index - minimo_posible) / (1 - minimo_posible) > 0.4 THEN '🟡 Concentración moderada'
    ELSE '🟢 Distribución equitativa'
  END as interpretacion
FROM gini;

-- ═══════════════════════════════════════════════════════════════════════
-- 📊 ANÁLISIS 9: PATRÓN DE DISTRIBUCIÓN EJE NORTE-SUR
-- ═══════════════════════════════════════════════════════════════════════

\echo ''
\echo '📊 ANÁLISIS 9: Distribución a lo largo del eje Norte-Sur'
\echo '─────────────────────────────────────────────────────────'

-- Dividir en franjas latitudinales
WITH franjas AS (
  SELECT 
    CASE 
      WHEN ST_Y(geom) >= 4.75 THEN '🔵 Extremo Norte (>4.75)'
      WHEN ST_Y(geom) >= 4.70 THEN '🔷 Norte (4.70-4.75)'
      WHEN ST_Y(geom) >= 4.65 THEN '⬜ Centro-Norte (4.65-4.70)'
      WHEN ST_Y(geom) >= 4.60 THEN '🟨 Centro (4.60-4.65)'
      WHEN ST_Y(geom) >= 4.55 THEN '🟧 Sur (4.55-4.60)'
      ELSE '🔴 Extremo Sur (<4.55)'
    END as franja,
    *
  FROM consultorios_pediatricos
)
SELECT 
  franja,
  COUNT(*) as num_consultorios,
  ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER(), 2) as porcentaje,
  COUNT(CASE WHEN clase = 'Privada' THEN 1 END) as privados,
  COUNT(CASE WHEN clase = 'Pública' THEN 1 END) as publicos,
  STRING_AGG(DISTINCT localidad, ', ') as localidades
FROM franjas
GROUP BY franja
ORDER BY 
  CASE franja
    WHEN '🔵 Extremo Norte (>4.75)' THEN 1
    WHEN '🔷 Norte (4.70-4.75)' THEN 2
    WHEN '⬜ Centro-Norte (4.65-4.70)' THEN 3
    WHEN '🟨 Centro (4.60-4.65)' THEN 4
    WHEN '🟧 Sur (4.55-4.60)' THEN 5
    ELSE 6
  END;

-- ═══════════════════════════════════════════════════════════════════════
-- 📊 ANÁLISIS 10: PATRÓN ESTE-OESTE
-- ═══════════════════════════════════════════════════════════════════════

\echo ''
\echo '📊 ANÁLISIS 10: Distribución Este-Oeste'
\echo '─────────────────────────────────────────────────────────'

WITH sectores AS (
  SELECT 
    CASE 
      WHEN ST_X(geom) < -74.12 THEN '🔵 Occidente (<-74.12)'
      WHEN ST_X(geom) < -74.08 THEN '⬜ Centro-Occidente (-74.12 a -74.08)'
      WHEN ST_X(geom) < -74.06 THEN '🟨 Centro (-74.08 a -74.06)'
      ELSE '🔷 Oriente (>-74.06)'
    END as sector,
    *
  FROM consultorios_pediatricos
)
SELECT 
  sector,
  COUNT(*) as num_consultorios,
  ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER(), 2) as porcentaje,
  STRING_AGG(DISTINCT localidad, ', ') as localidades
FROM sectores
GROUP BY sector
ORDER BY num_consultorios DESC;

-- ═══════════════════════════════════════════════════════════════════════
-- 📊 ANÁLISIS 11: MATRIZ DE PROXIMIDAD
-- ═══════════════════════════════════════════════════════════════════════

\echo ''
\echo '📊 ANÁLISIS 11: Matriz de Proximidad entre Localidades'
\echo '─────────────────────────────────────────────────────────'

-- Calcular distancia promedio entre todas las localidades
WITH localidad_pairs AS (
  SELECT 
    c1.localidad as localidad1,
    c2.localidad as localidad2,
    AVG(ST_Distance(c1.geom::geography, c2.geom::geography)) as distancia_promedio
  FROM consultorios_pediatricos c1
  CROSS JOIN consultorios_pediatricos c2
  WHERE c1.localidad < c2.localidad
    AND c1.localidad IS NOT NULL
    AND c2.localidad IS NOT NULL
  GROUP BY c1.localidad, c2.localidad
)
SELECT 
  localidad1,
  localidad2,
  ROUND(distancia_promedio::numeric / 1000, 2) as distancia_promedio_km
FROM localidad_pairs
ORDER BY distancia_promedio
LIMIT 20;

-- ═══════════════════════════════════════════════════════════════════════
-- 📊 ANÁLISIS 12: ÍNDICE DE COMPACIDAD
-- ═══════════════════════════════════════════════════════════════════════

\echo ''
\echo '📊 ANÁLISIS 12: Índice de Compacidad por Localidad'
\echo '─────────────────────────────────────────────────────────'

-- Mide qué tan compacta es la distribución (círculo perfecto = 1)
WITH localidad_shapes AS (
  SELECT 
    localidad,
    COUNT(*) as num_consultorios,
    ST_ConvexHull(ST_Collect(geom)) as hull,
    ST_MinimumBoundingCircle(ST_Collect(geom)) as circle
  FROM consultorios_pediatricos
  WHERE localidad IS NOT NULL
  GROUP BY localidad
  HAVING COUNT(*) >= 3
)
SELECT 
  localidad,
  num_consultorios,
  ROUND((ST_Area(hull::geography) / ST_Area(circle::geography))::numeric, 3) as indice_compacidad,
  ROUND((ST_Area(hull::geography) / 1000000)::numeric, 2) as area_km2,
  CASE 
    WHEN ST_Area(hull::geography) / ST_Area(circle::geography) > 0.7 THEN '🔴 Muy compacta'
    WHEN ST_Area(hull::geography) / ST_Area(circle::geography) > 0.5 THEN '🟡 Moderada'
    ELSE '🟢 Dispersa'
  END as interpretacion
FROM localidad_shapes
ORDER BY indice_compacidad DESC;

-- ═══════════════════════════════════════════════════════════════════════
-- 📊 ANÁLISIS 13: DISTANCIAS EXTREMAS
-- ═══════════════════════════════════════════════════════════════════════

\echo ''
\echo '📊 ANÁLISIS 13: Par de consultorios más distantes'
\echo '─────────────────────────────────────────────────────────'

-- Los 2 consultorios más alejados entre sí
SELECT 
  c1.nombre as consultorio1,
  c1.localidad as localidad1,
  c2.nombre as consultorio2,
  c2.localidad as localidad2,
  ROUND(ST_Distance(c1.geom::geography, c2.geom::geography)::numeric / 1000, 2) as distancia_km
FROM consultorios_pediatricos c1
CROSS JOIN consultorios_pediatricos c2
WHERE c1.id < c2.id
ORDER BY ST_Distance(c1.geom::geography, c2.geom::geography) DESC
LIMIT 5;

-- ═══════════════════════════════════════════════════════════════════════
-- 📊 ANÁLISIS 14: COBERTURA ACUMULATIVA
-- ═══════════════════════════════════════════════════════════════════════

\echo ''
\echo '📊 ANÁLISIS 14: Cobertura Acumulativa por Radios'
\echo '─────────────────────────────────────────────────────────'

-- Calcular área cubierta para diferentes radios
SELECT 
  radius as radio_metros,
  ROUND((ST_Area(area_union::geography) / 1000000)::numeric, 2) as area_cubierta_km2,
  ROUND((ST_Area(area_union::geography) / 1000000) / 1775 * 100, 2) as porcentaje_bogota
FROM (
  SELECT 
    500 as radius,
    ST_Union(ST_Buffer(geom::geography, 500)::geometry) as area_union
  FROM consultorios_pediatricos
  UNION ALL
  SELECT 
    1000,
    ST_Union(ST_Buffer(geom::geography, 1000)::geometry)
  FROM consultorios_pediatricos
  UNION ALL
  SELECT 
    1500,
    ST_Union(ST_Buffer(geom::geography, 1500)::geometry)
  FROM consultorios_pediatricos
  UNION ALL
  SELECT 
    2000,
    ST_Union(ST_Buffer(geom::geography, 2000)::geometry)
  FROM consultorios_pediatricos
) buffers;

-- ═══════════════════════════════════════════════════════════════════════
-- 📊 ANÁLISIS 15: RUTA MÁS LARGA (Traveling Salesman Preview)
-- ═══════════════════════════════════════════════════════════════════════

\echo ''
\echo '📊 ANÁLISIS 15: Consultorios más extremos (Bounding Box)'
\echo '─────────────────────────────────────────────────────────'

-- Encontrar los consultorios en los extremos geográficos
(
  SELECT 'Más al NORTE' as posicion, nombre, localidad, direccion, 
         ROUND(ST_Y(geom)::numeric, 6) as latitud
  FROM consultorios_pediatricos
  ORDER BY ST_Y(geom) DESC
  LIMIT 1
)
UNION ALL
(
  SELECT 'Más al SUR', nombre, localidad, direccion, 
         ROUND(ST_Y(geom)::numeric, 6)
  FROM consultorios_pediatricos
  ORDER BY ST_Y(geom) ASC
  LIMIT 1
)
UNION ALL
(
  SELECT 'Más al ESTE', nombre, localidad, direccion, 
         ROUND(ST_Y(geom)::numeric, 6)
  FROM consultorios_pediatricos
  ORDER BY ST_X(geom) DESC
  LIMIT 1
)
UNION ALL
(
  SELECT 'Más al OESTE', nombre, localidad, direccion, 
         ROUND(ST_Y(geom)::numeric, 6)
  FROM consultorios_pediatricos
  ORDER BY ST_X(geom) ASC
  LIMIT 1
);

-- ═══════════════════════════════════════════════════════════════════════
-- 📊 ANÁLISIS 16: BALANCE GEOGRÁFICO
-- ═══════════════════════════════════════════════════════════════════════

\echo ''
\echo '📊 ANÁLISIS 16: Balance Geográfico Norte-Sur-Este-Oeste'
\echo '─────────────────────────────────────────────────────────'

-- Dividir en cuadrantes
WITH cuadrantes AS (
  SELECT 
    CASE 
      WHEN ST_Y(geom) >= 4.65 AND ST_X(geom) >= -74.08 THEN '📍 Noreste'
      WHEN ST_Y(geom) >= 4.65 AND ST_X(geom) < -74.08 THEN '📍 Noroeste'
      WHEN ST_Y(geom) < 4.65 AND ST_X(geom) >= -74.08 THEN '📍 Sureste'
      ELSE '📍 Suroeste'
    END as cuadrante,
    *
  FROM consultorios_pediatricos
)
SELECT 
  cuadrante,
  COUNT(*) as num_consultorios,
  ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER(), 2) as porcentaje,
  COUNT(CASE WHEN clase = 'Privada' THEN 1 END) as privados,
  COUNT(CASE WHEN clase = 'Pública' THEN 1 END) as publicos,
  STRING_AGG(DISTINCT localidad, ', ') as localidades
FROM cuadrantes
GROUP BY cuadrante
ORDER BY num_consultorios DESC;

-- ═══════════════════════════════════════════════════════════════════════
-- 📊 ANÁLISIS 17: CONSULTORIOS POR INSTITUCIÓN TOP
-- ═══════════════════════════════════════════════════════════════════════

\echo ''
\echo '📊 ANÁLISIS 17: TOP Instituciones con cobertura en más localidades'
\echo '─────────────────────────────────────────────────────────'

WITH instituciones AS (
  SELECT 
    CASE 
      WHEN nombre ILIKE '%SUBRED%' OR nombre ILIKE '%UNIDAD DE SERVICIOS%' THEN 'SUBRED PÚBLICA DISTRITAL'
      WHEN nombre ILIKE '%SANITAS%' OR nombre ILIKE '%COLSANITAS%' THEN 'GRUPO SANITAS'
      WHEN nombre ILIKE '%CAFAM%' THEN 'CAFAM'
      WHEN nombre ILIKE '%COMPENSAR%' THEN 'COMPENSAR'
      WHEN nombre ILIKE '%COLSUBSIDIO%' THEN 'COLSUBSIDIO'
      WHEN nombre ILIKE '%SURA%' THEN 'SURA'
      WHEN nombre ILIKE '%VIVA 1%' THEN 'VIVA 1A IPS'
      WHEN nombre ILIKE '%VIRREY SOLIS%' THEN 'VIRREY SOLIS'
      WHEN nombre ILIKE '%IPS DE TODOS%' THEN 'IPS DE TODOS'
      ELSE nombre
    END as institucion,
    localidad,
    clase,
    geom
  FROM consultorios_pediatricos
)
SELECT 
  institucion,
  COUNT(*) as total_sedes,
  COUNT(DISTINCT localidad) as localidades_cubiertas,
  STRING_AGG(DISTINCT clase, ', ') as tipo,
  ROUND(AVG(ST_Y(geom))::numeric, 6) as lat_centro_operaciones,
  ROUND(AVG(ST_X(geom))::numeric, 6) as lng_centro_operaciones
FROM instituciones
GROUP BY institucion
HAVING COUNT(*) >= 3  -- Mínimo 3 sedes
ORDER BY localidades_cubiertas DESC, total_sedes DESC
LIMIT 15;

-- ═══════════════════════════════════════════════════════════════════════
-- 📊 ANÁLISIS 18: ÍNDICE DE DIVERSIDAD ESPACIAL (Shannon)
-- ═══════════════════════════════════════════════════════════════════════

\echo ''
\echo '📊 ANÁLISIS 18: Índice de Diversidad Espacial (Shannon)'
\echo '─────────────────────────────────────────────────────────'

-- Mide qué tan equitativa es la distribución entre localidades
WITH proporciones AS (
  SELECT 
    localidad,
    COUNT(*) * 1.0 / (SELECT COUNT(*) FROM consultorios_pediatricos) as proporcion
  FROM consultorios_pediatricos
  WHERE localidad IS NOT NULL
  GROUP BY localidad
),
shannon AS (
  SELECT 
    -SUM(proporcion * LN(proporcion)) as indice_shannon,
    LN(COUNT(*)) as max_shannon
  FROM proporciones
)
SELECT 
  ROUND(indice_shannon::numeric, 3) as indice_shannon,
  ROUND(max_shannon::numeric, 3) as shannon_maximo,
  ROUND((indice_shannon / max_shannon)::numeric, 3) as equitabilidad,
  CASE 
    WHEN indice_shannon / max_shannon > 0.85 THEN '🟢 Distribución muy equitativa'
    WHEN indice_shannon / max_shannon > 0.70 THEN '🟡 Distribución moderadamente equitativa'
    ELSE '🔴 Distribución concentrada'
  END as interpretacion
FROM shannon;

-- ═══════════════════════════════════════════════════════════════════════
-- 📊 ANÁLISIS 19: CONSULTORIOS CON NOMBRES SIMILARES
-- ═══════════════════════════════════════════════════════════════════════

\echo ''
\echo '📊 ANÁLISIS 19: Posibles redes o cadenas de consultorios'
\echo '─────────────────────────────────────────────────────────'

-- Identificar palabras clave comunes en nombres
WITH palabras_clave AS (
  SELECT 
    CASE 
      WHEN nombre ILIKE '%CENTRO MEDICO%' OR nombre ILIKE '%CENTRO MÉDICO%' THEN 'Centro Médico'
      WHEN nombre ILIKE '%CLINICA%' OR nombre ILIKE '%CLÍNICA%' THEN 'Clínica'
      WHEN nombre ILIKE '%UNIDAD%' THEN 'Unidad de Servicios'
      WHEN nombre ILIKE '%FUNDACION%' OR nombre ILIKE '%FUNDACIÓN%' THEN 'Fundación'
      WHEN nombre ILIKE '%HOSPITAL%' THEN 'Hospital'
      WHEN nombre ILIKE '%INSTITUTO%' THEN 'Instituto'
      ELSE 'Otros'
    END as tipo_establecimiento,
    *
  FROM consultorios_pediatricos
)
SELECT 
  tipo_establecimiento,
  COUNT(*) as total,
  ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER(), 2) as porcentaje,
  COUNT(DISTINCT localidad) as localidades
FROM palabras_clave
GROUP BY tipo_establecimiento
ORDER BY total DESC;

-- ═══════════════════════════════════════════════════════════════════════
-- 📊 ANÁLISIS 20: ESTADÍSTICAS FINALES
-- ═══════════════════════════════════════════════════════════════════════

\echo ''
\echo '═══════════════════════════════════════════════════════════'
\echo '📊 ESTADÍSTICAS FINALES DEL ANÁLISIS'
\echo '═══════════════════════════════════════════════════════════'

SELECT 
  'Total de consultorios analizados' as indicador,
  COUNT(*)::text as valor
FROM consultorios_pediatricos
UNION ALL
SELECT 
  'Localidades con cobertura',
  COUNT(DISTINCT localidad)::text
FROM consultorios_pediatricos
WHERE localidad IS NOT NULL
UNION ALL
SELECT 
  'Localidad con más consultorios',
  localidad
FROM (
  SELECT localidad, COUNT(*) as total
  FROM consultorios_pediatricos
  WHERE localidad IS NOT NULL
  GROUP BY localidad
  ORDER BY total DESC
  LIMIT 1
) top
UNION ALL
SELECT 
  'Número de consultorios (top localidad)',
  COUNT(*)::text
FROM consultorios_pediatricos
WHERE localidad = (
  SELECT localidad
  FROM consultorios_pediatricos
  WHERE localidad IS NOT NULL
  GROUP BY localidad
  ORDER BY COUNT(*) DESC
  LIMIT 1
);

\echo ''
\echo '✅ ANÁLISIS COMPLETADO'
\echo '═══════════════════════════════════════════════════════════'
\echo ''

