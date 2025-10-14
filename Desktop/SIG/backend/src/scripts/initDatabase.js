const pool = require('../config/database');

async function initDatabase() {
    const client = await pool.connect();

    try {
        console.log('🔧 Iniciando configuración de la base de datos...\n');

        // Habilitar PostGIS
        console.log('1. Habilitando extensión PostGIS...');
        await client.query('CREATE EXTENSION IF NOT EXISTS postgis;');
        console.log('   ✓ PostGIS habilitado\n');

        // Crear tabla de consultorios pediátricos
        console.log('2. Creando tabla de consultorios_pediatricos...');
        await client.query(`
      DROP TABLE IF EXISTS consultorios_pediatricos CASCADE;
      
      CREATE TABLE consultorios_pediatricos (
        id SERIAL PRIMARY KEY,
        nombre VARCHAR(255) NOT NULL,
        direccion VARCHAR(500) NOT NULL,
        localidad VARCHAR(100) NOT NULL,
        telefono VARCHAR(50),
        email VARCHAR(100),
        horario TEXT,
        servicios TEXT[],
        geom GEOMETRY(Point, 4326) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
        console.log('   ✓ Tabla creada\n');

        // Crear índice espacial
        console.log('3. Creando índices...');
        await client.query(`
      CREATE INDEX idx_consultorios_geom 
      ON consultorios_pediatricos 
      USING GIST(geom);
      
      CREATE INDEX idx_consultorios_localidad 
      ON consultorios_pediatricos(localidad);
    `);
        console.log('   ✓ Índices creados\n');

        console.log('✅ Base de datos configurada exitosamente!\n');
        console.log('📝 Ahora puedes ejecutar "npm run seed-data" para cargar datos de ejemplo.\n');

    } catch (error) {
        console.error('❌ Error al configurar la base de datos:', error.message);
        throw error;
    } finally {
        client.release();
        await pool.end();
    }
}

// Ejecutar si se llama directamente
if (require.main === module) {
    initDatabase()
        .then(() => process.exit(0))
        .catch(err => {
            console.error(err);
            process.exit(1);
        });
}

module.exports = initDatabase;

