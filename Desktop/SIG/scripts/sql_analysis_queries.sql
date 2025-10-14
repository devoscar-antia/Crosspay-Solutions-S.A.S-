-- ═══════════════════════════════════════════════════════════════════════
-- 📊 CONSULTAS SQL - ANÁLISIS DE CONSULTORIOS PEDIÁTRICOS EN BOGOTÁ
-- ═══════════════════════════════════════════════════════════════════════
-- 
-- Archivo: sql_analysis_queries.sql
-- Propósito: Consultas SQL para análisis geográfico de la prueba técnica
-- Base de Datos: PostgreSQL 14+ con PostGIS 3.x
-- 
-- Uso:
--   psql -U postgres -d pediatric_clinics_db -f scripts/sql_analysis_queries.sql
-- ═══════════════════════════════════════════════════════════════════════

\echo '═══════════════════════════════════════════════════════════'
\echo '📊 ANÁLISIS DE CONSULTORIOS PEDIÁTRICOS - BOGOTÁ'
\echo '═══════════════════════════════════════════════════════════'
\echo ''

-- ═══════════════════════════════════════════════════════════════════════
-- 1️⃣ ESTADÍSTICAS BÁSICAS
-- ═══════════════════════════════════════════════════════════════════════

\echo '1. ESTADÍSTICAS GENERALES'
\echo '─────────────────────────────────────────────────────────'

-- Total de consultorios
SELECT 
  '📊 Total de consultorios' as estadistica,
  COUNT(*) as valor
FROM consultorios_pediatricos;

-- Por clase (Público/Privado)
\echo ''
\echo 'Distribución Público vs Privado:'
SELECT 
  clase,
  COUNT(*) as total,
  ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER(), 2) as porcentaje
FROM consultorios_pediatricos
GROUP BY clase
ORDER BY total DESC;

-- ═══════════════════════════════════════════════════════════════════════
-- 2️⃣ CONCENTRACIONES DE CONSULTORIOS POR LOCALIDAD
-- ═══════════════════════════════════════════════════════════════════════

\echo ''
\echo '2. MAYORES CONCENTRACIONES POR LOCALIDAD'
\echo '─────────────────────────────────────────────────────────'

SELECT 
  ROW_NUMBER() OVER (ORDER BY COUNT(*) DESC) as ranking,
  localidad,
  COUNT(*) as total_consultorios,
  COUNT(CASE WHEN clase = 'Privada' THEN 1 END) as privados,
  COUNT(CASE WHEN clase = 'Pública' THEN 1 END) as publicos,
  ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM consultorios_pediatricos), 2) as porcentaje_total,
  ST_AsText(ST_Centroid(ST_Collect(geom))) as centroide_area
FROM consultorios_pediatricos
WHERE localidad IS NOT NULL
GROUP BY localidad
ORDER BY total_consultorios DESC;

-- ═══════════════════════════════════════════════════════════════════════
-- 3️⃣ ANÁLISIS DE CONCENTRACIÓN ESPACIAL
-- ═══════════════════════════════════════════════════════════════════════

\echo ''
\echo '3. DENSIDAD ESPACIAL - Consultorios con más vecinos cercanos'
\echo '─────────────────────────────────────────────────────────'

-- Consultorios con más consultorios cercanos (1km radio)
SELECT 
  c1.id,
  c1.nombre,
  c1.localidad,
  c1.direccion,
  COUNT(c2.id) as consultorios_1km_radio,
  ROUND(ST_X(c1.geom)::numeric, 6) as longitud,
  ROUND(ST_Y(c1.geom)::numeric, 6) as latitud
FROM consultorios_pediatricos c1
LEFT JOIN consultorios_pediatricos c2 
  ON c1.id != c2.id 
  AND ST_DWithin(c1.geom::geography, c2.geom::geography, 1000)
GROUP BY c1.id, c1.nombre, c1.localidad, c1.direccion, c1.geom
ORDER BY consultorios_1km_radio DESC
LIMIT 20;

