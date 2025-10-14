#!/usr/bin/env node
/**
 * Script para importar datos reales de pediatria.geojson a PostgreSQL/PostGIS
 * 
 * Uso:
 *   node scripts/import_real_data.js
 * 
 * Requisitos:
 *   - PostgreSQL + PostGIS instalado y corriendo
 *   - Base de datos pediatric_clinics_db creada
 */

const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

// Configuración de la base de datos
const pool = new Pool({
    user: process.env.DB_USER || 'postgres',
    host: process.env.DB_HOST || 'localhost',
    database: process.env.DB_NAME || 'pediatric_clinics_db',
    password: process.env.DB_PASSWORD || 'postgres', // Cambiar por tu contraseña real
    port: process.env.DB_PORT || 5432,
});

// Mapeo de códigos de localidad a nombres
const LOCALIDADES = {
    1: 'Usaquén',
    2: 'Chapinero',
    3: 'Santa Fe',
    4: 'San Cristóbal',
    5: 'Usme',
    6: 'Tunjuelito',
    7: 'Bosa',
    8: 'Kennedy',
    9: 'Fontibón',
    10: 'Engativá',
    11: 'Suba',
    12: 'Barrios Unidos',
    13: 'Teusaquillo',
    14: 'Los Mártires',
    15: 'Antonio Nariño',
    16: 'Puente Aranda',
    17: 'La Candelaria',
    18: 'Rafael Uribe Uribe',
    19: 'Ciudad Bolívar'
};

async function createTable() {
    console.log('\n📋 Creando tabla consultorios_pediatricos...');

    const query = `
    -- Drop table if exists
    DROP TABLE IF EXISTS consultorios_pediatricos CASCADE;
    
    -- Create table
    CREATE TABLE consultorios_pediatricos (
      id SERIAL PRIMARY KEY,
      identificador BIGINT,
      codigo_sede VARCHAR(10),
      nombre VARCHAR(255) NOT NULL,
      servicio VARCHAR(100),
      telefono VARCHAR(100),
      direccion VARCHAR(255),
      email VARCHAR(255),
      tipo_prestador VARCHAR(100),
      clase VARCHAR(50),
      codigo_localidad INTEGER,
      localidad VARCHAR(50),
      codigo_upz INTEGER,
      geom GEOMETRY(Point, 4326) NOT NULL,
      created_at TIMESTAMP DEFAULT NOW()
    );
    
    -- Create spatial index
    CREATE INDEX idx_consultorios_geom ON consultorios_pediatricos USING GIST(geom);
    
    -- Create regular indexes
    CREATE INDEX idx_consultorios_localidad ON consultorios_pediatricos(localidad);
    CREATE INDEX idx_consultorios_clase ON consultorios_pediatricos(clase);
    CREATE INDEX idx_consultorios_codigo_loc ON consultorios_pediatricos(codigo_localidad);
  `;

    try {
        await pool.query(query);
        console.log('✅ Tabla creada exitosamente');
    } catch (error) {
        console.error('❌ Error creando tabla:', error.message);
        throw error;
    }
}

async function importData() {
    console.log('\n📥 Importando datos de pediatria.geojson...');

    // Leer archivo GeoJSON
    const filePath = path.join(__dirname, '..', 'data', 'pediatria.geojson');

    if (!fs.existsSync(filePath)) {
        throw new Error(`❌ Archivo no encontrado: ${filePath}`);
    }

    const rawData = fs.readFileSync(filePath, 'utf8');
    const geojson = JSON.parse(rawData);

    console.log(`📊 Total de registros a importar: ${geojson.features.length}`);

    let imported = 0;
    let errors = 0;

    for (const feature of geojson.features) {
        const props = feature.properties;
        const geom = feature.geometry;

        // Validar que tenga geometría
        if (!geom || geom.type !== 'Point' || !geom.coordinates) {
            console.log(`⚠️  Registro ${props.ID} sin geometría válida - Saltado`);
            errors++;
            continue;
        }

        const [lng, lat] = geom.coordinates;

        // Validar coordenadas dentro de Bogotá
        if (lat < 4.0 || lat > 5.0 || lng < -74.5 || lng > -73.5) {
            console.log(`⚠️  Registro ${props.ID} con coordenadas fuera de Bogotá - Saltado`);
            errors++;
            continue;
        }

        // Obtener nombre de localidad
        const localidad = LOCALIDADES[props.codigo_loc] || 'Desconocida';

        const query = `
      INSERT INTO consultorios_pediatricos (
        identificador,
        codigo_sede,
        nombre,
        servicio,
        telefono,
        direccion,
        email,
        tipo_prestador,
        clase,
        codigo_localidad,
        localidad,
        codigo_upz,
        geom
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, ST_SetSRID(ST_MakePoint($13, $14), 4326))
    `;

        const values = [
            props.Identifica || null,
            props['Código_de'] || null,
            props['Nombre_de_'] || 'Sin nombre',
            props.Nombre_del || 'PEDIATRÍA',
            props.Teléfono || null,
            props.Dirección || null,
            props.Correo_ele || null,
            props.Tipo_de_Pr || null,
            props.Clase_de_P || null,
            props.codigo_loc || null,
            localidad,
            props.codigo_upz || null,
            lng,
            lat
        ];

        try {
            await pool.query(query, values);
            imported++;

            if (imported % 50 === 0) {
                console.log(`   Importados: ${imported}...`);
            }
        } catch (error) {
            console.error(`❌ Error importando registro ${props.ID}:`, error.message);
            errors++;
        }
    }

    console.log('\n📊 Resumen de importación:');
    console.log(`   ✅ Exitosos: ${imported}`);
    console.log(`   ❌ Errores: ${errors}`);
    console.log(`   📈 Total: ${geojson.features.length}`);

    return imported;
}

