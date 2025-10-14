const { Pool } = require('pg');
const dbConfig = require('../config/database');

const pool = new Pool(dbConfig);

async function createReviewsTable() {
    const client = await pool.connect();

    try {
        console.log('📋 Creando tabla de reviews...');

        // Crear tabla de reviews
        await client.query(`
      CREATE TABLE IF NOT EXISTS reviews (
        id SERIAL PRIMARY KEY,
        clinic_id INTEGER NOT NULL REFERENCES consultorios_pediatricos(id) ON DELETE CASCADE,
        nombre_usuario VARCHAR(255) NOT NULL,
        calificacion INTEGER NOT NULL CHECK (calificacion >= 1 AND calificacion <= 5),
        comentario TEXT,
        experiencia TEXT,
        fecha_visita DATE,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);

        console.log('✅ Tabla reviews creada');

        // Crear índices
        await client.query(`
      CREATE INDEX IF NOT EXISTS idx_reviews_clinic_id ON reviews(clinic_id);
      CREATE INDEX IF NOT EXISTS idx_reviews_calificacion ON reviews(calificacion);
      CREATE INDEX IF NOT EXISTS idx_reviews_created_at ON reviews(created_at DESC);
    `);

        console.log('✅ Índices creados');

        // Añadir columnas a consultorios_pediatricos si no existen
        try {
            await client.query(`
        ALTER TABLE consultorios_pediatricos 
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW();
      `);
            console.log('✅ Columnas de timestamps añadidas a consultorios_pediatricos');
        } catch (err) {
            // Puede fallar si las columnas ya existen, está bien
            console.log('ℹ️  Columnas de timestamps ya existen');
        }

        // Verificar resultados
        const countResult = await client.query('SELECT COUNT(*) FROM reviews');
        console.log(`\n📊 Total de reviews: ${countResult.rows[0].count}`);

        console.log('\n✅ ¡Tabla de reviews lista para usar!');
    } catch (error) {
        console.error('❌ Error al crear tabla de reviews:', error);
        throw error;
    } finally {
        client.release();
        await pool.end();
    }
}

// Ejecutar
createReviewsTable()
    .then(() => {
        console.log('\n🎉 Script completado exitosamente');
        process.exit(0);
    })
    .catch((err) => {
        console.error('\n❌ Error al ejecutar script:', err);
        process.exit(1);
    });