-- ═══════════════════════════════════════════════════════════════════════
-- 4️⃣ ANÁLISIS DE DISTANCIAS
-- ═══════════════════════════════════════════════════════════════════════

\echo ''
\echo '4. ANÁLISIS DE DISTANCIAS'
\echo '─────────────────────────────────────────────────────────'

-- Distancia promedio al consultorio más cercano por localidad
WITH nearest_distances AS (
  SELECT 
    c1.id,
    c1.localidad,
    MIN(ST_Distance(c1.geom::geography, c2.geom::geography)) as distancia_mas_cercano
  FROM consultorios_pediatricos c1
  CROSS JOIN consultorios_pediatricos c2
  WHERE c1.id != c2.id
  GROUP BY c1.id, c1.localidad
)
SELECT 
  localidad,
  COUNT(*) as num_consultorios,
  ROUND(AVG(distancia_mas_cercano)::numeric, 2) as distancia_promedio_metros,
  ROUND(MIN(distancia_mas_cercano)::numeric, 2) as distancia_minima,
  ROUND(MAX(distancia_mas_cercano)::numeric, 2) as distancia_maxima
FROM nearest_distances
WHERE localidad IS NOT NULL
GROUP BY localidad
ORDER BY distancia_promedio_metros DESC;

-- ═══════════════════════════════════════════════════════════════════════
-- 5️⃣ CONSULTORIOS AISLADOS
-- ═══════════════════════════════════════════════════════════════════════

\echo ''
\echo '5. CONSULTORIOS AISLADOS (>2km del más cercano)'
\echo '─────────────────────────────────────────────────────────'

WITH nearest_distances AS (
  SELECT 
    c1.id,
    c1.nombre,
    c1.localidad,
    c1.direccion,
    MIN(ST_Distance(c1.geom::geography, c2.geom::geography)) as distancia_mas_cercano,
    c1.geom
  FROM consultorios_pediatricos c1
  CROSS JOIN consultorios_pediatricos c2
  WHERE c1.id != c2.id
  GROUP BY c1.id, c1.nombre, c1.localidad, c1.direccion, c1.geom
)
SELECT 
  nombre,
  localidad,
  direccion,
  ROUND(distancia_mas_cercano::numeric, 2) as distancia_metros,
  ROUND(ST_X(geom)::numeric, 6) as longitud,
  ROUND(ST_Y(geom)::numeric, 6) as latitud
FROM nearest_distances
WHERE distancia_mas_cercano > 2000
ORDER BY distancia_mas_cercano DESC;

-- ═══════════════════════════════════════════════════════════════════════
-- 6️⃣ ANÁLISIS DE COBERTURA POR ÁREA
-- ═══════════════════════════════════════════════════════════════════════

\echo ''
\echo '6. ÁREA DE COBERTURA CON BUFFERS'
\echo '─────────────────────────────────────────────────────────'

-- Área total cubierta con buffer de 500m
WITH buffers AS (
  SELECT ST_Union(ST_Buffer(geom::geography, 500)::geometry) as area_union
  FROM consultorios_pediatricos
)
SELECT 
  '500 metros' as radio_buffer,
  ROUND((ST_Area(area_union::geography) / 1000000)::numeric, 2) as area_km2,
  COUNT(*) as num_consultorios
FROM buffers, consultorios_pediatricos
GROUP BY area_union;

-- Área cubierta con buffer de 1000m
WITH buffers AS (
  SELECT ST_Union(ST_Buffer(geom::geography, 1000)::geometry) as area_union
  FROM consultorios_pediatricos
)
SELECT 
  '1000 metros' as radio_buffer,
  ROUND((ST_Area(area_union::geography) / 1000000)::numeric, 2) as area_km2,
  COUNT(*) as num_consultorios
FROM buffers, consultorios_pediatricos
GROUP BY area_union;

-- ═══════════════════════════════════════════════════════════════════════
-- 7️⃣ CLUSTERING ESPACIAL (K-Means)
-- ═══════════════════════════════════════════════════════════════════════

\echo ''
\echo '7. CLUSTERS ESPACIALES (10 grupos)'
\echo '─────────────────────────────────────────────────────────'