async function validateImport() {
    console.log('\n🔍 Validando importación...');

    const queries = [
        {
            name: 'Total de registros',
            query: 'SELECT COUNT(*) as total FROM consultorios_pediatricos'
        },
        {
            name: 'Por localidad',
            query: `
        SELECT 
          localidad,
          COUNT(*) as total
        FROM consultorios_pediatricos
        GROUP BY localidad
        ORDER BY total DESC
        LIMIT 10
      `
        },
        {
            name: 'Por clase (Público/Privado)',
            query: `
        SELECT 
          clase,
          COUNT(*) as total
        FROM consultorios_pediatricos
        GROUP BY clase
        ORDER BY total DESC
      `
        },
        {
            name: 'Bounding Box (Área cubierta)',
            query: `
        SELECT 
          ST_XMin(ST_Extent(geom)) as min_lng,
          ST_YMin(ST_Extent(geom)) as min_lat,
          ST_XMax(ST_Extent(geom)) as max_lng,
          ST_YMax(ST_Extent(geom)) as max_lat
        FROM consultorios_pediatricos
      `
        }
    ];

    for (const { name, query } of queries) {
        try {
            const result = await pool.query(query);
            console.log(`\n📊 ${name}:`);
            console.table(result.rows);
        } catch (error) {
            console.error(`❌ Error en ${name}:`, error.message);
        }
    }
}

async function createAnalysisViews() {
    console.log('\n🔧 Creando vistas de análisis...');

    const views = `
    -- Vista: Consultorios por localidad con estadísticas
    CREATE OR REPLACE VIEW v_consultorios_por_localidad AS
    SELECT 
      codigo_localidad,
      localidad,
      COUNT(*) as total_consultorios,
      COUNT(CASE WHEN clase = 'Privada' THEN 1 END) as privados,
      COUNT(CASE WHEN clase = 'Pública' THEN 1 END) as publicos,
      ST_Centroid(ST_Collect(geom)) as centroide,
      ST_ConvexHull(ST_Collect(geom)) as area_cobertura
    FROM consultorios_pediatricos
    WHERE codigo_localidad IS NOT NULL
    GROUP BY codigo_localidad, localidad
    ORDER BY total_consultorios DESC;
    
    -- Vista: Densidad de consultorios (consultorios cercanos)
    CREATE OR REPLACE VIEW v_densidad_consultorios AS
    SELECT 
      c1.id,
      c1.nombre,
      c1.localidad,
      c1.geom,
      COUNT(c2.id) as consultorios_cercanos_1km,
      COUNT(c3.id) as consultorios_cercanos_2km
    FROM consultorios_pediatricos c1
    LEFT JOIN consultorios_pediatricos c2 
      ON c1.id != c2.id 
      AND ST_DWithin(c1.geom::geography, c2.geom::geography, 1000)
    LEFT JOIN consultorios_pediatricos c3 
      ON c1.id != c3.id 
      AND ST_DWithin(c1.geom::geography, c3.geom::geography, 2000)
    GROUP BY c1.id, c1.nombre, c1.localidad, c1.geom
    ORDER BY consultorios_cercanos_1km DESC;
    
    -- Vista: Clusters espaciales
    CREATE OR REPLACE VIEW v_clusters_espaciales AS
    SELECT 
      localidad,
      COUNT(*) as num_consultorios,
      ST_ClusterKMeans(geom, 10) OVER() as cluster_id,
      geom
    FROM consultorios_pediatricos
    WHERE geom IS NOT NULL;
  `;

    try {
        await pool.query(views);
        console.log('✅ Vistas de análisis creadas exitosamente');
    } catch (error) {
        console.error('❌ Error creando vistas:', error.message);
    }
}

async function main() {
    console.log('═══════════════════════════════════════════════════════');
    console.log('🏥 IMPORTACIÓN DE DATOS REALES - CONSULTORIOS PEDIÁTRICOS');
    console.log('═══════════════════════════════════════════════════════');

    try {
        // 1. Crear tabla
        await createTable();

        // 2. Importar datos
        const totalImported = await importData();

        if (totalImported === 0) {
            console.log('\n⚠️  No se importaron registros. Verifica el archivo de datos.');
            return;
        }

        // 3. Validar importación
        await validateImport();

        // 4. Crear vistas de análisis
        await createAnalysisViews();

        console.log('\n═══════════════════════════════════════════════════════');
        console.log('✅ IMPORTACIÓN COMPLETADA EXITOSAMENTE');
        console.log('═══════════════════════════════════════════════════════');
        console.log('\n📚 Próximos pasos:');
        console.log('   1. Ejecuta las consultas SQL en: scripts/sql_analysis_queries.sql');
        console.log('   2. Lee el documento: docs/SQL_ANALYSIS_GUIDE.md');
        console.log('   3. Reinicia la aplicación: npm run dev');
        console.log('\n💡 Para conectar a la BD:');
        console.log('   psql -U postgres -d pediatric_clinics_db');
        console.log('');

    } catch (error) {
        console.error('\n❌ Error en el proceso:', error.message);
        process.exit(1);
    } finally {
        await pool.end();
    }
}

// Ejecutar
if (require.main === module) {
    main();
}

module.exports = { createTable, importData, validateImport };

