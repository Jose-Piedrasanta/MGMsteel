require('dotenv').config();
const { Pool } = require('pg');

// Configuración de la conexión a PostgreSQL usando variables de entorno
const pool = new Pool({
    user: process.env.DB_USER || 'postgres',
    host: process.env.DB_HOST || 'localhost',
    database: process.env.DB_NAME || 'mgm_steel',
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT || 5432,
});

// Probar la conexión cuando se inicie
pool.connect((err, client, release) => {
    if (err) {
        console.error('❌ Error al conectar con la base de datos:', err.stack);
        console.error('Verifica que PostgreSQL esté corriendo y que la contraseña sea correcta');
    } else {
        console.log('✅ Conexión exitosa a la base de datos PostgreSQL - MGM Steel');
        console.log('📊 Base de datos:', process.env.DB_NAME);
        release();
    }
});

// Exportar el pool
module.exports = pool;