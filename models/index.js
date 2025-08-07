const { sequelize } = require('../config/sequalize.config');

// Importar todos los modelos
const Usuario = require('./usuario.model');
const Cancha = require('./cancha.model');
const Reserva = require('./reserva.model');

// Definir todas las relaciones entre modelos
const definirRelaciones = () => {
    // Usuario - Reserva (Un usuario puede tener muchas reservas)
    Usuario.hasMany(Reserva, {
        foreignKey: 'usuarioId',
        as: 'reservas',
        onDelete: 'CASCADE'
    });

    Reserva.belongsTo(Usuario, {
        foreignKey: 'usuarioId',
        as: 'usuario'
    });

    // Cancha - Reserva (Una cancha puede tener muchas reservas)
    Cancha.hasMany(Reserva, {
        foreignKey: 'canchaId',
        as: 'reservasCancha',
        onDelete: 'CASCADE'
    });

    Reserva.belongsTo(Cancha, {
        foreignKey: 'canchaId',
        as: 'cancha'
    });

    console.log('✓ Relaciones entre modelos definidas correctamente');
};

// Función para sincronizar todos los modelos con la base de datos
const sincronizarModelos = async () => {
    try {
        await sequelize.sync({ alter: true }); // alter: true actualiza la estructura sin eliminar datos
        console.log('✓ Todos los modelos han sido sincronizados con la base de datos');
    } catch (error) {
        console.error('❌ Error al sincronizar modelos:', error);
        throw error;
    }
};

// Función para inicializar datos de prueba (opcional)
const inicializarDatosPrueba = async () => {
    try {
        // Verificar si ya existen datos
        const cantidadUsuarios = await Usuario.count();
        const cantidadCanchas = await Cancha.count();

        if (cantidadUsuarios === 0) {
            // Crear usuario administrador por defecto
            await Usuario.create({
                nombre: 'Administrador',
                apellido: 'Sistema',
                email: 'admin@epn.edu.ec',
                telefono: '0999999999',
                cedula: '1234567890',
                password: '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', // password: password
                rol: 'administrador'
            });
            console.log('✓ Usuario administrador creado');
        }

        if (cantidadCanchas === 0) {
            // Crear canchas de ejemplo
            await Cancha.bulkCreate([
                {
                    nombre: 'Cancha de Fútbol Norte',
                    tipo: 'fútbol',
                    ubicacion: 'Campus Norte - EPN',
                    descripcion: 'Cancha de césped sintético con iluminación nocturna',
                    capacidad: 22,
                    precioPorHora: 25.00,
                    horaApertura: '06:00:00',
                    horaCierre: '22:00:00'
                },
                {
                    nombre: 'Cancha de Básquet Principal',
                    tipo: 'básquet',
                    ubicacion: 'Gimnasio Principal - EPN',
                    descripcion: 'Cancha cubierta con piso de parquet',
                    capacidad: 10,
                    precioPorHora: 20.00,
                    horaApertura: '06:00:00',
                    horaCierre: '21:00:00'
                },
                {
                    nombre: 'Cancha de Tenis #1',
                    tipo: 'tenis',
                    ubicacion: 'Complejo Deportivo - EPN',
                    descripcion: 'Cancha de tenis con superficie de arcilla',
                    capacidad: 4,
                    precioPorHora: 15.00,
                    horaApertura: '07:00:00',
                    horaCierre: '19:00:00'
                }
            ]);
            console.log('✓ Canchas de ejemplo creadas');
        }
    } catch (error) {
        console.error('❌ Error al inicializar datos de prueba:', error);
    }
};

// Exportar modelos y funciones
module.exports = {
    sequelize,
    Usuario,
    Cancha,
    Reserva,
    definirRelaciones,
    sincronizarModelos,
    inicializarDatosPrueba
};