-- Identificar 10 clusters usando K-Means
WITH clusters AS (
  SELECT 
    localidad,
    ST_ClusterKMeans(geom, 10) OVER() as cluster_id,
    geom
  FROM consultorios_pediatricos
)
SELECT 
  cluster_id,
  COUNT(*) as num_consultorios,
  STRING_AGG(DISTINCT localidad, ', ') as localidades,
  ST_AsText(ST_Centroid(ST_Collect(geom))) as centroide_cluster
FROM clusters
GROUP BY cluster_id
ORDER BY num_consultorios DESC;

-- ═══════════════════════════════════════════════════════════════════════
-- 8️⃣ HOTSPOTS - ÁREAS DE ALTA DENSIDAD
-- ═══════════════════════════════════════════════════════════════════════

\echo ''
\echo '8. HOTSPOTS - Áreas de mayor concentración'
\echo '─────────────────────────────────────────────────────────'

-- Identificar áreas con más de 5 consultorios en 1km
SELECT 
  c1.id,
  c1.nombre,
  c1.localidad,
  c1.direccion,
  COUNT(c2.id) as consultorios_en_1km,
  ROUND(ST_X(c1.geom)::numeric, 6) as longitud,
  ROUND(ST_Y(c1.geom)::numeric, 6) as latitud
FROM consultorios_pediatricos c1
LEFT JOIN consultorios_pediatricos c2 
  ON c1.id != c2.id 
  AND ST_DWithin(c1.geom::geography, c2.geom::geography, 1000)
GROUP BY c1.id, c1.nombre, c1.localidad, c1.direccion, c1.geom
HAVING COUNT(c2.id) >= 5
ORDER BY consultorios_en_1km DESC;

-- ═══════════════════════════════════════════════════════════════════════
-- 9️⃣ ANÁLISIS COMPARATIVO: NORTE VS SUR
-- ═══════════════════════════════════════════════════════════════════════

\echo ''
\echo '9. COMPARACIÓN GEOGRÁFICA: NORTE vs SUR vs CENTRO'
\echo '─────────────────────────────────────────────────────────'

-- Dividir Bogotá en 3 zonas por latitud
WITH zonas AS (
  SELECT 
    *,
    CASE 
      WHEN ST_Y(geom) > 4.70 THEN 'Norte'
      WHEN ST_Y(geom) < 4.60 THEN 'Sur'
      ELSE 'Centro'
    END as zona
  FROM consultorios_pediatricos
)
SELECT 
  zona,
  COUNT(*) as total_consultorios,
  COUNT(CASE WHEN clase = 'Privada' THEN 1 END) as privados,
  COUNT(CASE WHEN clase = 'Pública' THEN 1 END) as publicos,
  ROUND(AVG(ST_Y(geom))::numeric, 6) as latitud_promedio,
  ROUND(AVG(ST_X(geom))::numeric, 6) as longitud_promedio
FROM zonas
GROUP BY zona
ORDER BY 
  CASE zona 
    WHEN 'Norte' THEN 1 
    WHEN 'Centro' THEN 2 
    WHEN 'Sur' THEN 3 
  END;

-- ═══════════════════════════════════════════════════════════════════════
-- 🔟 ANÁLISIS POR CÓDIGO UPZ (Unidades de Planeamiento Zonal)
-- ═══════════════════════════════════════════════════════════════════════

\echo ''
\echo '10. TOP 15 UPZ CON MÁS CONSULTORIOS'
\echo '─────────────────────────────────────────────────────────'

SELECT 
  codigo_upz,
  localidad,
  COUNT(*) as total_consultorios,
  COUNT(CASE WHEN clase = 'Privada' THEN 1 END) as privados,
  COUNT(CASE WHEN clase = 'Pública' THEN 1 END) as publicos
FROM consultorios_pediatricos
WHERE codigo_upz IS NOT NULL
GROUP BY codigo_upz, localidad
ORDER BY total_consultorios DESC
LIMIT 15;

