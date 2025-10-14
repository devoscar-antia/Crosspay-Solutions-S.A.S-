const express = require('express');
const router = express.Router();
const pool = require('../config/database');

// GET - Obtener todas las reviews de un consultorio
router.get('/clinic/:clinicId', async (req, res) => {
    try {
        const { clinicId } = req.params;

        const query = `
      SELECT 
        r.id,
        r.clinic_id,
        r.reviewer_name,
        r.rating,
        r.comment,
        r.experience,
        r.fecha_visita,
        r.created_at,
        c.nombre as clinic_nombre
      FROM reviews r
      LEFT JOIN pediatric_clinics c ON r.clinic_id = c.id
      WHERE r.clinic_id = $1
      ORDER BY r.created_at DESC
    `;

        const result = await pool.query(query, [clinicId]);

        // Calcular promedio de calificaciones
        const avgQuery = `
      SELECT 
        AVG(rating) as promedio_calificacion,
        COUNT(*) as total_reviews
      FROM reviews
      WHERE clinic_id = $1
    `;

        const avgResult = await pool.query(avgQuery, [clinicId]);

        res.json({
            success: true,
            data: result.rows,
            stats: avgResult.rows[0]
        });
    } catch (error) {
        console.error('Error al obtener reviews:', error);
        res.status(500).json({
            success: false,
            error: 'Error al obtener las reviews',
            message: error.message
        });
    }
});

// GET - Obtener review por ID
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;

        const query = `
      SELECT 
        r.id,
        r.clinic_id,
        r.reviewer_name,
        r.rating,
        r.comment,
        r.experience,
        r.fecha_visita,
        r.created_at,
        c.nombre as clinic_nombre
      FROM reviews r
      LEFT JOIN pediatric_clinics c ON r.clinic_id = c.id
      WHERE r.id = $1
    `;

        const result = await pool.query(query, [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Review no encontrada'
            });
        }

        res.json({
            success: true,
            data: result.rows[0]
        });
    } catch (error) {
        console.error('Error al obtener review:', error);
        res.status(500).json({
            success: false,
            error: 'Error al obtener la review',
            message: error.message
        });
    }
});

// POST - Crear nueva review
router.post('/', async (req, res) => {
    try {
        const {
            clinic_id,
            reviewer_name,
            rating,
            comment,
            experience,
            fecha_visita
        } = req.body;

        // Validaciones
        if (!clinic_id || !reviewer_name || !rating) {
            return res.status(400).json({
                success: false,
                error: 'Los campos clinic_id, reviewer_name y rating son obligatorios'
            });
        }

        if (rating < 1 || rating > 5) {
            return res.status(400).json({
                success: false,
                error: 'La calificación debe estar entre 1 y 5'
            });
        }

        // Verificar que el consultorio existe
        const checkClinic = await pool.query(
            'SELECT id FROM pediatric_clinics WHERE id = $1',
            [clinic_id]
        );

        if (checkClinic.rows.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Consultorio no encontrado'
            });
        }

        const query = `
      INSERT INTO reviews (
        clinic_id,
        reviewer_name,
        rating,
        comment,
        experience,
        fecha_visita,
        created_at
      ) VALUES ($1, $2, $3, $4, $5, $6, NOW())
      RETURNING 
        id,
        clinic_id,
        reviewer_name,
        rating,
        comment,
        experience,
        fecha_visita,
        created_at
    `;

        const values = [
            clinic_id,
            reviewer_name,
            rating,
            comment || null,
            experience || null,
            fecha_visita || null
        ];

        const result = await pool.query(query, values);

        res.status(201).json({
            success: true,
            message: 'Review creada exitosamente',
            data: result.rows[0]
        });
    } catch (error) {
        console.error('Error al crear review:', error);
        res.status(500).json({
            success: false,
            error: 'Error al crear la review',
            message: error.message
        });
    }
});

// PUT - Actualizar review
router.put('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { rating, comment, experience, fecha_visita } = req.body;

        // Verificar si la review existe
        const checkQuery = 'SELECT id FROM reviews WHERE id = $1';
        const checkResult = await pool.query(checkQuery, [id]);

        if (checkResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Review no encontrada'
            });
        }

        const updates = [];
        const values = [];
        let paramCount = 1;

        if (rating !== undefined) {
            if (rating < 1 || rating > 5) {
                return res.status(400).json({
                    success: false,
                    error: 'La calificación debe estar entre 1 y 5'
                });
            }
            updates.push(`rating = $${paramCount++}`);
            values.push(rating);
        }

        if (comment !== undefined) {
            updates.push(`comment = $${paramCount++}`);
            values.push(comment);
        }

        if (experience !== undefined) {
            updates.push(`experience = $${paramCount++}`);
            values.push(experience);
        }

        if (fecha_visita !== undefined) {
            updates.push(`fecha_visita = $${paramCount++}`);
            values.push(fecha_visita);
        }

        if (updates.length === 0) {
            return res.status(400).json({
                success: false,
                error: 'No se proporcionaron campos para actualizar'
            });
        }

        values.push(id);

        const query = `
      UPDATE reviews
      SET ${updates.join(', ')}, updated_at = NOW()
      WHERE id = $${paramCount}
      RETURNING 
        id,
        clinic_id,
        reviewer_name,
        rating,
        comment,
        experience,
        fecha_visita,
        updated_at
    `;

        const result = await pool.query(query, values);

        res.json({
            success: true,
            message: 'Review actualizada exitosamente',
            data: result.rows[0]
        });
    } catch (error) {
        console.error('Error al actualizar review:', error);
        res.status(500).json({
            success: false,
            error: 'Error al actualizar la review',
            message: error.message
        });
    }
});

// DELETE - Eliminar review
router.delete('/:id', async (req, res) => {
    try {
        const { id } = req.params;

        const query = `
      DELETE FROM reviews
      WHERE id = $1
      RETURNING id, reviewer_name, rating
    `;

        const result = await pool.query(query, [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                error: 'Review no encontrada'
            });
        }

        res.json({
            success: true,
            message: 'Review eliminada exitosamente',
            data: result.rows[0]
        });
    } catch (error) {
        console.error('Error al eliminar review:', error);
        res.status(500).json({
            success: false,
            error: 'Error al eliminar la review',
            message: error.message
        });
    }
});

// GET - Obtener estadísticas de reviews por consultorio
router.get('/stats/:clinicId', async (req, res) => {
    try {
        const { clinicId } = req.params;

        const query = `
      SELECT 
        COUNT(*) as total_reviews,
        AVG(rating) as promedio_calificacion,
        COUNT(CASE WHEN rating = 5 THEN 1 END) as estrellas_5,
        COUNT(CASE WHEN rating = 4 THEN 1 END) as estrellas_4,
        COUNT(CASE WHEN rating = 3 THEN 1 END) as estrellas_3,
        COUNT(CASE WHEN rating = 2 THEN 1 END) as estrellas_2,
        COUNT(CASE WHEN rating = 1 THEN 1 END) as estrellas_1
      FROM reviews
      WHERE clinic_id = $1
    `;

        const result = await pool.query(query, [clinicId]);

        res.json({
            success: true,
            data: result.rows[0]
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

module.exports = router;

