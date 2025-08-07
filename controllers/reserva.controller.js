const { Reserva, Usuario, Cancha } = require('../models');
const { Op } = require('sequelize');

class ReservaController {
    
    // Crear una nueva reserva
    static async crearReserva(req, res) {
        try {
            const {
                usuarioId,
                canchaId,
                fechaReserva,
                horaInicio,
                horaFin,
                numeroParticipantes,
                observaciones
            } = req.body;

            // Validar campos obligatorios
            if (!usuarioId || !canchaId || !fechaReserva || !horaInicio || !horaFin) {
                return res.status(400).json({
                    error: 'Los campos usuarioId, canchaId, fechaReserva, horaInicio y horaFin son obligatorios'
                });
            }

            // Validar formato de fecha (debe ser futura)
            const fechaActual = new Date().toISOString().split('T')[0];
            if (fechaReserva <= fechaActual) {
                return res.status(400).json({
                    error: 'La fecha de reserva debe ser posterior a hoy'
                });
            }

            // Validar formato de horarios
            const regexHora = /^([01]?[0-9]|2[0-3]):[0-5][0-9](:[0-5][0-9])?$/;
            if (!regexHora.test(horaInicio) || !regexHora.test(horaFin)) {
                return res.status(400).json({
                    error: 'El formato de hora debe ser HH:MM o HH:MM:SS'
                });
            }

            // Normalizar horarios (agregar segundos si no los tiene)
            const horaInicioNorm = horaInicio.length === 5 ? `${horaInicio}:00` : horaInicio;
            const horaFinNorm = horaFin.length === 5 ? `${horaFin}:00` : horaFin;

            // Validar que la hora de fin sea posterior a la de inicio
            const inicioTime = new Date(`1970-01-01T${horaInicioNorm}`);
            const finTime = new Date(`1970-01-01T${horaFinNorm}`);
            
            if (finTime <= inicioTime) {
                return res.status(400).json({
                    error: 'La hora de fin debe ser posterior a la hora de inicio'
                });
            }

            // Validar duración mínima y máxima
            const duracionMinutos = (finTime - inicioTime) / (1000 * 60);
            if (duracionMinutos < 30) {
                return res.status(400).json({
                    error: 'La duración mínima de una reserva es de 30 minutos'
                });
            }
            if (duracionMinutos > 480) {
                return res.status(400).json({
                    error: 'La duración máxima de una reserva es de 8 horas'
                });
            }

            // Validar que la cancha exista y esté disponible
            const cancha = await Cancha.findByPk(canchaId);
            if (!cancha) {
                return res.status(404).json({
                    error: 'Cancha no encontrada'
                });
            }

            if (!cancha.activa || cancha.mantenimiento) {
                return res.status(400).json({
                    error: 'La cancha no está disponible para reservas',
                    motivo: cancha.mantenimiento ? 'En mantenimiento' : 'Inactiva'
                });
            }

            // Validar horarios de operación de la cancha
            if (horaInicioNorm < cancha.horaApertura || horaFinNorm > cancha.horaCierre) {
                return res.status(400).json({
                    error: 'La reserva está fuera del horario de operación de la cancha',
                    horarioCancha: {
                        apertura: cancha.horaApertura,
                        cierre: cancha.horaCierre
                    }
                });
            }

            // Validar que el usuario exista y esté activo
            const usuario = await Usuario.findByPk(usuarioId);
            if (!usuario) {
                return res.status(404).json({
                    error: 'Usuario no encontrado'
                });
            }
            if (!usuario.activo) {
                return res.status(400).json({
                    error: 'Usuario inactivo, no puede realizar reservas'
                });
            }

            // Verificar disponibilidad de horario - Sin conflictos de solapamiento
            const conflicto = await Reserva.findOne({
                where: {
                    canchaId,
                    fechaReserva,
                    estado: {
                        [Op.in]: ['pendiente', 'confirmada']
                    },
                    [Op.or]: [
                        // Caso 1: La nueva reserva inicia durante una reserva existente
                        {
                            [Op.and]: [
                                { horaInicio: { [Op.lte]: horaInicioNorm } },
                                { horaFin: { [Op.gt]: horaInicioNorm } }
                            ]
                        },
                        // Caso 2: La nueva reserva termina durante una reserva existente
                        {
                            [Op.and]: [
                                { horaInicio: { [Op.lt]: horaFinNorm } },
                                { horaFin: { [Op.gte]: horaFinNorm } }
                            ]
                        },
                        // Caso 3: La nueva reserva envuelve completamente una reserva existente
                        {
                            [Op.and]: [
                                { horaInicio: { [Op.gte]: horaInicioNorm } },
                                { horaFin: { [Op.lte]: horaFinNorm } }
                            ]
                        },
                        // Caso 4: Una reserva existente envuelve completamente la nueva reserva
                        {
                            [Op.and]: [
                                { horaInicio: { [Op.lte]: horaInicioNorm } },
                                { horaFin: { [Op.gte]: horaFinNorm } }
                            ]
                        }
                    ]
                },
                include: [
                    {
                        model: Usuario,
                        as: 'usuario',
                        attributes: ['nombre', 'apellido']
                    }
                ]
            });

            if (conflicto) {
                return res.status(409).json({
                    error: 'Ya existe una reserva en conflicto con el horario solicitado',
                    conflicto: {
                        codigoReserva: conflicto.codigoReserva,
                        fecha: conflicto.fechaReserva,
                        horaInicio: conflicto.horaInicio,
                        horaFin: conflicto.horaFin,
                        estado: conflicto.estado,
                        reservadoPor: `${conflicto.usuario.nombre} ${conflicto.usuario.apellido}`
                    }
                });
            }

            // Verificar límite de reservas por usuario por día (opcional)
            const reservasDelDia = await Reserva.count({
                where: {
                    usuarioId,
                    fechaReserva,
                    estado: { [Op.in]: ['pendiente', 'confirmada'] }
                }
            });

            if (reservasDelDia >= 3) { // Máximo 3 reservas por usuario por día
                return res.status(400).json({
                    error: 'Has alcanzado el límite máximo de reservas por día (3)',
                    reservasActuales: reservasDelDia
                });
            }

            // Crear la reserva
            const nuevaReserva = await Reserva.create({
                usuarioId,
                canchaId,
                fechaReserva,
                horaInicio: horaInicioNorm,
                horaFin: horaFinNorm,
                duracion: duracionMinutos,
                numeroParticipantes: numeroParticipantes || 2,
                observaciones
            });

            // Obtener la reserva creada con las relaciones
            const reservaCompleta = await Reserva.findByPk(nuevaReserva.id, {
                include: [
                    {
                        model: Usuario,
                        as: 'usuario',
                        attributes: ['id', 'nombre', 'apellido', 'email', 'telefono']
                    },
                    {
                        model: Cancha,
                        as: 'cancha',
                        attributes: ['id', 'nombre', 'tipo', 'ubicacion']
                    }
                ]
            });

            res.status(201).json({
                mensaje: 'Reserva creada exitosamente',
                reserva: reservaCompleta,
                detalles: {
                    duracionMinutos: duracionMinutos,
                    duracionHoras: (duracionMinutos / 60).toFixed(2)
                }
            });

        } catch (error) {
            console.error('Error al crear reserva:', error);
            res.status(500).json({
                error: 'Error interno del servidor',
                detalle: error.message
            });
        }
    }