-- ═══════════════════════════════════════════════════════════════════════
-- 1️⃣1️⃣ RELACIÓN CON TIPO DE PRESTADOR
-- ═══════════════════════════════════════════════════════════════════════

\echo ''
\echo '11. DISTRIBUCIÓN POR TIPO DE PRESTADOR'
\echo '─────────────────────────────────────────────────────────'

SELECT 
  tipo_prestador,
  COUNT(*) as total,
  ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER(), 2) as porcentaje
FROM consultorios_pediatricos
WHERE tipo_prestador IS NOT NULL
GROUP BY tipo_prestador
ORDER BY total DESC;

-- ═══════════════════════════════════════════════════════════════════════
-- 1️⃣2️⃣ GRID DE DENSIDAD (Cuadrícula 0.01° x 0.01°)
-- ═══════════════════════════════════════════════════════════════════════

\echo ''
\echo '12. GRID DE DENSIDAD - Celdas con más consultorios'
\echo '─────────────────────────────────────────────────────────'

-- Crear grid y contar consultorios por celda
WITH grid AS (
  SELECT 
    FLOOR(ST_X(geom) / 0.01) * 0.01 as grid_lng,
    FLOOR(ST_Y(geom) / 0.01) * 0.01 as grid_lat,
    COUNT(*) as consultorios_en_celda,
    STRING_AGG(DISTINCT localidad, ', ') as localidades
  FROM consultorios_pediatricos
  GROUP BY FLOOR(ST_X(geom) / 0.01), FLOOR(ST_Y(geom) / 0.01)
)
SELECT 
  ROW_NUMBER() OVER (ORDER BY consultorios_en_celda DESC) as ranking,
  consultorios_en_celda,
  localidades,
  ROUND(grid_lng::numeric, 4) as longitud_base,
  ROUND(grid_lat::numeric, 4) as latitud_base
FROM grid
ORDER BY consultorios_en_celda DESC
LIMIT 15;

-- ═══════════════════════════════════════════════════════════════════════
-- 1️⃣3️⃣ ANÁLISIS DE DUPLICADOS POR UBICACIÓN
-- ═══════════════════════════════════════════════════════════════════════

\echo ''
\echo '13. CONSULTORIOS EN LA MISMA UBICACIÓN'
\echo '─────────────────────────────────────────────────────────'

-- Identificar ubicaciones con múltiples consultorios (mismo edificio)
WITH ubicaciones AS (
  SELECT 
    ST_X(geom) as lng,
    ST_Y(geom) as lat,
    direccion,
    COUNT(*) as num_consultorios,
    STRING_AGG(nombre, ' | ') as consultorios
  FROM consultorios_pediatricos
  GROUP BY ST_X(geom), ST_Y(geom), direccion
  HAVING COUNT(*) > 1
)
SELECT 
  num_consultorios as consultorios_misma_ubicacion,
  direccion,
  ROUND(lng::numeric, 6) as longitud,
  ROUND(lat::numeric, 6) as latitud,
  consultorios as nombres
FROM ubicaciones
ORDER BY num_consultorios DESC
LIMIT 20;

-- ═══════════════════════════════════════════════════════════════════════
-- 1️⃣4️⃣ MATRIZ DE DISTANCIAS ENTRE LOCALIDADES
-- ═══════════════════════════════════════════════════════════════════════

\echo ''
\echo '14. DISTANCIA PROMEDIO ENTRE CENTROIDES DE LOCALIDADES'
\echo '─────────────────────────────────────────────────────────'

-- Calcular centroides de cada localidad
WITH centroides AS (
  SELECT 
    localidad,
    ST_Centroid(ST_Collect(geom))::geography as centroide
  FROM consultorios_pediatricos
  WHERE localidad IS NOT NULL
  GROUP BY localidad
)
SELECT 
  c1.localidad as localidad_origen,
  c2.localidad as localidad_destino,
  ROUND(ST_Distance(c1.centroide, c2.centroide)::numeric / 1000, 2) as distancia_km
FROM centroides c1
CROSS JOIN centroides c2
WHERE c1.localidad < c2.localidad  -- Evitar duplicados
ORDER BY distancia_km
LIMIT 20;

