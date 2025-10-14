#!/usr/bin/env node
/**
 * Script completo para configurar y cargar datos
 * 
 * Uso: node scripts/setup_complete.js
 */

const { exec } = require('child_process');
const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

console.log('🚀 CONFIGURACIÓN COMPLETA DEL SISTEMA');
console.log('=====================================\n');

// Configuración de la base de datos
const pool = new Pool({
    user: process.env.DB_USER || 'postgres',
    host: process.env.DB_HOST || 'localhost',
    database: process.env.DB_NAME || 'pediatric_clinics_db',
    password: process.env.DB_PASSWORD || 'postgres',
    port: process.env.DB_PORT || 5432,
});

async function setupDatabase() {
    try {
        console.log('📋 Paso 1: Creando tabla...');
        
        const createTableSQL = `
            CREATE TABLE IF NOT EXISTS pediatric_clinics (
                id SERIAL PRIMARY KEY,
                nombre VARCHAR(255) NOT NULL,
                direccion TEXT,
                localidad VARCHAR(100),
                telefono VARCHAR(20),
                email VARCHAR(255),
                servicios TEXT[],
                horario_atencion TEXT,
                tipo_servicio VARCHAR(100),
                ubicacion GEOGRAPHY(POINT, 4326),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
            
            CREATE INDEX IF NOT EXISTS idx_clinics_ubicacion ON pediatric_clinics USING GIST (ubicacion);
            CREATE INDEX IF NOT EXISTS idx_clinics_localidad ON pediatric_clinics (localidad);
        `;
        
        await pool.query(createTableSQL);
        console.log('✅ Tabla creada correctamente\n');
        
        console.log('📊 Paso 2: Verificando datos existentes...');
        const countResult = await pool.query('SELECT COUNT(*) FROM pediatric_clinics');
        const count = parseInt(countResult.rows[0].count);
        
        if (count > 0) {
            console.log(`✅ Ya existen ${count} consultorios en la base de datos\n`);
            return true;
        }
        
        console.log('📥 Paso 3: Importando datos...');
        const importResult = await importData();
        
        if (importResult) {
            console.log('✅ Datos importados correctamente\n');
            return true;
        }
        
        return false;
        
    } catch (error) {
        console.error('❌ Error en setup:', error.message);
        return false;
    }
}

async function importData() {
    try {
        const geojsonPath = path.join(__dirname, '..', 'data', 'pediatria.geojson');
        
        if (!fs.existsSync(geojsonPath)) {
            console.error('❌ Archivo pediatria.geojson no encontrado');
            return false;
        }
        
        const geojsonData = JSON.parse(fs.readFileSync(geojsonPath, 'utf8'));
        
        const LOCALIDADES = {
            1: 'Usaquén', 2: 'Chapinero', 3: 'Santa Fe', 4: 'San Cristóbal',
            5: 'Usme', 6: 'Tunjuelito', 7: 'Bosa', 8: 'Kennedy',
            9: 'Fontibón', 10: 'Engativá', 11: 'Suba', 12: 'Barrios Unidos',
            13: 'Teusaquillo', 14: 'Los Mártires', 15: 'Antonio Nariño',
            16: 'Puente Aranda', 17: 'La Candelaria', 18: 'Rafael Uribe Uribe',
            19: 'Ciudad Bolívar'
        };
        
        let imported = 0;
        
        for (const feature of geojsonData.features) {
            const props = feature.properties;
            const coords = feature.geometry.coordinates;
            
            if (!coords || coords.length !== 2) continue;
            
            const nombre = props.NOMBRE || props.nombre || 'Consultorio sin nombre';
            const direccion = props.DIRECCION || props.direccion || '';
            const localidad = LOCALIDADES[props.LOCALIDAD] || props.localidad || 'Sin localidad';
            const telefono = props.TELEFONO || props.telefono || '';
            
            const insertSQL = `
                INSERT INTO pediatric_clinics (nombre, direccion, localidad, telefono, ubicacion)
                VALUES ($1, $2, $3, $4, ST_SetSRID(ST_MakePoint($5, $6), 4326))
            `;
            
            await pool.query(insertSQL, [nombre, direccion, localidad, telefono, coords[0], coords[1]]);
            imported++;
        }
        
        console.log(`✅ Importados ${imported} consultorios`);
        return true;
        
    } catch (error) {
        console.error('❌ Error importando datos:', error.message);
        return false;
    }
}

async function main() {
    try {
        console.log('🔍 Verificando conexión a PostgreSQL...');
        await pool.query('SELECT 1');
        console.log('✅ Conexión exitosa\n');
        
        const success = await setupDatabase();
        
        if (success) {
            console.log('🎉 CONFIGURACIÓN COMPLETADA EXITOSAMENTE');
            console.log('=====================================');
            console.log('✅ Base de datos configurada');
            console.log('✅ Datos importados');
            console.log('✅ Aplicación lista para usar');
            console.log('\n🌐 Abre: http://localhost:4200');
        } else {
            console.log('❌ Error en la configuración');
        }
        
    } catch (error) {
        console.error('❌ Error de conexión:', error.message);
        console.log('\n🔧 SOLUCIÓN:');
        console.log('1. Verifica que PostgreSQL esté corriendo');
        console.log('2. Crea la base de datos: CREATE DATABASE pediatric_clinics_db;');
        console.log('3. Ejecuta: CREATE EXTENSION postgis;');
        console.log('4. Verifica la contraseña en backend/src/config/database.js');
    } finally {
        await pool.end();
    }
}

main();
