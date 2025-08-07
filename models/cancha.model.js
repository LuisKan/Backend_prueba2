const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/sequalize.config');

const Cancha = sequelize.define('Cancha', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    nombre: {
        type: DataTypes.STRING(100),
        allowNull: false,
        validate: {
            notEmpty: {
                msg: 'El nombre de la cancha no puede estar vacío'
            },
            len: {
                args: [2, 100],
                msg: 'El nombre debe tener entre 2 y 100 caracteres'
            }
        }
    },
    tipo: {
        type: DataTypes.ENUM('fútbol', 'básquet', 'tenis', 'vóleibol', 'pádel', 'squash', 'otro'),
        allowNull: false,
        validate: {
            notEmpty: {
                msg: 'El tipo de cancha es obligatorio'
            }
        }
    },
    ubicacion: {
        type: DataTypes.STRING(200),
        allowNull: false,
        validate: {
            notEmpty: {
                msg: 'La ubicación no puede estar vacía'
            }
        }
    },
    descripcion: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    capacidad: {
        type: DataTypes.INTEGER,
        allowNull: false,
        validate: {
            min: {
                args: [2],
                msg: 'La capacidad mínima es de 2 personas'
            },
            max: {
                args: [50],
                msg: 'La capacidad máxima es de 50 personas'
            }
        }
    },
    horaApertura: {
        type: DataTypes.TIME,
        allowNull: false,
        defaultValue: '06:00:00'
    },
    horaCierre: {
        type: DataTypes.TIME,
        allowNull: false,
        defaultValue: '22:00:00'
    },
    activa: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
        allowNull: false
    },
    mantenimiento: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
        allowNull: false
    },
    imagen: {
        type: DataTypes.STRING(500),
        allowNull: true,
        validate: {
            isUrl: {
                msg: 'Debe ser una URL válida'
            }
        }
    }
}, {
    tableName: 'canchas',
    timestamps: true,
    createdAt: 'fechaCreacion',
    updatedAt: 'fechaActualizacion'
});

module.exports = Cancha;
