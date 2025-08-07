const express = require('express');
const CanchaController = require('../controllers/cancha.controller');

const router = express.Router();

// Rutas para canchas

// GET /api/canchas - Obtener todas las canchas
router.get('/', CanchaController.obtenerCanchas);

// GET /api/canchas/:id - Obtener una cancha por ID
router.get('/:id', CanchaController.obtenerCanchaPorId);

// GET /api/canchas/:id/disponibilidad - Verificar disponibilidad de una cancha
router.get('/:id/disponibilidad', CanchaController.verificarDisponibilidad);

// GET /api/canchas/:id/estadisticas - Obtener estadísticas de una cancha
router.get('/:id/estadisticas', CanchaController.obtenerEstadisticas);

// GET /api/canchas/:id/calendario - Obtener calendario de ocupación
router.get('/:id/calendario', CanchaController.obtenerCalendarioOcupacion);

// POST /api/canchas - Crear una nueva cancha
router.post('/', CanchaController.crearCancha);

// PUT /api/canchas/:id - Actualizar una cancha
router.put('/:id', CanchaController.actualizarCancha);

// PUT /api/canchas/:id/mantenimiento - Cambiar estado de mantenimiento
router.put('/:id/mantenimiento', CanchaController.toggleMantenimiento);

// PUT /api/canchas/:id/estado - Activar/desactivar cancha
router.put('/:id/estado', CanchaController.toggleEstadoCancha);

module.exports = router;
