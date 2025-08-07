const { Usuario, Reserva } = require('../models');
const bcrypt = require('bcrypt');

class UsuarioController {
    
    // Obtener todos los usuarios
    static async obtenerUsuarios(req, res) {
        try {
            const { page = 1, limit = 10, rol, activo } = req.query;
            const offset = (page - 1) * limit;
            const whereClause = {};

            // Aplicar filtros
            if (rol) whereClause.rol = rol;
            if (activo !== undefined) whereClause.activo = activo === 'true';

            const { count, rows } = await Usuario.findAndCountAll({
                where: whereClause,
                attributes: ['id', 'nombre', 'apellido', 'email', 'telefono', 'cedula', 'rol', 'activo', 'fechaCreacion'],
                limit: parseInt(limit),
                offset: offset,
                order: [['fechaCreacion', 'DESC']]
            });

            res.json({
                usuarios: rows,
            });

        } catch (error) {
            console.error('Error al obtener usuarios:', error);
            res.status(500).json({
                error: 'Error interno del servidor',
                detalle: error.message
            });
        }
    }

    // Obtener un usuario por ID
    static async obtenerUsuarioPorId(req, res) {
        try {
            const { id } = req.params;
            
            const usuario = await Usuario.findByPk(id, {
                attributes: ['id', 'nombre', 'apellido', 'email', 'telefono', 'cedula', 'rol', 'activo', 'fechaCreacion'],
                include: [
                    {
                        model: Reserva,
                        as: 'reservas',
                        limit: 10,
                        order: [['fechaCreacion', 'DESC']],
                        include: [
                            {
                                model: require('../models').Cancha,
                                as: 'cancha',
                                attributes: ['nombre', 'tipo', 'ubicacion']
                            }
                        ]
                    }
                ]
            });
            
            if (!usuario) {
                return res.status(404).json({
                    error: 'Usuario no encontrado'
                });
            }
            
            res.json({ usuario });

        } catch (error) {
            console.error('Error al obtener usuario:', error);
            res.status(500).json({
                error: 'Error interno del servidor',
                detalle: error.message
            });
        }
    }

    // Crear un nuevo usuario
    static async crearUsuario(req, res) {
        try {
            const {
                nombre,
                apellido,
                email,
                telefono,
                cedula,
                password,
                rol = 'usuario'
            } = req.body;

            // Validar campos requeridos
            if (!nombre || !apellido || !email || !cedula || !password) {
                return res.status(400).json({
                    error: 'Los campos nombre, apellido, email, cedula y password son obligatorios'
                });
            }

            // Encriptar la contraseña
            const saltRounds = 10;
            const hashedPassword = await bcrypt.hash(password, saltRounds);
            
            const nuevoUsuario = await Usuario.create({
                nombre,
                apellido,
                email,
                telefono,
                cedula,
                password: hashedPassword,
                rol
            });
            
            // No devolver la contraseña en la respuesta
            const usuarioRespuesta = {
                id: nuevoUsuario.id,
                nombre: nuevoUsuario.nombre,
                apellido: nuevoUsuario.apellido,
                email: nuevoUsuario.email,
                telefono: nuevoUsuario.telefono,
                cedula: nuevoUsuario.cedula,
                rol: nuevoUsuario.rol,
                activo: nuevoUsuario.activo,
                fechaCreacion: nuevoUsuario.fechaCreacion
            };
            
            res.status(201).json({
                mensaje: 'Usuario creado exitosamente',
                usuario: usuarioRespuesta
            });
            
        } catch (error) {
            console.error('Error al crear usuario:', error);
            
            // Manejar errores de validación únicos
            if (error.name === 'SequelizeUniqueConstraintError') {
                const field = error.errors[0].path;
                return res.status(400).json({
                    error: `El ${field === 'email' ? 'email' : 'número de cédula'} ya está registrado`
                });
            }
            
            if (error.name === 'SequelizeValidationError') {
                return res.status(400).json({
                    error: 'Error de validación',
                    detalles: error.errors.map(err => err.message)
                });
            }
            
            res.status(500).json({
                error: 'Error interno del servidor',
                detalle: error.message
            });
        }
    }

