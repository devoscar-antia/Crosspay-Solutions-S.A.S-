const express = require('express');
const router = express.Router();
const pool = require('../config/database');

// GET - Obtener todos los consultorios pediátricos
router.get('/', async (req, res) => {
    try {
        const { localidad, search } = req.query;

        let query = `
      SELECT 
        id,
        nombre,
        direccion,
        localidad,
        telefono,
        email,
        horario_atencion,
        servicios,
        ST_AsGeoJSON(ubicacion)::json as geometry,
        ST_X(ubicacion::geometry) as longitude,
        ST_Y(ubicacion::geometry) as latitude
      FROM pediatric_clinics
      WHERE 1=1
    `;

        const params = [];
        let paramCount = 1;

        if (localidad) {
            query += ` AND LOWER(localidad) = LOWER($${paramCount})`;
            params.push(localidad);
            paramCount++;
        }

        if (search) {
            query += ` AND (
        LOWER(nombre) LIKE LOWER($${paramCount}) OR 
        LOWER(direccion) LIKE LOWER($${paramCount}) OR
        LOWER(localidad) LIKE LOWER($${paramCount})
      )`;
            params.push(`%${search}%`);
            paramCount++;
        }

        query += ' ORDER BY nombre';

        const result = await pool.query(query, params);

        res.json({
            success: true,
            count: result.rows.length,
            data: result.rows
        });
    } catch (error) {
        console.error('Error al obtener consultorios:', error);
        res.status(500).json({
            success: false,
            error: 'Error al obtener los consultorios',
            message: error.message
        });
    }
});

// GET - Obtener consultorio por ID
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;

        const query = `
      SELECT 
        id,
        nombre,
        direccion,
        localidad,
        telefono,
        email,
        horario_atencion,
        servicios,
        ST_AsGeoJSON(ubicacion)::json as geometry,
        ST_X(ubicacion::geometry) as longitude,
        ST_Y(ubicacion::geometry) as latitude
      FROM pediatric_clinics
      WHERE id = $1
    `;

        const result = await pool.query(query, [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Consultorio no encontrado'
            });
        }

        res.json({
            success: true,
            data: result.rows[0]
        });
    } catch (error) {
        console.error('Error al obtener consultorio:', error);
        res.status(500).json({
            success: false,
            error: 'Error al obtener el consultorio',
            message: error.message
        });
    }
});

// GET - Obtener consultorios cercanos a una ubicación
router.get('/nearby/:lng/:lat', async (req, res) => {
    try {
        const { lng, lat } = req.params;
        const { radius = 2000 } = req.query; // Radio en metros, default 2km

        const query = `
      SELECT 
        id,
        nombre,
        direccion,
        localidad,
        telefono,
        email,
        horario_atencion,
        servicios,
        ST_AsGeoJSON(ubicacion)::json as geometry,
        ST_X(ubicacion::geometry) as longitude,
        ST_Y(ubicacion::geometry) as latitude,
        ST_Distance(
          geom::geography,
          ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography
        ) as distance
      FROM pediatric_clinics
      WHERE ST_DWithin(
        geom::geography,
        ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography,
        $3
      )
      ORDER BY distance
    `;

        const result = await pool.query(query, [parseFloat(lng), parseFloat(lat), parseFloat(radius)]);

        res.json({
            success: true,
            count: result.rows.length,
            data: result.rows
        });
    } catch (error) {
        console.error('Error al buscar consultorios cercanos:', error);
        res.status(500).json({
            success: false,
            error: 'Error al buscar consultorios cercanos',
            message: error.message
        });
    }
});

// GET - Obtener estadísticas por localidad
router.get('/stats/by-localidad', async (req, res) => {
    try {
        const query = `
      SELECT 
        localidad,
        COUNT(*)::integer as total_consultorios,
        ST_AsGeoJSON(ST_Centroid(ST_Collect(ubicacion::geometry)))::json as centroid
      FROM pediatric_clinics
      GROUP BY localidad
      ORDER BY total_consultorios DESC
    `;

        const result = await pool.query(query);

        res.json({
            success: true,
            data: result.rows
        });
    } catch (error) {
        console.error('Error al obtener estadísticas:', error);
        res.status(500).json({
            success: false,
            error: 'Error al obtener estadísticas',
            message: error.message
        });
    }
});

