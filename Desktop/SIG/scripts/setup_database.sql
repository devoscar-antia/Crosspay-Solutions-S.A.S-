-- Script para configurar la base de datos PostgreSQL
-- Ejecutar en pgAdmin o terminal de PostgreSQL

-- 1. Crear la base de datos
CREATE DATABASE pediatric_clinics_db;

-- 2. Conectar a la base de datos
\c pediatric_clinics_db;

-- 3. Habilitar extensión PostGIS
CREATE EXTENSION IF NOT EXISTS postgis;

-- 4. Crear tabla de consultorios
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

-- 5. Crear índices para optimizar consultas
CREATE INDEX IF NOT EXISTS idx_clinics_ubicacion ON pediatric_clinics USING GIST (ubicacion);
CREATE INDEX IF NOT EXISTS idx_clinics_localidad ON pediatric_clinics (localidad);
CREATE INDEX IF NOT EXISTS idx_clinics_nombre ON pediatric_clinics (nombre);

-- 6. Crear tabla de reseñas (opcional)
CREATE TABLE IF NOT EXISTS reviews (
    id SERIAL PRIMARY KEY,
    clinic_id INTEGER REFERENCES pediatric_clinics(id) ON DELETE CASCADE,
    rating INTEGER CHECK (rating >= 1 AND rating <= 5),
    comment TEXT,
    user_name VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 7. Crear índice para reseñas
CREATE INDEX IF NOT EXISTS idx_reviews_clinic_id ON reviews (clinic_id);

-- Mensaje de confirmación
SELECT 'Base de datos configurada correctamente' as status;