    // Obtener todas las reservas con filtros
    static async obtenerReservas(req, res) {
        try {
            const {
                page = 1,
                limit = 10,
                usuarioId,
                canchaId,
                estado,
                fechaInicio,
                fechaFin
            } = req.query;

            const offset = (page - 1) * limit;
            const whereClause = {};

            // Aplicar filtros
            if (usuarioId) whereClause.usuarioId = usuarioId;
            if (canchaId) whereClause.canchaId = canchaId;
            if (estado) whereClause.estado = estado;
            
            if (fechaInicio && fechaFin) {
                whereClause.fechaReserva = {
                    [Op.between]: [fechaInicio, fechaFin]
                };
            } else if (fechaInicio) {
                whereClause.fechaReserva = {
                    [Op.gte]: fechaInicio
                };
            } else if (fechaFin) {
                whereClause.fechaReserva = {
                    [Op.lte]: fechaFin
                };
            }

            const { count, rows } = await Reserva.findAndCountAll({
                where: whereClause,
                include: [
                    {
                        model: Usuario,
                        as: 'usuario',
                        attributes: ['id', 'nombre', 'apellido', 'email', 'telefono']
                    },
                    {
                        model: Cancha,
                        as: 'cancha',
                        attributes: ['id', 'nombre', 'tipo', 'ubicacion']
                    }
                ],
                limit: parseInt(limit),
                offset: offset,
                order: [['fechaCreacion', 'DESC']]
            });

            res.json({
                reservas: rows,

            });

        } catch (error) {
            console.error('Error al obtener reservas:', error);
            res.status(500).json({
                error: 'Error interno del servidor',
                detalle: error.message
            });
        }
    }