-- ═══════════════════════════════════════════════════════════════════════
-- 1️⃣5️⃣ CONSULTORIOS EN EL CENTRO DE BOGOTÁ
-- ═══════════════════════════════════════════════════════════════════════

\echo ''
\echo '15. CONSULTORIOS EN EL CENTRO DE BOGOTÁ'
\echo '─────────────────────────────────────────────────────────'

-- Centro aproximado: 4.65, -74.08
WITH centro AS (
  SELECT ST_SetSRID(ST_MakePoint(-74.08, 4.65), 4326)::geography as punto_centro
)
SELECT 
  nombre,
  localidad,
  direccion,
  ROUND(ST_Distance(geom::geography, centro.punto_centro)::numeric / 1000, 2) as distancia_centro_km
FROM consultorios_pediatricos, centro
ORDER BY distancia_centro_km
LIMIT 20;

-- ═══════════════════════════════════════════════════════════════════════
-- 1️⃣6️⃣ ANÁLISIS DE CONECTIVIDAD (Pares cercanos)
-- ═══════════════════════════════════════════════════════════════════════

\echo ''
\echo '16. PARES DE CONSULTORIOS MÁS CERCANOS'
\echo '─────────────────────────────────────────────────────────'

-- Encontrar los pares de consultorios más próximos
WITH pares AS (
  SELECT DISTINCT ON (LEAST(c1.id, c2.id), GREATEST(c1.id, c2.id))
    c1.id as id1,
    c1.nombre as nombre1,
    c1.localidad as localidad1,
    c2.id as id2,
    c2.nombre as nombre2,
    c2.localidad as localidad2,
    ST_Distance(c1.geom::geography, c2.geom::geography) as distancia
  FROM consultorios_pediatricos c1
  CROSS JOIN consultorios_pediatricos c2
  WHERE c1.id < c2.id  -- Evitar duplicados y auto-match
)
SELECT 
  nombre1,
  localidad1,
  nombre2,
  localidad2,
  ROUND(distancia::numeric, 2) as distancia_metros
FROM pares
ORDER BY distancia
LIMIT 20;

-- ═══════════════════════════════════════════════════════════════════════
-- 1️⃣7️⃣ ANÁLISIS ESPACIAL AVANZADO: ENVOLVENTE CONVEXA
-- ═══════════════════════════════════════════════════════════════════════

\echo ''
\echo '17. ÁREA DE COBERTURA POR LOCALIDAD (Convex Hull)'
\echo '─────────────────────────────────────────────────────────'

-- Calcular envolvente convexa y área cubierta por localidad
SELECT 
  localidad,
  COUNT(*) as num_consultorios,
  ROUND((ST_Area(ST_ConvexHull(ST_Collect(geom))::geography) / 1000000)::numeric, 2) as area_km2,
  ROUND((ST_Perimeter(ST_ConvexHull(ST_Collect(geom))::geography) / 1000)::numeric, 2) as perimetro_km
FROM consultorios_pediatricos
WHERE localidad IS NOT NULL
GROUP BY localidad
HAVING COUNT(*) >= 3  -- Solo localidades con 3+ consultorios
ORDER BY area_km2 DESC;

-- ═══════════════════════════════════════════════════════════════════════
-- 1️⃣8️⃣ ÍNDICE DE CONCENTRACIÓN DE GINI ESPACIAL
-- ═══════════════════════════════════════════════════════════════════════

\echo ''
\echo '18. ÍNDICE DE DISTRIBUCIÓN ESPACIAL'
\echo '─────────────────────────────────────────────────────────'

-- Calcular varianza en la distribución por localidad
WITH stats AS (
  SELECT 
    localidad,
    COUNT(*) as total,
    AVG(COUNT(*)) OVER() as promedio_global,
    STDDEV(COUNT(*)) OVER() as desviacion_estandar
  FROM consultorios_pediatricos
  WHERE localidad IS NOT NULL
  GROUP BY localidad
)
SELECT 
  'Promedio por localidad' as metrica,
  ROUND(promedio_global::numeric, 2) as valor
