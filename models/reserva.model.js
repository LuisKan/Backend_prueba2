const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/sequalize.config');
const Usuario = require('./usuario.model');
const Cancha = require('./cancha.model');

const Reserva = sequelize.define('Reserva', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    usuarioId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: Usuario,
            key: 'id'
        }
    },
    canchaId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: Cancha,
            key: 'id'
        }
    },
    fechaReserva: {
        type: DataTypes.DATEONLY,
        allowNull: false,
        validate: {
            notEmpty: {
                msg: 'La fecha de reserva es obligatoria'
            },
            isAfter: {
                args: new Date().toISOString().split('T')[0], // Fecha actual
                msg: 'La fecha de reserva debe ser posterior a hoy'
            }
        }
    },
    horaInicio: {
        type: DataTypes.TIME,
        allowNull: false,
        validate: {
            notEmpty: {
                msg: 'La hora de inicio es obligatoria'
            }
        }
    },
    horaFin: {
        type: DataTypes.TIME,
        allowNull: false,
        validate: {
            notEmpty: {
                msg: 'La hora de fin es obligatoria'
            }
        }
    },
    duracion: {
        type: DataTypes.INTEGER, // Duración en minutos
        allowNull: false,
        validate: {
            min: {
                args: [30],
                msg: 'La duración mínima es de 30 minutos'
            },
            max: {
                args: [480],
                msg: 'La duración máxima es de 8 horas'
            }
        }
    },
    estado: {
        type: DataTypes.ENUM('pendiente', 'confirmada', 'cancelada', 'completada'),
        defaultValue: 'pendiente',
        allowNull: false
    },
    numeroParticipantes: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 2,
        validate: {
            min: {
                args: [1],
                msg: 'Debe haber al menos 1 participante'
            }
        }
    },
    observaciones: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    fechaCancelacion: {
        type: DataTypes.DATE,
        allowNull: true
    },
    motivoCancelacion: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    codigoReserva: {
        type: DataTypes.STRING(20),
        allowNull: false,
        unique: true,
        defaultValue: () => {
            // Generar código de reserva único por defecto
            const fecha = new Date().toISOString().slice(0, 10).replace(/-/g, '');
            const random = Math.random().toString(36).substring(2, 8).toUpperCase();
            return `RES-${fecha}-${random}`;
        }
    }
}, {
    tableName: 'reservas',
    timestamps: true,
    createdAt: 'fechaCreacion',
    updatedAt: 'fechaActualizacion',
    hooks: {
        beforeCreate: (reserva, options) => {
            // Generar código de reserva único si no existe
            if (!reserva.codigoReserva) {
                const fecha = new Date().toISOString().slice(0, 10).replace(/-/g, '');
                const random = Math.random().toString(36).substring(2, 8).toUpperCase();
                reserva.codigoReserva = `RES-${fecha}-${random}`;
            }
        },
        beforeSave: (reserva) => {
            // Validar que la hora de fin sea posterior a la hora de inicio
            if (reserva.horaInicio >= reserva.horaFin) {
                throw new Error('La hora de fin debe ser posterior a la hora de inicio');
            }
            
            // Validar que la fecha de cancelación solo se establezca si el estado es cancelada
            if (reserva.estado === 'cancelada' && !reserva.fechaCancelacion) {
                reserva.fechaCancelacion = new Date();
            }
        }
    }
});

module.exports = Reserva;