    // Obtener una reserva por ID
    static async obtenerReservaPorId(req, res) {
        try {
            const { id } = req.params;

            const reserva = await Reserva.findByPk(id, {
                include: [
                    {
                        model: Usuario,
                        as: 'usuario',
                        attributes: ['id', 'nombre', 'apellido', 'email', 'telefono']
                    },
                    {
                        model: Cancha,
                        as: 'cancha'
                    }
                ]
            });

            if (!reserva) {
                return res.status(404).json({
                    error: 'Reserva no encontrada'
                });
            }

            res.json({ reserva });

        } catch (error) {
            console.error('Error al obtener reserva:', error);
            res.status(500).json({
                error: 'Error interno del servidor',
                detalle: error.message
            });
        }
    }

    // Cancelar una reserva
    static async cancelarReserva(req, res) {
        try {
            const { id } = req.params;
            const { motivoCancelacion } = req.body;

            const reserva = await Reserva.findByPk(id);

            if (!reserva) {
                return res.status(404).json({
                    error: 'Reserva no encontrada'
                });
            }

            if (reserva.estado === 'cancelada') {
                return res.status(400).json({
                    error: 'La reserva ya está cancelada'
                });
            }

            if (reserva.estado === 'completada') {
                return res.status(400).json({
                    error: 'No se puede cancelar una reserva completada'
                });
            }

            // Actualizar la reserva
            await reserva.update({
                estado: 'cancelada',
                fechaCancelacion: new Date(),
                motivoCancelacion
            });

            res.json({
                mensaje: 'Reserva cancelada exitosamente',
                reserva: reserva
            });

        } catch (error) {
            console.error('Error al cancelar reserva:', error);
            res.status(500).json({
                error: 'Error interno del servidor',
                detalle: error.message
            });
        }
    }

    // Confirmar una reserva
    static async confirmarReserva(req, res) {
        try {
            const { id } = req.params;

            const reserva = await Reserva.findByPk(id);

            if (!reserva) {
                return res.status(404).json({
                    error: 'Reserva no encontrada'
                });
            }

            if (reserva.estado !== 'pendiente') {
                return res.status(400).json({
                    error: 'Solo se pueden confirmar reservas pendientes'
                });
            }

            await reserva.update({ estado: 'confirmada' });

            res.json({
                mensaje: 'Reserva confirmada exitosamente',
                reserva: reserva
            });

        } catch (error) {
            console.error('Error al confirmar reserva:', error);
            res.status(500).json({
                error: 'Error interno del servidor',
                detalle: error.message
            });
        }
    }

