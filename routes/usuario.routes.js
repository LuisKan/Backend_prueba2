const express = require('express');
const UsuarioController = require('../controllers/usuario.controller');

const router = express.Router();

// Rutas para usuarios

// GET /api/usuarios - Obtener todos los usuarios
router.get('/', UsuarioController.obtenerUsuarios);

// GET /api/usuarios/:id - Obtener un usuario por ID
router.get('/:id', UsuarioController.obtenerUsuarioPorId);

// POST /api/usuarios - Crear un nuevo usuario
router.post('/', UsuarioController.crearUsuario);

// PUT /api/usuarios/:id - Actualizar un usuario
router.put('/:id', UsuarioController.actualizarUsuario);

// PUT /api/usuarios/:id/contrasena - Cambiar contraseña
router.put('/:id/contrasena', UsuarioController.cambiarContrasena);

// PUT /api/usuarios/:id/estado - Activar/desactivar usuario
router.put('/:id/estado', UsuarioController.toggleEstadoUsuario);

module.exports = router;
