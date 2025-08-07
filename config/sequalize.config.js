const { Sequelize } = require('sequelize');
require('dotenv').config();

const username = process.env.DB_USER || 'root';
const password = process.env.DB_PASSWORD || 'admin';
const bdd_name = process.env.DB_NAME || 'reservas_canchasEPN';
const hostName = process.env.DB_HOST || 'localhost';

// Función asíncrona para inicializar la base de datos
const initializeDatabase = async () => {
    try {
        console.log('Iniciando configuración de base de datos...');
        
        // Conexión inicial sin especificar la base de datos
        const initialSequelize = new Sequelize(`mysql://${username}:${password}@${hostName}`);
        
        // Crear la base de datos si no existe
        await initialSequelize.query(`CREATE DATABASE IF NOT EXISTS \`${bdd_name}\`;`);
        console.log('✓ BDD creada o ya existía');
        
        // Cerrar la conexión inicial
        await initialSequelize.close();
        
        // Conectar a la base de datos específica
        const sequelize = new Sequelize(bdd_name, username, password, {
            host: hostName,
            dialect: 'mysql',
            logging: false // Opcional: desactivar logs de SQL
        });
        
        // Probar la conexión
        await sequelize.authenticate();
        console.log('✓ Conexión a la base de datos establecida correctamente.');
        
        // Sincronizar modelos
        await sequelize.sync();
        console.log('✓ Base de datos sincronizada');
        
        return sequelize;
        
    } catch (error) {
        console.error('❌ Error al inicializar la BDD:', error);
        process.exit(1);
    }
};

// Crear una instancia de Sequelize para exportar (para compatibilidad)
const sequelize = new Sequelize(bdd_name, username, password, {
    host: hostName,
    dialect: 'mysql',
    logging: false
});

// Exportar tanto la instancia como la función de inicialización
module.exports = {
    sequelize,
    initializeDatabase
};