FROM stats
LIMIT 1
UNION ALL
SELECT 
  'Desviación estándar' as metrica,
  ROUND(desviacion_estandar::numeric, 2) as valor
FROM stats
LIMIT 1
UNION ALL
SELECT 
  'Coeficiente de variación (%)' as metrica,
  ROUND((desviacion_estandar / promedio_global * 100)::numeric, 2) as valor
FROM stats
LIMIT 1;

-- ═══════════════════════════════════════════════════════════════════════
-- 1️⃣9️⃣ ANÁLISIS DE ACCESIBILIDAD
-- ═══════════════════════════════════════════════════════════════════════

\echo ''
\echo '19. ACCESIBILIDAD - Cobertura por radio'
\echo '─────────────────────────────────────────────────────────'

-- Contar cuántos consultorios están accesibles desde cada punto
-- (Simulación con grid de 0.02° x 0.02°)
WITH grid_points AS (
  SELECT 
    generate_series(-74.20, -74.00, 0.02) as lng,
    generate_series(4.50, 4.80, 0.02) as lat
),
grid_coverage AS (
  SELECT 
    g.lng,
    g.lat,
    COUNT(c.id) as consultorios_en_2km
  FROM grid_points g
  CROSS JOIN LATERAL (
    SELECT id 
    FROM consultorios_pediatricos c
    WHERE ST_DWithin(
      ST_SetSRID(ST_MakePoint(g.lng, g.lat), 4326)::geography,
      c.geom::geography,
      2000
    )
  ) c
  GROUP BY g.lng, g.lat
)
SELECT 
  CASE 
    WHEN consultorios_en_2km = 0 THEN 'Sin cobertura'
    WHEN consultorios_en_2km BETWEEN 1 AND 2 THEN 'Cobertura baja (1-2)'
    WHEN consultorios_en_2km BETWEEN 3 AND 5 THEN 'Cobertura media (3-5)'
    ELSE 'Cobertura alta (6+)'
  END as nivel_cobertura,
  COUNT(*) as num_puntos,
  ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER(), 2) as porcentaje
FROM grid_coverage
GROUP BY 
  CASE 
    WHEN consultorios_en_2km = 0 THEN 'Sin cobertura'
    WHEN consultorios_en_2km BETWEEN 1 AND 2 THEN 'Cobertura baja (1-2)'
    WHEN consultorios_en_2km BETWEEN 3 AND 5 THEN 'Cobertura media (3-5)'
    ELSE 'Cobertura alta (6+)'
  END
ORDER BY 
  CASE nivel_cobertura
    WHEN 'Sin cobertura' THEN 4
    WHEN 'Cobertura baja (1-2)' THEN 3
    WHEN 'Cobertura media (3-5)' THEN 2
    ELSE 1
  END;

-- ═══════════════════════════════════════════════════════════════════════
-- 2️⃣0️⃣ CONSULTORIOS POR PROVEEDOR/INSTITUCIÓN
-- ═══════════════════════════════════════════════════════════════════════

\echo ''
\echo '20. INSTITUCIONES CON MÁS SEDES'
\echo '─────────────────────────────────────────────────────────'