    // Actualizar un usuario
    static async actualizarUsuario(req, res) {
        try {
            const { id } = req.params;
            const datosActualizacion = req.body;

            // No permitir actualizar la contraseña directamente por este endpoint
            delete datosActualizacion.password;
            delete datosActualizacion.id;

            const usuario = await Usuario.findByPk(id);
            if (!usuario) {
                return res.status(404).json({
                    error: 'Usuario no encontrado'
                });
            }

            await usuario.update(datosActualizacion);

            // Devolver usuario actualizado sin la contraseña
            const usuarioActualizado = await Usuario.findByPk(id, {
                attributes: ['id', 'nombre', 'apellido', 'email', 'telefono', 'cedula', 'rol', 'activo', 'fechaCreacion', 'fechaActualizacion']
            });

            res.json({
                mensaje: 'Usuario actualizado exitosamente',
                usuario: usuarioActualizado
            });

        } catch (error) {
            console.error('Error al actualizar usuario:', error);
            
            if (error.name === 'SequelizeUniqueConstraintError') {
                const field = error.errors[0].path;
                return res.status(400).json({
                    error: `El ${field === 'email' ? 'email' : 'número de cédula'} ya está registrado`
                });
            }
            
            if (error.name === 'SequelizeValidationError') {
                return res.status(400).json({
                    error: 'Error de validación',
                    detalles: error.errors.map(err => err.message)
                });
            }

            res.status(500).json({
                error: 'Error interno del servidor',
                detalle: error.message
            });
        }
    }

    // Cambiar contraseña
    static async cambiarContrasena(req, res) {
        try {
            const { id } = req.params;
            const { contrasenaActual, nuevaContrasena } = req.body;

            if (!contrasenaActual || !nuevaContrasena) {
                return res.status(400).json({
                    error: 'Se requieren la contraseña actual y la nueva contraseña'
                });
            }

            const usuario = await Usuario.findByPk(id);
            if (!usuario) {
                return res.status(404).json({
                    error: 'Usuario no encontrado'
                });
            }

            // Verificar contraseña actual
            const contrasenaValida = await bcrypt.compare(contrasenaActual, usuario.password);
            if (!contrasenaValida) {
                return res.status(400).json({
                    error: 'La contraseña actual es incorrecta'
                });
            }

            // Encriptar nueva contraseña
            const saltRounds = 10;
            const nuevaContrasenaHash = await bcrypt.hash(nuevaContrasena, saltRounds);

            await usuario.update({ password: nuevaContrasenaHash });

            res.json({
                mensaje: 'Contraseña actualizada exitosamente'
            });

        } catch (error) {
            console.error('Error al cambiar contraseña:', error);
            res.status(500).json({
                error: 'Error interno del servidor',
                detalle: error.message
            });
        }
    }

    // Desactivar/activar usuario
    static async toggleEstadoUsuario(req, res) {
        try {
            const { id } = req.params;
            
            const usuario = await Usuario.findByPk(id);
            if (!usuario) {
                return res.status(404).json({
                    error: 'Usuario no encontrado'
                });
            }

            await usuario.update({ activo: !usuario.activo });

            res.json({
                mensaje: `Usuario ${usuario.activo ? 'activado' : 'desactivado'} exitosamente`,
                usuario: {
                    id: usuario.id,
                    nombre: usuario.nombre,
                    apellido: usuario.apellido,
                    email: usuario.email,
                    activo: usuario.activo
                }
            });

        } catch (error) {
            console.error('Error al cambiar estado del usuario:', error);
            res.status(500).json({
                error: 'Error interno del servidor',
                detalle: error.message
            });
        }
    }
}

module.exports = UsuarioController;
