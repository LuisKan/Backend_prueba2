const express = require('express');

// Importar todas las rutas
const usuariosRoutes = require('./usuario.routes');
const canchasRoutes = require('./cancha.routes');
const reservasRoutes = require('./reserva.routes');

const router = express.Router();

// Configurar las rutas
router.use('/usuarios', usuariosRoutes);
router.use('/canchas', canchasRoutes);
router.use('/reservas', reservasRoutes);

// Ruta raíz de la API
router.get('/', (req, res) => {
    res.json({
        mensaje: 'API de Reservas de Canchas EPN',
        version: '1.0.0',
        endpoints: {
            usuarios: '/api/usuarios',
            canchas: '/api/canchas',
            reservas: '/api/reservas'
        },
        documentacion: {
            usuarios: {
                'GET /api/usuarios': 'Obtener todos los usuarios',
                'GET /api/usuarios/:id': 'Obtener usuario por ID',
                'POST /api/usuarios': 'Crear nuevo usuario',
                'PUT /api/usuarios/:id': 'Actualizar usuario',
                'PUT /api/usuarios/:id/contrasena': 'Cambiar contraseña',
                'PUT /api/usuarios/:id/estado': 'Activar/desactivar usuario'
            },
            canchas: {
                'GET /api/canchas': 'Obtener todas las canchas',
                'GET /api/canchas/:id': 'Obtener cancha por ID',
                'GET /api/canchas/:id/disponibilidad': 'Verificar disponibilidad',
                'GET /api/canchas/:id/estadisticas': 'Obtener estadísticas',
                'GET /api/canchas/:id/calendario': 'Obtener calendario de ocupación',
                'POST /api/canchas': 'Crear nueva cancha',
                'PUT /api/canchas/:id': 'Actualizar cancha',
                'PUT /api/canchas/:id/mantenimiento': 'Cambiar estado de mantenimiento',
                'PUT /api/canchas/:id/estado': 'Activar/desactivar cancha'
            },
            reservas: {
                'GET /api/reservas': 'Obtener todas las reservas',
                'GET /api/reservas/horarios-disponibles': 'Obtener horarios disponibles',
                'GET /api/reservas/:id': 'Obtener reserva por ID',
                'POST /api/reservas': 'Crear nueva reserva',
                'PUT /api/reservas/:id/confirmar': 'Confirmar reserva',
                'PUT /api/reservas/:id/cancelar': 'Cancelar reserva'
            }
        }
    });
});

module.exports = router;
