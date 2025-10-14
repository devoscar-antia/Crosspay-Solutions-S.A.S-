const express = require('express');
const router = express.Router();
const pool = require('../config/database');

// Health check endpoint
router.get('/', async (req, res) => {
    try {
        const result = await pool.query('SELECT NOW()');
        res.json({
            status: 'OK',
            timestamp: result.rows[0].now,
            database: 'Connected'
        });
    } catch (error) {
        res.status(500).json({
            status: 'ERROR',
            database: 'Disconnected',
            error: error.message
        });
    }
});

module.exports = router;

