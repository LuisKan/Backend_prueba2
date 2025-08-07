const express = require('express');
const ReservaController = require('../controllers/reserva.controller');

const router = express.Router();

// Rutas para reservas

// GET /api/reservas/horarios-disponibles - Obtener horarios disponibles
router.get('/horarios-disponibles', ReservaController.obtenerHorariosDisponibles);

// POST /api/reservas - Crear una nueva reserva
router.post('/', ReservaController.crearReserva);

// GET /api/reservas - Obtener todas las reservas con filtros
router.get('/', ReservaController.obtenerReservas);

// GET /api/reservas/:id - Obtener una reserva por ID
router.get('/:id', ReservaController.obtenerReservaPorId);

// PUT /api/reservas/:id/confirmar - Confirmar una reserva
router.put('/:id/confirmar', ReservaController.confirmarReserva);

// PUT /api/reservas/:id/cancelar - Cancelar una reserva
router.put('/:id/cancelar', ReservaController.cancelarReserva);

module.exports = router;
