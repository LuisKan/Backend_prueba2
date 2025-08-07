const { Cancha, Reserva, Usuario } = require('../models');
const { Op } = require('sequelize');

class CanchaController {
    
    // Obtener todas las canchas
    static async obtenerCanchas(req, res) {
        try {
            const { 
                page = 1, 
                limit = 10, 
                tipo, 
                activa, 
                disponible,
                precioMin,
                precioMax
            } = req.query;
            
            const offset = (page - 1) * limit;
            const whereClause = {};
            
            // Aplicar filtros
            if (tipo) whereClause.tipo = tipo;
            if (activa !== undefined) whereClause.activa = activa === 'true';
            if (disponible !== undefined) {
                whereClause.mantenimiento = disponible === 'true' ? false : true;
            }
            if (precioMin) {
                whereClause.precioPorHora = { [Op.gte]: parseFloat(precioMin) };
            }
            if (precioMax) {
                if (whereClause.precioPorHora) {
                    whereClause.precioPorHora[Op.lte] = parseFloat(precioMax);
                } else {
                    whereClause.precioPorHora = { [Op.lte]: parseFloat(precioMax) };
                }
            }
            
            const { count, rows } = await Cancha.findAndCountAll({
                where: whereClause,
                limit: parseInt(limit),
                offset: offset,
                order: [['nombre', 'ASC']]
            });
            
            res.json({
                canchas: rows,
               
            });

        } catch (error) {
            console.error('Error al obtener canchas:', error);
            res.status(500).json({
                error: 'Error interno del servidor',
                detalle: error.message
            });
        }
    }

    // Obtener una cancha por ID
    static async obtenerCanchaPorId(req, res) {
        try {
            const { id } = req.params;
            
            const cancha = await Cancha.findByPk(id, {
                include: [
                    {
                        model: Reserva,
                        as: 'reservasCancha',
                        limit: 10,
                        order: [['fechaCreacion', 'DESC']],
                        include: [
                            {
                                model: Usuario,
                                as: 'usuario',
                                attributes: ['nombre', 'apellido', 'email']
                            }
                        ]
                    }
                ]
            });
            
            if (!cancha) {
                return res.status(404).json({
                    error: 'Cancha no encontrada'
                });
            }
            
            res.json({ cancha });

        } catch (error) {
            console.error('Error al obtener cancha:', error);
            res.status(500).json({
                error: 'Error interno del servidor',
                detalle: error.message
            });
        }
    }

    // Verificar disponibilidad de una cancha
    static async verificarDisponibilidad(req, res) {
        try {
            const { id } = req.params;
            const { fecha, horaInicio, horaFin } = req.query;
            
            if (!fecha || !horaInicio || !horaFin) {
                return res.status(400).json({
                    error: 'Se requieren los parámetros: fecha, horaInicio, horaFin'
                });
            }
            
            const cancha = await Cancha.findByPk(id);
            if (!cancha) {
                return res.status(404).json({
                    error: 'Cancha no encontrada'
                });
            }
            
            // Verificar si la cancha está activa y no en mantenimiento
            if (!cancha.activa || cancha.mantenimiento) {
                return res.json({
                    disponible: false,
                    motivo: 'Cancha no disponible (inactiva o en mantenimiento)'
                });
            }
            
            // Verificar horarios de operación
            if (horaInicio < cancha.horaApertura || horaFin > cancha.horaCierre) {
                return res.json({
                    disponible: false,
                    motivo: `Horario fuera del rango de operación (${cancha.horaApertura} - ${cancha.horaCierre})`
                });
            }
            
            // Verificar conflictos de reservas existentes
            const conflicto = await Reserva.findOne({
                where: {
                    canchaId: id,
                    fechaReserva: fecha,
                    estado: {
                        [Op.in]: ['pendiente', 'confirmada']
                    },
                    [Op.or]: [
                        {
                            horaInicio: {
                                [Op.between]: [horaInicio, horaFin]
                            }
                        },
                        {
                            horaFin: {
                                [Op.between]: [horaInicio, horaFin]
                            }
                        },
                        {
                            [Op.and]: [
                                { horaInicio: { [Op.lte]: horaInicio } },
                                { horaFin: { [Op.gte]: horaFin } }
                            ]
                        }
                    ]
                }
            });
            
            if (conflicto) {
                return res.json({
                    disponible: false,
                    motivo: 'Ya existe una reserva en ese horario',
                    conflicto: {
                        fecha: conflicto.fechaReserva,
                        horaInicio: conflicto.horaInicio,
                        horaFin: conflicto.horaFin,
                        codigoReserva: conflicto.codigoReserva
                    }
                });
            }
            
            // Calcular duración
            const inicio = new Date(`1970-01-01T${horaInicio}`);
            const fin = new Date(`1970-01-01T${horaFin}`);
            const horas = (fin - inicio) / (1000 * 60 * 60);
            const minutos = horas * 60;
            
            res.json({
                disponible: true,
                duracionHoras: horas.toFixed(2),
                duracionMinutos: minutos
            });
            
        } catch (error) {
            console.error('Error al verificar disponibilidad:', error);
            res.status(500).json({
                error: 'Error interno del servidor',
                detalle: error.message
            });
        }
    }

