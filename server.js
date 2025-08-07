require('dotenv').config();

const cors = require('cors');
const express = require('express');
const { initializeDatabase } = require('./config/sequalize.config');
const { 
  definirRelaciones, 
  sincronizarModelos, 
  inicializarDatosPrueba 
} = require('./models');

// Importar rutas
const apiRoutes = require('./routes');

const app = express();
const port = process.env.PORT || 8000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Configurar rutas
app.use('/api', apiRoutes);

// Ruta de prueba
app.get('/', (req, res) => {
  res.json({
    mensaje: 'API de Reservas de Canchas EPN',
    version: '1.0.0',
    estado: 'Funcionando correctamente',
    endpoints: {
      usuarios: '/api/usuarios',
      canchas: '/api/canchas',
      reservas: '/api/reservas'
    }
  });
});

// Función para iniciar el servidor
const startServer = async () => {
  try {
    console.log('🔄 Iniciando configuración del servidor...');
    
    // Inicializar la base de datos
    await initializeDatabase();
    
    // Definir relaciones entre modelos
    definirRelaciones();
    
    // Sincronizar modelos con la base de datos
    await sincronizarModelos();
    
    // Inicializar datos de prueba (opcional)
    await inicializarDatosPrueba();
    
    app.listen(port, () => {
      console.log(`🚀 Servidor ejecutándose en puerto ${port}`);
      console.log(`📍 URL: http://localhost:${port}`);
      console.log(`📍 API: http://localhost:${port}/api`);
      console.log('✓ Base de datos configurada correctamente');
      console.log('✓ Modelos sincronizados');
    });
    
  } catch (error) {
    console.error('❌ Error al iniciar el servidor:', error);
    process.exit(1);
  }
};

// Iniciar el servidor
startServer();