    // Obtener horarios disponibles de una cancha en una fecha específica
    static async obtenerHorariosDisponibles(req, res) {
        try {
            const { canchaId, fecha } = req.query;

            if (!canchaId || !fecha) {
                return res.status(400).json({
                    error: 'Se requieren los parámetros canchaId y fecha'
                });
            }

            // Validar que la fecha sea futura
            const fechaActual = new Date().toISOString().split('T')[0];
            if (fecha <= fechaActual) {
                return res.status(400).json({
                    error: 'La fecha debe ser posterior a hoy'
                });
            }

            // Verificar que la cancha exista
            const cancha = await Cancha.findByPk(canchaId);
            if (!cancha) {
                return res.status(404).json({
                    error: 'Cancha no encontrada'
                });
            }

            if (!cancha.activa || cancha.mantenimiento) {
                return res.json({
                    fecha: fecha,
                    cancha: {
                        id: cancha.id,
                        nombre: cancha.nombre,
                        disponible: false,
                        motivo: cancha.mantenimiento ? 'En mantenimiento' : 'Inactiva'
                    },
                    horariosDisponibles: []
                });
            }

            // Obtener reservas existentes para esa fecha y cancha
            const reservasExistentes = await Reserva.findAll({
                where: {
                    canchaId: canchaId,
                    fechaReserva: fecha,
                    estado: { [Op.in]: ['pendiente', 'confirmada'] }
                },
                attributes: ['horaInicio', 'horaFin', 'estado', 'codigoReserva'],
                order: [['horaInicio', 'ASC']]
            });

            // Generar slots de tiempo disponibles (intervalos de 30 minutos)
            const horaApertura = cancha.horaApertura;
            const horaCierre = cancha.horaCierre;
            
            const slotsDisponibles = [];
            const inicioTime = new Date(`1970-01-01T${horaApertura}`);
            const cierreTime = new Date(`1970-01-01T${horaCierre}`);

            // Crear slots de 30 minutos
            let currentTime = new Date(inicioTime);
            while (currentTime < cierreTime) {
                const slotInicio = currentTime.toTimeString().substring(0, 5) + ':00';
                currentTime.setMinutes(currentTime.getMinutes() + 30);
                const slotFin = currentTime.toTimeString().substring(0, 5) + ':00';

                if (currentTime <= cierreTime) {
                    // Verificar si este slot está libre
                    const ocupado = reservasExistentes.some(reserva => {
                        return (slotInicio < reserva.horaFin && slotFin > reserva.horaInicio);
                    });

                    slotsDisponibles.push({
                        horaInicio: slotInicio,
                        horaFin: slotFin,
                        disponible: !ocupado,
                        duracionMinutos: 30
                    });
                }
            }

            // Generar también bloques más largos disponibles
            const bloquesDisponibles = [];
            let bloqueInicio = null;
            
            for (let i = 0; i < slotsDisponibles.length; i++) {
                const slot = slotsDisponibles[i];
                
                if (slot.disponible) {
                    if (!bloqueInicio) {
                        bloqueInicio = slot.horaInicio;
                    }
                } else {
                    if (bloqueInicio) {
                        bloquesDisponibles.push({
                            horaInicio: bloqueInicio,
                            horaFin: slotsDisponibles[i - 1].horaFin,
                            duracionMinutos: this.calcularDuracion(bloqueInicio, slotsDisponibles[i - 1].horaFin)
                        });
                        bloqueInicio = null;
                    }
                }
            }

            // Agregar el último bloque si termina al final del día
            if (bloqueInicio && slotsDisponibles.length > 0) {
                const ultimoSlot = slotsDisponibles[slotsDisponibles.length - 1];
                if (ultimoSlot.disponible) {
                    bloquesDisponibles.push({
                        horaInicio: bloqueInicio,
                        horaFin: ultimoSlot.horaFin,
                        duracionMinutos: this.calcularDuracion(bloqueInicio, ultimoSlot.horaFin)
                    });
                }
            }

            res.json({
                fecha: fecha,
                cancha: {
                    id: cancha.id,
                    nombre: cancha.nombre,
                    tipo: cancha.tipo,
                    horarioOperacion: {
                        apertura: cancha.horaApertura,
                        cierre: cancha.horaCierre
                    }
                },
                reservasExistentes: reservasExistentes,
                slotsDisponibles: slotsDisponibles.filter(slot => slot.disponible),
                bloquesDisponibles: bloquesDisponibles,
                totalSlotsLibres: slotsDisponibles.filter(slot => slot.disponible).length,
                totalSlotsOcupados: slotsDisponibles.filter(slot => !slot.disponible).length
            });

        } catch (error) {
            console.error('Error al obtener horarios disponibles:', error);
            res.status(500).json({
                error: 'Error interno del servidor',
                detalle: error.message
            });
        }
    }

    // Método auxiliar para calcular duración
    static calcularDuracion(horaInicio, horaFin) {
        const inicio = new Date(`1970-01-01T${horaInicio}`);
        const fin = new Date(`1970-01-01T${horaFin}`);
        return (fin - inicio) / (1000 * 60); // minutos
    }
}

module.exports = ReservaController;
