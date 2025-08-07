const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/sequalize.config');

const Usuario = sequelize.define('Usuario', {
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
                msg: 'El nombre no puede estar vacío'
            },
            len: {
                args: [2, 100],
                msg: 'El nombre debe tener entre 2 y 100 caracteres'
            }
        }
    },
    apellido: {
        type: DataTypes.STRING(100),
        allowNull: false,
        validate: {
            notEmpty: {
                msg: 'El apellido no puede estar vacío'
            },
            len: {
                args: [2, 100],
                msg: 'El apellido debe tener entre 2 y 100 caracteres'
            }
        }
    },
    email: {
        type: DataTypes.STRING(150),
        allowNull: false,
        unique: {
            msg: 'Este email ya está registrado'
        },
        validate: {
            isEmail: {
                msg: 'Debe ser un email válido'
            }
        }
    },
    telefono: {
        type: DataTypes.STRING(15),
        allowNull: true,
        validate: {
            is: {
                args: /^[0-9+\-\s()]*$/,
                msg: 'El teléfono solo puede contener números, espacios, guiones, paréntesis y el símbolo +'
            }
        }
    },
    cedula: {
        type: DataTypes.STRING(20),
        allowNull: false,
        unique: {
            msg: 'Esta cédula ya está registrada'
        },
        validate: {
            notEmpty: {
                msg: 'La cédula no puede estar vacía'
            }
        }
    },
    password: {
        type: DataTypes.STRING(255),
        allowNull: false,
        validate: {
            notEmpty: {
                msg: 'La contraseña no puede estar vacía'
            },
            len: {
                args: [6, 255],
                msg: 'La contraseña debe tener al menos 6 caracteres'
            }
        }
    },
    rol: {
        type: DataTypes.ENUM('usuario', 'administrador'),
        defaultValue: 'usuario',
        allowNull: false
    },
    activo: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
        allowNull: false
    }
}, {
    tableName: 'usuarios',
    timestamps: true,
    createdAt: 'fechaCreacion',
    updatedAt: 'fechaActualizacion'
});

module.exports = Usuario;