// POST - Crear nuevo consultorio
router.post('/', async (req, res) => {
    try {
        const {
            nombre,
            direccion,
            telefono,
            email,
            localidad,
            servicios,
            horario_atencion,
            tipo_servicio,
            longitude,
            latitude
        } = req.body;

        // Validaciones
        if (!nombre || !direccion || !localidad) {
            return res.status(400).json({
                success: false,
                error: 'Los campos nombre, dirección y localidad son obligatorios'
            });
        }

        if (!longitude || !latitude) {
            return res.status(400).json({
                success: false,
                error: 'Las coordenadas (longitude, latitude) son obligatorias'
            });
        }

        const query = `
      INSERT INTO pediatric_clinics (
        nombre, direccion, telefono, email, localidad,
        servicios, horario_atencion, tipo_servicio,
        ubicacion, created_at
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8,
        ST_SetSRID(ST_MakePoint($9, $10), 4326),
        NOW()
      )
      RETURNING 
        id,
        nombre,
        direccion,
        telefono,
        email,
        localidad,
        servicios,
        horario_atencion,
        tipo_servicio,
        ST_X(ubicacion::geometry) as longitude,
        ST_Y(ubicacion::geometry) as latitude,
        ST_AsGeoJSON(ubicacion)::json as geometry,
        created_at
    `;

        const values = [
            nombre,
            direccion,
            telefono || null,
            email || null,
            localidad,
            servicios || ['Pediatría'],
            horario_atencion || null,
            tipo_servicio || 'Pediatría',
            parseFloat(longitude),
            parseFloat(latitude)
        ];

        const result = await pool.query(query, values);

        res.status(201).json({
            success: true,
            message: 'Consultorio creado exitosamente',
            data: result.rows[0]
        });
    } catch (error) {
        console.error('Error al crear consultorio:', error);
        res.status(500).json({
            success: false,
            error: 'Error al crear el consultorio',
            message: error.message
        });
    }
});

// PUT - Actualizar consultorio existente
router.put('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const {
            nombre,
            direccion,
            telefono,
            email,
            localidad,
            servicios,
            horario_atencion,
            tipo_servicio,
            longitude,
            latitude
        } = req.body;

        // Verificar si el consultorio existe
        const checkQuery = 'SELECT id FROM pediatric_clinics WHERE id = $1';
        const checkResult = await pool.query(checkQuery, [id]);

        if (checkResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Consultorio no encontrado'
            });
        }

        // Construir query dinámicamente
        const updates = [];
        const values = [];
        let paramCount = 1;

        if (nombre !== undefined) {
            updates.push(`nombre = $${paramCount++}`);
            values.push(nombre);
        }
        if (direccion !== undefined) {
            updates.push(`direccion = $${paramCount++}`);
            values.push(direccion);
        }
        if (telefono !== undefined) {
            updates.push(`telefono = $${paramCount++}`);
            values.push(telefono);
        }
        if (email !== undefined) {
            updates.push(`email = $${paramCount++}`);
            values.push(email);
        }
        if (localidad !== undefined) {
            updates.push(`localidad = $${paramCount++}`);
            values.push(localidad);
        }
        if (servicios !== undefined) {
            updates.push(`servicios = $${paramCount++}`);
            values.push(servicios);
        }
        if (horario_atencion !== undefined) {
            updates.push(`horario_atencion = $${paramCount++}`);
            values.push(horario_atencion);
        }
        if (tipo_servicio !== undefined) {
            updates.push(`tipo_servicio = $${paramCount++}`);
            values.push(tipo_servicio);
        }
        if (longitude !== undefined && latitude !== undefined) {
            updates.push(`ubicacion = ST_SetSRID(ST_MakePoint($${paramCount++}, $${paramCount++}), 4326)`);
            values.push(parseFloat(longitude), parseFloat(latitude));
        }

        if (updates.length === 0) {
            return res.status(400).json({
                success: false,
                error: 'No se proporcionaron campos para actualizar'
            });
        }

        updates.push(`updated_at = NOW()`);
        values.push(id);

        const query = `
      UPDATE pediatric_clinics
      SET ${updates.join(', ')}
      WHERE id = $${paramCount}
      RETURNING 
        id,
        nombre,
        direccion,
        telefono,
        email,
        localidad,
        servicios,
        horario_atencion,
        tipo_servicio,
        ST_X(ubicacion::geometry) as longitude,
        ST_Y(ubicacion::geometry) as latitude,
        ST_AsGeoJSON(ubicacion)::json as geometry,
        updated_at
    `;

        const result = await pool.query(query, values);

        res.json({
            success: true,
            message: 'Consultorio actualizado exitosamente',
            data: result.rows[0]
        });
    } catch (error) {
        console.error('Error al actualizar consultorio:', error);
        res.status(500).json({
            success: false,
            error: 'Error al actualizar el consultorio',
            message: error.message
        });
    }
});

// DELETE - Eliminar consultorio
router.delete('/:id', async (req, res) => {
    try {
        const { id } = req.params;

        const query = `
      DELETE FROM pediatric_clinics
      WHERE id = $1
      RETURNING id, nombre
    `;

        const result = await pool.query(query, [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Consultorio no encontrado'
            });
        }

        res.json({
            success: true,
            message: 'Consultorio eliminado exitosamente',
            data: result.rows[0]
        });
    } catch (error) {
        console.error('Error al eliminar consultorio:', error);
        res.status(500).json({
            success: false,
            error: 'Error al eliminar el consultorio',
            message: error.message
        });
    }
});

module.exports = router;