-- Extraer institución principal del nombre (simplificado)
WITH instituciones AS (
  SELECT 
    CASE 
      WHEN nombre ILIKE '%CAFAM%' THEN 'CAFAM'
      WHEN nombre ILIKE '%COMPENSAR%' THEN 'COMPENSAR'
      WHEN nombre ILIKE '%COLSUBSIDIO%' THEN 'COLSUBSIDIO'
      WHEN nombre ILIKE '%SANITAS%' THEN 'SANITAS'
      WHEN nombre ILIKE '%COLSANITAS%' THEN 'COLSANITAS'
      WHEN nombre ILIKE '%SURA%' THEN 'SURA'
      WHEN nombre ILIKE '%COLMEDICA%' THEN 'COLMEDICA'
      WHEN nombre ILIKE '%VIRREY SOLIS%' THEN 'VIRREY SOLIS'
      WHEN nombre ILIKE '%VIVA 1%' THEN 'VIVA 1A'
      WHEN nombre ILIKE '%SERVIMED%' THEN 'SERVIMED'
      WHEN nombre ILIKE '%BIENESTAR%' THEN 'BIENESTAR IPS'
      WHEN nombre ILIKE '%IPS DE TODOS%' THEN 'IPS DE TODOS'
      WHEN nombre ILIKE '%SUBRED%' OR nombre ILIKE '%UNIDAD DE SERVICIOS%' THEN 'SUBRED PÚBLICA'
      ELSE 'OTRAS'
    END as institucion,
    *
  FROM consultorios_pediatricos
)
SELECT 
  institucion,
  COUNT(*) as num_sedes,
  COUNT(DISTINCT localidad) as localidades_presentes,
  STRING_AGG(DISTINCT clase, ', ') as tipo
FROM instituciones
GROUP BY institucion
ORDER BY num_sedes DESC
LIMIT 20;

-- ═══════════════════════════════════════════════════════════════════════
-- 2️⃣1️⃣ EXPORTAR RESULTADOS PARA ANÁLISIS
-- ═══════════════════════════════════════════════════════════════════════

\echo ''
\echo '21. EXPORTANDO DATOS PARA ANÁLISIS...'
\echo '─────────────────────────────────────────────────────────'

-- Exportar resumen por localidad como JSON
\o /tmp/analisis_por_localidad.json
SELECT json_agg(row_to_json(t)) 
FROM (
  SELECT 
    localidad,
    COUNT(*) as total_consultorios,
    COUNT(CASE WHEN clase = 'Privada' THEN 1 END) as privados,
    COUNT(CASE WHEN clase = 'Pública' THEN 1 END) as publicos,
    ST_AsGeoJSON(ST_Centroid(ST_Collect(geom)))::json as centroide
  FROM consultorios_pediatricos
  WHERE localidad IS NOT NULL
  GROUP BY localidad
) t;
\o

\echo '✅ Datos exportados a /tmp/analisis_por_localidad.json'

-- ═══════════════════════════════════════════════════════════════════════
-- 2️⃣2️⃣ RESUMEN FINAL
-- ═══════════════════════════════════════════════════════════════════════

\echo ''
\echo '═══════════════════════════════════════════════════════════'
\echo '📊 RESUMEN EJECUTIVO'
\echo '═══════════════════════════════════════════════════════════'

SELECT 
  '📍 Total consultorios' as metrica,
  COUNT(*)::text as valor
FROM consultorios_pediatricos
UNION ALL
SELECT 
  '🏢 Localidades cubiertas',
  COUNT(DISTINCT localidad)::text
FROM consultorios_pediatricos
WHERE localidad IS NOT NULL
UNION ALL
SELECT 
  '🏥 Consultorios privados',
  COUNT(*)::text
FROM consultorios_pediatricos
WHERE clase = 'Privada'
UNION ALL
SELECT 
  '🏛️  Consultorios públicos',
  COUNT(*)::text
FROM consultorios_pediatricos
WHERE clase = 'Pública'
UNION ALL
SELECT 
  '📏 Distancia promedio entre consultorios (km)',
  ROUND(AVG(distancia)::numeric / 1000, 2)::text
FROM (
  SELECT DISTINCT ON (c1.id)
    c1.id,
    ST_Distance(c1.geom::geography, c2.geom::geography) as distancia
  FROM consultorios_pediatricos c1
  CROSS JOIN consultorios_pediatricos c2
  WHERE c1.id != c2.id
  ORDER BY c1.id, distancia
) distances;

\echo ''
\echo '✅ ANÁLISIS COMPLETADO'
\echo ''
\echo '💡 Próximos pasos:'
\echo '   1. Revisar resultados en docs/SQL_ANALYSIS_GUIDE.md'
\echo '   2. Ejecutar análisis adicionales en scripts/advanced_spatial_queries.sql'
\echo '   3. Visualizar en QGIS'
\echo ''