    // Crear una nueva cancha
    static async crearCancha(req, res) {
        try {
            const {
                nombre,
                tipo,
                ubicacion,
                descripcion,
                capacidad,
                horaApertura = '06:00:00',
                horaCierre = '22:00:00',
                imagen
            } = req.body;

            // Validar campos requeridos
            if (!nombre || !tipo || !ubicacion || !capacidad) {
                return res.status(400).json({
                    error: 'Los campos nombre, tipo, ubicacion y capacidad son obligatorios'
                });
            }
            
            const nuevaCancha = await Cancha.create({
                nombre,
                tipo,
                ubicacion,
                descripcion,
                capacidad,
                horaApertura,
                horaCierre,
                imagen
            });
            
            res.status(201).json({
                mensaje: 'Cancha creada exitosamente',
                cancha: nuevaCancha
            });
            
        } catch (error) {
            console.error('Error al crear cancha:', error);
            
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

    // Actualizar una cancha
    static async actualizarCancha(req, res) {
        try {
            const { id } = req.params;
            const datosActualizacion = req.body;
            
            const cancha = await Cancha.findByPk(id);
            if (!cancha) {
                return res.status(404).json({
                    error: 'Cancha no encontrada'
                });
            }
            
            await cancha.update(datosActualizacion);
            
            res.json({
                mensaje: 'Cancha actualizada exitosamente',
                cancha: cancha
            });
            
        } catch (error) {
            console.error('Error al actualizar cancha:', error);
            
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

    // Cambiar estado de mantenimiento
    static async toggleMantenimiento(req, res) {
        try {
            const { id } = req.params;
            
            const cancha = await Cancha.findByPk(id);
            if (!cancha) {
                return res.status(404).json({
                    error: 'Cancha no encontrada'
                });
            }

            await cancha.update({ mantenimiento: !cancha.mantenimiento });

            res.json({
                mensaje: `Cancha ${cancha.mantenimiento ? 'puesta en mantenimiento' : 'sacada de mantenimiento'} exitosamente`,
                cancha: {
                    id: cancha.id,
                    nombre: cancha.nombre,
                    mantenimiento: cancha.mantenimiento,
                    activa: cancha.activa
                }
            });

        } catch (error) {
            console.error('Error al cambiar estado de mantenimiento:', error);
            res.status(500).json({
                error: 'Error interno del servidor',
                detalle: error.message
            });
        }
    }

    // Activar/desactivar cancha
    static async toggleEstadoCancha(req, res) {
        try {
            const { id } = req.params;
            
            const cancha = await Cancha.findByPk(id);
            if (!cancha) {
                return res.status(404).json({
                    error: 'Cancha no encontrada'
                });
            }

            await cancha.update({ activa: !cancha.activa });

            res.json({
                mensaje: `Cancha ${cancha.activa ? 'activada' : 'desactivada'} exitosamente`,
                cancha: {
                    id: cancha.id,
                    nombre: cancha.nombre,
                    activa: cancha.activa,
                    mantenimiento: cancha.mantenimiento
                }
            });

        } catch (error) {
            console.error('Error al cambiar estado de la cancha:', error);
            res.status(500).json({
                error: 'Error interno del servidor',
                detalle: error.message
            });
        }
    }

    // Obtener estadísticas de una cancha
    static async obtenerEstadisticas(req, res) {
        try {
            const { id } = req.params;
            const { fechaInicio, fechaFin } = req.query;
            
            const cancha = await Cancha.findByPk(id);
            if (!cancha) {
                return res.status(404).json({
                    error: 'Cancha no encontrada'
                });
            }

            const whereClause = { canchaId: id };
            
            if (fechaInicio && fechaFin) {
                whereClause.fechaReserva = {
                    [Op.between]: [fechaInicio, fechaFin]
                };
            }

            const totalReservas = await Reserva.count({ where: whereClause });
            const reservasConfirmadas = await Reserva.count({ 
                where: { ...whereClause, estado: 'confirmada' } 
            });
            const reservasCanceladas = await Reserva.count({ 
                where: { ...whereClause, estado: 'cancelada' } 
            });

            res.json({
                cancha: {
                    id: cancha.id,
                    nombre: cancha.nombre,
                    tipo: cancha.tipo
                },
                estadisticas: {
                    totalReservas,
                    reservasConfirmadas,
                    reservasCanceladas,
                    reservasPendientes: totalReservas - reservasConfirmadas - reservasCanceladas,
                    tasaConfirmacion: totalReservas > 0 ? ((reservasConfirmadas / totalReservas) * 100).toFixed(2) : 0
                },
                periodo: {
                    fechaInicio: fechaInicio || 'Desde el inicio',
                    fechaFin: fechaFin || 'Hasta la fecha'
                }
            });

        } catch (error) {
            console.error('Error al obtener estadísticas:', error);
            res.status(500).json({
                error: 'Error interno del servidor',
                detalle: error.message
            });
        }
    }

    // Obtener calendario de ocupación de una cancha
    static async obtenerCalendarioOcupacion(req, res) {
        try {
            const { id } = req.params;
            const { fechaInicio, fechaFin } = req.query;

            if (!fechaInicio || !fechaFin) {
                return res.status(400).json({
                    error: 'Se requieren los parámetros fechaInicio y fechaFin (formato YYYY-MM-DD)'
                });
            }

            const cancha = await Cancha.findByPk(id);
            if (!cancha) {
                return res.status(404).json({
                    error: 'Cancha no encontrada'
                });
            }

            // Obtener todas las reservas en el rango de fechas
            const reservas = await Reserva.findAll({
                where: {
                    canchaId: id,
                    fechaReserva: {
                        [Op.between]: [fechaInicio, fechaFin]
                    },
                    estado: { [Op.in]: ['pendiente', 'confirmada', 'completada'] }
                },
                include: [
                    {
                        model: Usuario,
                        as: 'usuario',
                        attributes: ['nombre', 'apellido', 'email']
                    }
                ],
                order: [['fechaReserva', 'ASC'], ['horaInicio', 'ASC']]
            });

            // Agrupar reservas por fecha
            const calendarioPorFecha = {};
            const fechaActual = new Date(fechaInicio);
            const fechaFinal = new Date(fechaFin);

            // Inicializar todas las fechas del rango
            while (fechaActual <= fechaFinal) {
                const fechaStr = fechaActual.toISOString().split('T')[0];
                calendarioPorFecha[fechaStr] = {
                    fecha: fechaStr,
                    reservas: [],
                    horasOcupadas: 0,
                    horasDisponibles: 0,
                    porcentajeOcupacion: 0
                };
                fechaActual.setDate(fechaActual.getDate() + 1);
            }

            // Llenar con las reservas existentes
            reservas.forEach(reserva => {
                const fechaStr = reserva.fechaReserva;
                if (calendarioPorFecha[fechaStr]) {
                    calendarioPorFecha[fechaStr].reservas.push({
                        id: reserva.id,
                        codigoReserva: reserva.codigoReserva,
                        horaInicio: reserva.horaInicio,
                        horaFin: reserva.horaFin,
                        duracion: reserva.duracion,
                        estado: reserva.estado,
                        montoTotal: reserva.montoTotal,
                        usuario: reserva.usuario,
                        numeroParticipantes: reserva.numeroParticipantes
                    });
                    calendarioPorFecha[fechaStr].horasOcupadas += (reserva.duracion / 60);
                }
            });

            // Calcular horas disponibles y porcentaje de ocupación
            const horasOperacionDiaria = this.calcularHorasOperacion(cancha.horaApertura, cancha.horaCierre);
            
            Object.values(calendarioPorFecha).forEach(dia => {
                dia.horasDisponibles = horasOperacionDiaria - dia.horasOcupadas;
                dia.porcentajeOcupacion = horasOperacionDiaria > 0 
                    ? ((dia.horasOcupadas / horasOperacionDiaria) * 100).toFixed(2)
                    : 0;
            });

            // Estadísticas del período
            const totalReservasDelPeriodo = reservas.length;
            const horasTotalesOcupadas = Object.values(calendarioPorFecha)
                .reduce((total, dia) => total + dia.horasOcupadas, 0);
            const horasTotalesDisponibles = Object.values(calendarioPorFecha)
                .reduce((total, dia) => total + dia.horasDisponibles, 0);

            res.json({
                cancha: {
                    id: cancha.id,
                    nombre: cancha.nombre,
                    tipo: cancha.tipo,
                    horarioOperacion: {
                        apertura: cancha.horaApertura,
                        cierre: cancha.horaCierre,
                        horasPorDia: horasOperacionDiaria
                    }
                },
                periodo: {
                    fechaInicio,
                    fechaFin,
                    totalDias: Object.keys(calendarioPorFecha).length
                },
                calendario: calendarioPorFecha,
                estadisticasDelPeriodo: {
                    totalReservas: totalReservasDelPeriodo,
                    horasTotalesOcupadas: horasTotalesOcupadas.toFixed(2),
                    horasTotalesDisponibles: horasTotalesDisponibles.toFixed(2),
                    porcentajeOcupacionPromedio: horasTotalesOcupadas > 0 
                        ? ((horasTotalesOcupadas / (horasTotalesOcupadas + horasTotalesDisponibles)) * 100).toFixed(2)
                        : 0
                }
            });

        } catch (error) {
            console.error('Error al obtener calendario de ocupación:', error);
            res.status(500).json({
                error: 'Error interno del servidor',
                detalle: error.message
            });
        }
    }

    // Método auxiliar para calcular horas de operación por día
    static calcularHorasOperacion(horaApertura, horaCierre) {
        const apertura = new Date(`1970-01-01T${horaApertura}`);
        const cierre = new Date(`1970-01-01T${horaCierre}`);
        return (cierre - apertura) / (1000 * 60 * 60); // horas
    }
}

module.exports = CanchaController;
