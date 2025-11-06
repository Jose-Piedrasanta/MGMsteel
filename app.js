require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const session = require('express-session');
const path = require('path');
const bcrypt = require('bcrypt');
const pool = require('./db');
const multer = require('multer');
const fs = require('fs');

const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy; // <--- Aquí puede fallar si GOOGLE_CLIENT_ID es undefined

const app = express();
const PORT = process.env.PORT || 3000;

// ========================================
// CONFIGURACIÓN DE MULTER PARA SUBIR IMÁGENES
// ========================================
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        const uploadDir = path.join(__dirname, 'public/images/productos');
        
        // Crear directorio si no existe
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }
        
        cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const ext = path.extname(file.originalname);
        cb(null, 'producto-' + uniqueSuffix + ext);
    }
});

const upload = multer({
    storage: storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB máximo
    fileFilter: function (req, file, cb) {
        const allowedTypes = /jpeg|jpg|png|webp/;
        const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
        const mimetype = allowedTypes.test(file.mimetype);
        
        if (mimetype && extname) {
            return cb(null, true);
        } else {
            cb(new Error('Solo se permiten imágenes (JPG, PNG, WEBP)'));
        }
    }
});

// ========================================
// CONFIGURACIÓN DE EJS
// ========================================
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// ========================================
// MIDDLEWARE
// ========================================
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

// Configuración de sesiones
app.use(session({
    secret: process.env.SESSION_SECRET || 'mgm-steel-secret-key-2025',
    resave: false,
    saveUninitialized: false,
    cookie: { 
        secure: false,
        maxAge: 24 * 60 * 60 * 1000
    }
}));

// ========================================
// CONFIGURACIÓN DE PASSPORT
// ========================================
app.use(passport.initialize());
app.use(passport.session());

// Configurar estrategia de Google OAuth
passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: process.env.GOOGLE_CALLBACK_URL
}, async (accessToken, refreshToken, profile, done) => {
    console.log('\n========================================');
    console.log('🔐 AUTENTICACIÓN CON GOOGLE');
    console.log('========================================');
    console.log('Google ID:', profile.id);
    console.log('Email:', profile.emails[0].value);
    console.log('Nombre:', profile.displayName);
    
    try {
        // Buscar si el usuario ya existe por Google ID
        let result = await pool.query(
            'SELECT * FROM usuarios WHERE google_id = $1',
            [profile.id]
        );
        
        let usuario;
        
        if (result.rows.length > 0) {
            // Usuario existe, hacer login
            usuario = result.rows[0];
            console.log('✅ Usuario existente encontrado');
        } else {
            // Buscar si existe un usuario con ese email
            result = await pool.query(
                'SELECT * FROM usuarios WHERE email = $1',
                [profile.emails[0].value]
            );
            
            if (result.rows.length > 0) {
                // Vincular cuenta existente con Google
                usuario = result.rows[0];
                await pool.query(
                    'UPDATE usuarios SET google_id = $1 WHERE id_usuario = $2',
                    [profile.id, usuario.id_usuario]
                );
                console.log('✅ Cuenta existente vinculada con Google');
            } else {
                // Crear nuevo usuario
                const nombres = profile.displayName.split(' ');
                const nombre = nombres[0];
                const apellido = nombres.slice(1).join(' ') || '';
                
                result = await pool.query(
                    `INSERT INTO usuarios (nombre, apellido, email, google_id, password, rol, activo) 
                     VALUES ($1, $2, $3, $4, $5, 'cliente', true) 
                     RETURNING *`,
                    [nombre, apellido, profile.emails[0].value, profile.id, 'google-auth']
                );
                
                usuario = result.rows[0];
                console.log('✅ Nuevo usuario creado con Google');
            }
        }
        
        console.log('========================================\n');
        return done(null, usuario);
        
    } catch (error) {
        console.error('❌ Error en autenticación Google:', error);
        console.log('========================================\n');
        return done(error, null);
    }
}));

// Serializar usuario para la sesión
passport.serializeUser((usuario, done) => {
    done(null, usuario.id_usuario);
});

// Deserializar usuario de la sesión
passport.deserializeUser(async (id, done) => {
    try {
        const result = await pool.query(
            'SELECT id_usuario, nombre, apellido, email, telefono, fecha_registro, rol FROM usuarios WHERE id_usuario = $1',
            [id]
        );
        done(null, result.rows[0]);
    } catch (error) {
        done(error, null);
    }
});

// ========================================
// MIDDLEWARE DE AUTENTICACIÓN
// ========================================
const isAuthenticated = (req, res, next) => {
    if (req.session.user) {
        next();
    } else {
        res.redirect('/login');
    }
};

const isAdmin = (req, res, next) => {
    if (req.session.user && req.session.user.rol === 'admin') {
        next();
    } else {
        res.redirect('/login');
    }
};

// ========================================
// RUTAS PÚBLICAS
// ========================================

// Página principal
app.get('/', async (req, res) => {
    console.log('📄 Acceso a página principal');
    
    try {
        // Obtener productos destacados
        const result = await pool.query(
            `SELECT p.*, c.nombre_categoria 
             FROM productos p 
             LEFT JOIN categorias c ON p.id_categoria = c.id_categoria 
             WHERE p.activo = true AND p.destacado = true 
             ORDER BY p.fecha_agregado DESC 
             LIMIT 6`
        );
        
        res.render('principal', { 
            user: req.session.user || null,
            productos: result.rows
        });
        
    } catch (error) {
        console.error('❌ Error al cargar productos destacados:', error);
        res.render('principal', { 
            user: req.session.user || null,
            productos: []
        });
    }
});

// Página principal
app.get('/', (req, res) => {
    console.log('📄 Acceso a página principal');
    res.render('principal', { 
        user: req.session.user || null 
    });
});

// ========================================
// RUTAS DE AUTENTICACIÓN CON GOOGLE
// ========================================

// Iniciar autenticación con Google
app.get('/auth/google',
    passport.authenticate('google', { scope: ['profile', 'email'] })
);

// Callback de Google
app.get('/auth/google/callback',
    passport.authenticate('google', { failureRedirect: '/login' }),
    (req, res) => {
        console.log('\n========================================');
        console.log('✅ CALLBACK DE GOOGLE EXITOSO');
        console.log('========================================\n');
        
        // Guardar en sesión
        req.session.user = {
            id: req.user.id_usuario,
            email: req.user.email,
            nombre: req.user.nombre,
            apellido: req.user.apellido,
            telefono: req.user.telefono,
            fecha_registro: req.user.fecha_registro,
            rol: req.user.rol
        };
        
        // Redirigir según rol
        if (req.user.rol === 'admin') {
            res.redirect('/admin/dashboard');
        } else {
            res.redirect('/');
        }
    }
);

// Login - Mostrar formulario
app.get('/login', (req, res) => {
    console.log('📄 Mostrando página de login');
    
    if (req.session.user) {
        if (req.session.user.rol === 'admin') {
            return res.redirect('/admin/dashboard');
        }
        return res.redirect('/');
    }
    
    res.render('login', { error: null });
});

// Login - Procesar formulario
app.post('/login', async (req, res) => {
    console.log('\n========================================');
    console.log('🔐 PROCESANDO LOGIN CON BASE DE DATOS');
    console.log('========================================');
    
    const { email, password } = req.body;
    
    try {
        const result = await pool.query(
            'SELECT * FROM usuarios WHERE email = $1 AND activo = true',
            [email]
        );
        
        console.log('📧 Email recibido:', email);
        console.log('🔍 Usuario encontrado en BD:', result.rows.length > 0 ? 'SÍ' : 'NO');
        
        if (result.rows.length === 0) {
            console.log('❌ Usuario no encontrado');
            console.log('========================================\n');
            return res.render('login', { 
                error: 'Credenciales incorrectas' 
            });
        }
        
        const usuario = result.rows[0];
        console.log('👤 Usuario encontrado:', usuario.nombre, usuario.apellido);
        console.log('🎭 Rol:', usuario.rol);
        
        if (password !== usuario.password) {
            console.log('❌ Contraseña incorrecta');
            console.log('========================================\n');
            return res.render('login', { 
                error: 'Credenciales incorrectas' 
            });
        }
        
        req.session.user = {
            id: usuario.id_usuario,
            email: usuario.email,
            nombre: usuario.nombre,
            apellido: usuario.apellido,
            telefono: usuario.telefono,
            fecha_registro: usuario.fecha_registro,
            rol: usuario.rol
        };
        
        console.log('✅✅✅ LOGIN EXITOSO ✅✅✅');
        console.log('========================================\n');
        
        if (usuario.rol === 'admin') {
            return res.redirect('/admin/dashboard');
        } else {
            return res.redirect('/');
        }
        
    } catch (error) {
        console.error('❌ Error en el login:', error);
        res.render('login', { 
            error: 'Error en el servidor. Intenta de nuevo.' 
        });
    }
});

// ========================================
// 🔐 RUTA LOGIN CON GOOGLE (OAuth) - CÓDIGO DE DEPURACIÓN
// ========================================
app.post('/auth/google', async (req, res) => {
    console.log('\n========================================');
    console.log('🌐 PROCESANDO LOGIN CON GOOGLE');
    console.log('========================================');

    const { token } = req.body;
    
    if (!token) {
        console.log('❌ No se recibió el token de Google.');
        return res.json({ success: false, message: 'Token de Google no recibido.' });
    }

    try {
        // 1. VERIFICAR EL TOKEN CON GOOGLE
        const ticket = await client.verifyIdToken({
            idToken: token,
            audience: GOOGLE_CLIENT_ID, 
        });
        const payload = ticket.getPayload();
        
        const google_id = payload['sub']; // ID único del usuario de Google
        const email = payload['email'];
        const nombre = payload['given_name'];
        const apellido = payload['family_name'] || ''; 
        
        console.log(`✅ Token verificado. Email: ${email}, Google ID: ${google_id}`);
        
        // 2. BUSCAR USUARIO EN LA BASE DE DATOS
        let usuarioResult = await pool.query(
            'SELECT * FROM usuarios WHERE google_id = $1 OR email = $2',
            [google_id, email]
        );
        
        let usuario;

        if (usuarioResult.rows.length > 0) {
            usuario = usuarioResult.rows[0];
            console.log('🔍 Usuario encontrado en BD.');

            if (!usuario.google_id) {
                await pool.query(
                    'UPDATE usuarios SET google_id = $1 WHERE id_usuario = $2',
                    [google_id, usuario.id_usuario]
                );
                console.log('🔗 Google ID asociado a la cuenta existente.');
            }
        } else {
            // 3. REGISTRAR NUEVO USUARIO
            console.log('✨ Nuevo usuario. Registrando...');

            const insertResult = await pool.query(
                `INSERT INTO usuarios (nombre, apellido, email, google_id, rol, activo) 
                 VALUES ($1, $2, $3, $4, 'cliente', true) 
                 RETURNING id_usuario, nombre, apellido, email, telefono, fecha_registro, rol`,
                [nombre, apellido, email, google_id]
            );
            usuario = insertResult.rows[0];
            console.log('✅ Nuevo usuario registrado con ID:', usuario.id_usuario);
        }

        // 4. CREAR SESIÓN
        req.session.user = {
            id: usuario.id_usuario,
            email: usuario.email,
            nombre: usuario.nombre,
            apellido: usuario.apellido,
            telefono: usuario.telefono,
            fecha_registro: usuario.fecha_registro,
            rol: usuario.rol
        };

        // 5. RESPONDER AL CLIENTE
        const redirectUrl = usuario.rol === 'admin' ? '/admin/dashboard' : '/';

        console.log('✅✅✅ LOGIN GOOGLE EXITOSO ✅✅✅');
        console.log('Redirigiendo a:', redirectUrl);
        console.log('========================================\n');
        
        res.json({ success: true, redirectUrl: redirectUrl });

    } catch (error) {
        // 🚨 ESTO ES LO IMPORTANTE: MUESTRA EL ERROR EXACTO DE GOOGLE 🚨
        console.error('❌ ERROR CRÍTICO EN LA VERIFICACIÓN DE GOOGLE:');
        console.error('Mensaje de error:', error.message || 'Error desconocido');
        console.error('Tipo de Error:', error.code || 'No especificado');
        console.log('========================================\n');

        res.status(500).json({ 
            success: false, 
            message: 'Error en la autenticación. Revisa la terminal para ver el error de configuración de Google.' 
        });
    }
});

// Crear cuenta - Mostrar formulario
app.get('/createaccount', (req, res) => {
    if (req.session.user) {
        return res.redirect('/');
    }
    res.render('createaccount', { error: null });
});

// Crear cuenta - Procesar formulario
app.post('/createaccount', async (req, res) => {
    const { nombre, apellido, email, password, telefono } = req.body;
    
    try {
        const emailCheck = await pool.query(
            'SELECT * FROM usuarios WHERE email = $1',
            [email]
        );
        
        if (emailCheck.rows.length > 0) {
            return res.render('createaccount', { 
                error: 'Este correo electrónico ya está registrado' 
            });
        }
        
        await pool.query(
            `INSERT INTO usuarios (nombre, apellido, email, password, telefono, rol) 
             VALUES ($1, $2, $3, $4, $5, 'cliente')`,
            [nombre, apellido, email, password, telefono]
        );
        
        res.redirect('/login');
        
    } catch (error) {
        console.error('❌ Error al registrar usuario:', error);
        res.render('createaccount', { 
            error: 'Error al crear la cuenta. Intenta de nuevo.' 
        });
    }
});

// Catálogo de productos
app.get('/catalogo', async (req, res) => {
    try {
        // Obtener todas las categorías
        const categoriasResult = await pool.query(
            `SELECT c.id_categoria, c.nombre_categoria, COUNT(p.id_producto) as total_productos
             FROM categorias c
             LEFT JOIN productos p ON c.id_categoria = p.id_categoria AND p.activo = true
             GROUP BY c.id_categoria
             HAVING COUNT(p.id_producto) > 0
             ORDER BY c.nombre_categoria ASC`
        );
        
        // Obtener productos
        const productosResult = await pool.query(
            `SELECT p.*, c.nombre_categoria 
             FROM productos p 
             LEFT JOIN categorias c ON p.id_categoria = c.id_categoria 
             WHERE p.activo = true 
             ORDER BY p.destacado DESC, p.fecha_agregado DESC`
        );
        
        res.render('catalogo', { 
            user: req.session.user || null,
            productos: productosResult.rows,
            categorias: categoriasResult.rows
        });
        
    } catch (error) {
        console.error('❌ Error al cargar productos:', error);
        res.render('catalogo', { 
            user: req.session.user || null,
            productos: [],
            categorias: []
        });
    }
});

// Detalle de producto
app.get('/producto/:id', async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT p.*, c.nombre_categoria 
             FROM productos p 
             LEFT JOIN categorias c ON p.id_categoria = c.id_categoria 
             WHERE p.id_producto = $1`,
            [req.params.id]
        );
        
        if (result.rows.length === 0) {
            return res.redirect('/catalogo');
        }
        
        res.render('producto-detalle', { 
            user: req.session.user || null,
            producto: result.rows[0]
        });
        
    } catch (error) {
        console.error('❌ Error al cargar producto:', error);
        res.redirect('/catalogo');
    }
});

// ========================================
// RUTAS PROTEGIDAS - CARRITO
// ========================================

// Ver carrito
app.get('/carrito', isAuthenticated, async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT c.*, p.nombre_producto, p.descripcion_corta, p.material, p.imagen_url
             FROM carrito c
             JOIN productos p ON c.id_producto = p.id_producto
             WHERE c.id_usuario = $1
             ORDER BY c.fecha_agregado DESC`,
            [req.session.user.id]
        );
        
        const carrito = result.rows;
        
        let subtotal = 0;
        carrito.forEach(item => {
            subtotal += parseFloat(item.precio_unitario) * parseInt(item.cantidad);
        });
        
        // Sin IVA
        const envio = subtotal >= 500 ? 0 : 50;
        const total = subtotal + envio;
        
        const countResult = await pool.query(
            'SELECT COUNT(*) as count FROM carrito WHERE id_usuario = $1',
            [req.session.user.id]
        );
        const carritoCount = parseInt(countResult.rows[0].count);
        
        res.render('carrito', { 
            user: req.session.user,
            carrito: carrito,
            carritoCount: carritoCount,
            subtotal: subtotal,
            envio: envio,
            total: total,
            success: null,
            error: null
        });
        
    } catch (error) {
        console.error('❌ Error al cargar carrito:', error);
        res.render('carrito', { 
            user: req.session.user,
            carrito: [],
            carritoCount: 0,
            subtotal: 0,
            envio: 0,
            total: 0,
            success: null,
            error: 'Error al cargar el carrito'
        });
    }
});

// Agregar al carrito
app.post('/carrito/agregar', isAuthenticated, async (req, res) => {
    const { id_producto, cantidad } = req.body;
    const userId = req.session.user.id;
    
    try {
        const productoResult = await pool.query(
            'SELECT * FROM productos WHERE id_producto = $1 AND activo = true',
            [id_producto]
        );
        
        if (productoResult.rows.length === 0) {
            return res.redirect('/catalogo');
        }
        
        const producto = productoResult.rows[0];
        const precio = producto.precio_descuento || producto.precio;
        
        const carritoCheck = await pool.query(
            'SELECT * FROM carrito WHERE id_usuario = $1 AND id_producto = $2',
            [userId, id_producto]
        );
        
        if (carritoCheck.rows.length > 0) {
            const nuevaCantidad = parseInt(carritoCheck.rows[0].cantidad) + parseInt(cantidad);
            await pool.query(
                'UPDATE carrito SET cantidad = $1 WHERE id_usuario = $2 AND id_producto = $3',
                [nuevaCantidad, userId, id_producto]
            );
        } else {
            await pool.query(
                `INSERT INTO carrito (id_usuario, id_producto, cantidad, precio_unitario) 
                 VALUES ($1, $2, $3, $4)`,
                [userId, id_producto, cantidad, precio]
            );
        }
        
        res.redirect('/carrito');
        
    } catch (error) {
        console.error('❌ Error al agregar al carrito:', error);
        res.redirect('/catalogo');
    }
});

// Actualizar cantidad en carrito
app.post('/carrito/actualizar', isAuthenticated, async (req, res) => {
    const { id_carrito, cantidad } = req.body;
    
    try {
        await pool.query(
            'UPDATE carrito SET cantidad = $1 WHERE id_carrito = $2 AND id_usuario = $3',
            [cantidad, id_carrito, req.session.user.id]
        );
        res.redirect('/carrito');
    } catch (error) {
        console.error('❌ Error al actualizar cantidad:', error);
        res.redirect('/carrito');
    }
});

// Eliminar producto del carrito
app.post('/carrito/eliminar/:id', isAuthenticated, async (req, res) => {
    try {
        await pool.query(
            'DELETE FROM carrito WHERE id_carrito = $1 AND id_usuario = $2',
            [req.params.id, req.session.user.id]
        );
        res.redirect('/carrito');
    } catch (error) {
        console.error('❌ Error al eliminar producto:', error);
        res.redirect('/carrito');
    }
});

// Vaciar carrito
app.post('/carrito/vaciar', isAuthenticated, async (req, res) => {
    try {
        await pool.query(
            'DELETE FROM carrito WHERE id_usuario = $1',
            [req.session.user.id]
        );
        res.redirect('/carrito');
    } catch (error) {
        console.error('❌ Error al vaciar carrito:', error);
        res.redirect('/carrito');
    }
});

// ========================================
// OTRAS RUTAS PROTEGIDAS - USUARIOS
// ========================================

// Checkout - Mostrar página
app.get('/checkout', isAuthenticated, async (req, res) => {
    console.log('\n========================================');
    console.log('💳 ACCESO A CHECKOUT');
    console.log('========================================');
    
    try {
        // Obtener carrito
        const carritoResult = await pool.query(
            `SELECT c.*, p.nombre_producto, p.imagen_url
             FROM carrito c
             JOIN productos p ON c.id_producto = p.id_producto
             WHERE c.id_usuario = $1`,
            [req.session.user.id]
        );
        
        const carrito = carritoResult.rows;
        
        // Si el carrito está vacío, redirigir
        if (carrito.length === 0) {
            console.log('❌ Carrito vacío, redirigiendo...');
            return res.redirect('/carrito');
        }
        
        // Calcular totales
        let subtotal = 0;
        carrito.forEach(item => {
            subtotal += parseFloat(item.precio_unitario) * parseInt(item.cantidad);
        });
        
        const envio = subtotal >= 500 ? 0 : 50;
        const total = subtotal + envio;
        
        // Obtener direcciones del usuario
        const direccionesResult = await pool.query(
            `SELECT * FROM direcciones 
             WHERE id_usuario = $1 
             ORDER BY predeterminada DESC, fecha_creacion DESC`,
            [req.session.user.id]
        );
        
        // Obtener tarjetas del usuario
        const tarjetasResult = await pool.query(
            `SELECT * FROM tarjetas 
             WHERE id_usuario = $1 
             ORDER BY predeterminada DESC, fecha_creacion DESC`,
            [req.session.user.id]
        );
        
        console.log('✅ Checkout cargado correctamente');
        console.log('   - Productos en carrito:', carrito.length);
        console.log('   - Direcciones disponibles:', direccionesResult.rows.length);
        console.log('   - Tarjetas disponibles:', tarjetasResult.rows.length);
        console.log('   - Total: GTQ', total.toFixed(2));
        console.log('========================================\n');
        
        res.render('checkout', {
            user: req.session.user,
            carrito: carrito,
            direcciones: direccionesResult.rows,
            tarjetas: tarjetasResult.rows,
            subtotal: subtotal,
            envio: envio,
            total: total,
            error: null
        });
        
    } catch (error) {
        console.error('❌ Error al cargar checkout:', error);
        console.log('========================================\n');
        res.redirect('/carrito');
    }
});

// Procesar pedido CON COMPROBANTE
app.post('/checkout/procesar', isAuthenticated, upload.single('comprobante'), async (req, res) => {
    console.log('\n========================================');
    console.log('🛒 PROCESANDO PEDIDO');
    console.log('========================================');
    
    const { id_direccion, metodo_pago, notas } = req.body;
    const userId = req.session.user.id;
    
    try {
        // Validar que si es transferencia, debe tener comprobante
        if (metodo_pago === 'transferencia' && !req.file) {
            console.log('❌ Falta comprobante de pago para transferencia');
            
            // Obtener datos para volver a renderizar
            const carritoResult = await pool.query(
                `SELECT c.*, p.nombre_producto, p.imagen_url
                 FROM carrito c
                 JOIN productos p ON c.id_producto = p.id_producto
                 WHERE c.id_usuario = $1`,
                [userId]
            );
            
            const carrito = carritoResult.rows;
            let subtotal = 0;
            carrito.forEach(item => {
                subtotal += parseFloat(item.precio_unitario) * parseInt(item.cantidad);
            });
            const envio = subtotal >= 500 ? 0 : 50;
            const total = subtotal + envio;
            
            const direccionesResult = await pool.query(
                `SELECT * FROM direcciones 
                 WHERE id_usuario = $1 
                 ORDER BY predeterminada DESC, fecha_creacion DESC`,
                [userId]
            );
            
            return res.render('checkout', {
                user: req.session.user,
                carrito: carrito,
                direcciones: direccionesResult.rows,
                subtotal: subtotal,
                envio: envio,
                total: total,
                error: 'Debes subir el comprobante de pago para continuar con la transferencia'
            });
        }
        
        // Obtener carrito
        const carritoResult = await pool.query(
            `SELECT c.*, p.nombre_producto, p.stock_disponible
             FROM carrito c
             JOIN productos p ON c.id_producto = p.id_producto
             WHERE c.id_usuario = $1`,
            [userId]
        );
        
        const carrito = carritoResult.rows;
        
        if (carrito.length === 0) {
            console.log('❌ Carrito vacío');
            return res.redirect('/carrito');
        }
        
        // Verificar stock disponible
        for (const item of carrito) {
            if (item.stock_disponible < item.cantidad) {
                console.log(`❌ Stock insuficiente para: ${item.nombre_producto}`);
                return res.redirect('/checkout?error=stock');
            }
        }
        
        // Calcular totales
        let subtotal = 0;
        carrito.forEach(item => {
            subtotal += parseFloat(item.precio_unitario) * parseInt(item.cantidad);
        });
        
        const envio = subtotal >= 500 ? 0 : 50;
        const total = subtotal + envio;
        
        console.log('💰 Totales calculados:');
        console.log('   - Subtotal: GTQ', subtotal.toFixed(2));
        console.log('   - Envío: GTQ', envio.toFixed(2));
        console.log('   - Total: GTQ', total.toFixed(2));
        
        // Guardar comprobante si existe
        let comprobante_url = null;
        if (req.file) {
            comprobante_url = `/images/productos/${req.file.filename}`;
            console.log('📄 Comprobante guardado:', comprobante_url);
        }
        
        // Iniciar transacción
        await pool.query('BEGIN');

        // Generar número de pedido único
const numeroPedido = 'PED-' + Date.now();

const pedidoResult = await pool.query(
    `INSERT INTO pedidos (
        id_usuario, numero_pedido, id_direccion_envio, subtotal, costo_envio, total,
        estado, metodo_pago, notas, comprobante_pago
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
    RETURNING id_pedido`,
    [userId, numeroPedido, id_direccion, subtotal, envio, total, 'pendiente', metodo_pago, notas || null, comprobante_url]
);
        
        const idPedido = pedidoResult.rows[0].id_pedido;
        console.log('✅ Pedido creado con ID:', idPedido);
        
        // Insertar detalles del pedido y actualizar stock
        for (const item of carrito) {
            // Insertar detalle
            await pool.query(
                `INSERT INTO detalles_pedido (
                    id_pedido, id_producto, nombre_producto,
                    precio_unitario, cantidad, subtotal
                ) VALUES ($1, $2, $3, $4, $5, $6)`,
                [
                    idPedido,
                    item.id_producto,
                    item.nombre_producto,
                    item.precio_unitario,
                    item.cantidad,
                    parseFloat(item.precio_unitario) * parseInt(item.cantidad)
                ]
            );
            
            // Actualizar stock
            await pool.query(
                'UPDATE productos SET stock_disponible = stock_disponible - $1 WHERE id_producto = $2',
                [item.cantidad, item.id_producto]
            );
            
            console.log(`   - Producto agregado: ${item.nombre_producto} x${item.cantidad}`);
        }
        
        // Vaciar carrito
        await pool.query('DELETE FROM carrito WHERE id_usuario = $1', [userId]);
        console.log('🗑️  Carrito vaciado');
        
        // Confirmar transacción
        await pool.query('COMMIT');
        
        console.log('✅✅✅ PEDIDO COMPLETADO EXITOSAMENTE ✅✅✅');
        console.log('========================================\n');
        
        // Redirigir a página de confirmación
        res.redirect(`/pedido-confirmado/${idPedido}`);
        
    } catch (error) {
        // Revertir transacción en caso de error
        await pool.query('ROLLBACK');
        console.error('❌ Error al procesar pedido:', error);
        console.log('========================================\n');
        res.redirect('/checkout?error=procesamiento');
    }
});

// Página de confirmación del pedido
app.get('/pedido-confirmado/:id', isAuthenticated, async (req, res) => {
    try {
        const pedidoResult = await pool.query(
            `SELECT p.*, d.nombre_completo, d.telefono, d.direccion_linea1, 
                    d.municipio, d.departamento
             FROM pedidos p
             LEFT JOIN direcciones d ON p.id_direccion_envio = d.id_direccion
             WHERE p.id_pedido = $1 AND p.id_usuario = $2`,
            [req.params.id, req.session.user.id]
        );
        
        if (pedidoResult.rows.length === 0) {
            return res.redirect('/mis-pedidos');
        }
        
        const pedido = pedidoResult.rows[0];
        
        const detallesResult = await pool.query(
            `SELECT * FROM detalles_pedido WHERE id_pedido = $1`,
            [req.params.id]
        );
        
        res.render('pedido-confirmado', {
            user: req.session.user,
            pedido: pedido,
            detalles: detallesResult.rows
        });
        
    } catch (error) {
        console.error('❌ Error al cargar confirmación:', error);
        res.redirect('/mis-pedidos');
    }
});

// Perfil de usuario
app.get('/perfil', isAuthenticated, async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT id_usuario, nombre, apellido, email, telefono, fecha_registro, rol FROM usuarios WHERE id_usuario = $1',
            [req.session.user.id]
        );
        
        if (result.rows.length > 0) {
            res.render('perfil', { 
                user: result.rows[0],
                success: null,
                error: null
            });
        } else {
            res.redirect('/logout');
        }
    } catch (error) {
        console.error('❌ Error al cargar perfil:', error);
        res.render('perfil', { 
            user: req.session.user,
            success: null,
            error: null
        });
    }
});

// Editar perfil
app.post('/perfil/editar', isAuthenticated, async (req, res) => {
    const { nombre, apellido, email, telefono } = req.body;
    const userId = req.session.user.id;
    
    try {
        const emailCheck = await pool.query(
            'SELECT * FROM usuarios WHERE email = $1 AND id_usuario != $2',
            [email, userId]
        );
        
        if (emailCheck.rows.length > 0) {
            const userData = await pool.query(
                'SELECT id_usuario, nombre, apellido, email, telefono, fecha_registro, rol FROM usuarios WHERE id_usuario = $1',
                [userId]
            );
            return res.render('perfil', { 
                user: userData.rows[0],
                success: null,
                error: 'Este correo electrónico ya está en uso'
            });
        }
        
        await pool.query(
            `UPDATE usuarios 
             SET nombre = $1, apellido = $2, email = $3, telefono = $4 
             WHERE id_usuario = $5`,
            [nombre, apellido, email, telefono, userId]
        );
        
        req.session.user.nombre = nombre;
        req.session.user.apellido = apellido;
        req.session.user.email = email;
        req.session.user.telefono = telefono;
        
        const result = await pool.query(
            'SELECT id_usuario, nombre, apellido, email, telefono, fecha_registro, rol FROM usuarios WHERE id_usuario = $1',
            [userId]
        );
        
        res.render('perfil', { 
            user: result.rows[0],
            success: '¡Perfil actualizado exitosamente!',
            error: null
        });
        
    } catch (error) {
        console.error('❌ Error al actualizar perfil:', error);
        const userData = await pool.query(
            'SELECT id_usuario, nombre, apellido, email, telefono, fecha_registro, rol FROM usuarios WHERE id_usuario = $1',
            [userId]
        );
        res.render('perfil', { 
            user: userData.rows[0],
            success: null,
            error: 'Error al actualizar el perfil'
        });
    }
});

// Cambiar contraseña
app.post('/perfil/cambiar-password', isAuthenticated, async (req, res) => {
    const { password_actual, password_nueva, password_confirmar } = req.body;
    const userId = req.session.user.id;
    
    try {
        const result = await pool.query(
            'SELECT password FROM usuarios WHERE id_usuario = $1',
            [userId]
        );
        
        const usuario = result.rows[0];
        
        if (password_actual !== usuario.password) {
            const userData = await pool.query(
                'SELECT id_usuario, nombre, apellido, email, telefono, fecha_registro, rol FROM usuarios WHERE id_usuario = $1',
                [userId]
            );
            return res.render('perfil', { 
                user: userData.rows[0],
                success: null,
                error: 'La contraseña actual es incorrecta'
            });
        }
        
        if (password_nueva !== password_confirmar) {
            const userData = await pool.query(
                'SELECT id_usuario, nombre, apellido, email, telefono, fecha_registro, rol FROM usuarios WHERE id_usuario = $1',
                [userId]
            );
            return res.render('perfil', { 
                user: userData.rows[0],
                success: null,
                error: 'Las contraseñas nuevas no coinciden'
            });
        }
        
        await pool.query(
            'UPDATE usuarios SET password = $1 WHERE id_usuario = $2',
            [password_nueva, userId]
        );
        
        const userData = await pool.query(
            'SELECT id_usuario, nombre, apellido, email, telefono, fecha_registro, rol FROM usuarios WHERE id_usuario = $1',
            [userId]
        );
        
        res.render('perfil', { 
            user: userData.rows[0],
            success: '¡Contraseña actualizada exitosamente!',
            error: null
        });
        
    } catch (error) {
        console.error('❌ Error al cambiar contraseña:', error);
        const userData = await pool.query(
            'SELECT id_usuario, nombre, apellido, email, telefono, fecha_registro, rol FROM usuarios WHERE id_usuario = $1',
            [userId]
        );
        res.render('perfil', { 
            user: userData.rows[0],
            success: null,
            error: 'Error al cambiar la contraseña'
        });
    }
});

// Mis pedidos - Mostrar la lista de pedidos del usuario
app.get('/mis-pedidos', isAuthenticated, async (req, res) => {
    console.log('\n========================================');
    console.log('🛍️ CARGANDO MIS PEDIDOS');
    console.log('========================================');
    
    try {
        const userId = req.session.user.id;

        const pedidosResult = await pool.query(
            `SELECT 
                id_pedido, 
                numero_pedido,
                fecha_pedido, 
                total, 
                estado 
             FROM pedidos 
             WHERE id_usuario = $1
             ORDER BY fecha_pedido DESC`,
            [userId]
        );
        
        // 🚨 IMPORTANTE: Aplicar parseFloat para asegurar que 'total' sea un número
        const pedidosFormateados = pedidosResult.rows.map(pedido => ({
            ...pedido,
            total: parseFloat(pedido.total) // <--- ESTA ES LA CLAVE
        }));
        
        console.log(`✅ ${pedidosFormateados.length} pedidos cargados para el usuario ${userId}`);
        console.log('========================================\n');

        res.render('mis-pedidos', { 
            user: req.session.user,
            pedidos: pedidosFormateados, // Usar el array formateado
            success: req.query.success || null,
            error: req.query.error || null
        });
        
    } catch (error) {
        // ... (el manejo de errores se mantiene igual) ...
    }
});

// ... (resto del código de pedidos.js) ...

    // Función para abrir y cargar el modal de detalle
    async function abrirModalDetalle(id) {
        modalTitle.textContent = `Detalle del Pedido #${id}`;
        modalContent.innerHTML = '<p><i class="fas fa-spinner fa-spin"></i> Cargando detalle...</p>';
        modal.style.display = 'block';
        document.body.style.overflow = 'hidden';

        try {
            // Llamada REAL a la API del servidor
            const response = await fetch(`/api/pedido/detalle/${id}`);
            
            if (!response.ok) {
                modalContent.innerHTML = '<p class="alert alert-error"><i class="fas fa-exclamation-circle"></i> Error al cargar el detalle del pedido. Intenta de nuevo.</p>';
                return;
            }

            const data = await response.json();
            const { pedido, detalles } = data; // Desestructura la respuesta

            // Generar el HTML usando el diseño de pedido-confirmado
            modalContent.innerHTML = generarDetalleHTML(pedido, detalles); 
            
            btnReordenar.style.display = 'none'; // Ocultamos el botón de reordenar por ahora

        } catch (error) {
            console.error('Error fetching pedido detail:', error);
            modalContent.innerHTML = '<p class="alert alert-error"><i class="fas fa-exclamation-circle"></i> No se pudo conectar con el servidor para obtener el detalle.</p>';
        }
    }

// ... (resto del código de pedidos.js, incluyendo la función generarDetalleHTML) ...

// Mis direcciones
app.get('/mis-direcciones', isAuthenticated, async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT * FROM direcciones 
             WHERE id_usuario = $1 
             ORDER BY predeterminada DESC, fecha_creacion DESC`,
            [req.session.user.id]
        );
        
        res.render('mis-direcciones', { 
            user: req.session.user,
            direcciones: result.rows,
            success: null,
            error: null
        });
        
    } catch (error) {
        console.error('❌ Error al cargar direcciones:', error);
        res.render('mis-direcciones', { 
            user: req.session.user,
            direcciones: [],
            success: null,
            error: 'Error al cargar las direcciones'
        });
    }
});

// ========================================
// RUTAS PROTEGIDAS - TARJETAS
// ========================================

// Ver tarjetas
app.get('/mis-tarjetas', isAuthenticated, async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT * FROM tarjetas 
             WHERE id_usuario = $1 
             ORDER BY predeterminada DESC, fecha_creacion DESC`,
            [req.session.user.id]
        );
        
        res.render('mis-tarjetas', { 
            user: req.session.user,
            tarjetas: result.rows,
            success: null,
            error: null
        });
        
    } catch (error) {
        console.error('❌ Error al cargar tarjetas:', error);
        res.render('mis-tarjetas', { 
            user: req.session.user,
            tarjetas: [],
            success: null,
            error: 'Error al cargar las tarjetas'
        });
    }
});

// Agregar tarjeta
app.post('/tarjetas/agregar', isAuthenticated, async (req, res) => {
    console.log('\n========================================');
    console.log('💳 AGREGANDO NUEVA TARJETA');
    console.log('========================================');
    
    const {
        nombre_titular, numero_tarjeta, mes_expiracion, 
        año_expiracion, predeterminada
    } = req.body;
    
    const userId = req.session.user.id;
    
    try {
        // Obtener solo los últimos 4 dígitos
        const numeroLimpio = numero_tarjeta.replace(/\s+/g, '');
        const ultimos4 = numeroLimpio.slice(-4);
        
        // Detectar tipo de tarjeta
        let tipoTarjeta = 'otra';
        if (/^4/.test(numeroLimpio)) {
            tipoTarjeta = 'visa';
        } else if (/^5[1-5]/.test(numeroLimpio) || /^2[2-7]/.test(numeroLimpio)) {
            tipoTarjeta = 'mastercard';
        } else if (/^3[47]/.test(numeroLimpio)) {
            tipoTarjeta = 'amex';
        }
        
        // Si se marca como predeterminada, quitar predeterminada a las demás
        if (predeterminada === 'true') {
            await pool.query(
                'UPDATE tarjetas SET predeterminada = false WHERE id_usuario = $1',
                [userId]
            );
        }
        
        await pool.query(
            `INSERT INTO tarjetas (
                id_usuario, nombre_titular, numero_tarjeta, tipo_tarjeta,
                mes_expiracion, año_expiracion, predeterminada
            ) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
            [
                userId, nombre_titular, ultimos4, tipoTarjeta,
                mes_expiracion, año_expiracion, predeterminada === 'true'
            ]
        );
        
        console.log('✅ Tarjeta agregada exitosamente');
        console.log('   - Tipo:', tipoTarjeta);
        console.log('   - Últimos 4 dígitos:', ultimos4);
        console.log('========================================\n');
        
        const tarjetas = await pool.query(
            `SELECT * FROM tarjetas 
             WHERE id_usuario = $1 
             ORDER BY predeterminada DESC, fecha_creacion DESC`,
            [userId]
        );
        
        res.render('mis-tarjetas', { 
            user: req.session.user,
            tarjetas: tarjetas.rows,
            success: '¡Tarjeta agregada exitosamente!',
            error: null
        });
        
    } catch (error) {
        console.error('❌ Error al agregar tarjeta:', error);
        console.log('========================================\n');
        
        const tarjetas = await pool.query(
            `SELECT * FROM tarjetas 
             WHERE id_usuario = $1 
             ORDER BY predeterminada DESC, fecha_creacion DESC`,
            [userId]
        );
        
        res.render('mis-tarjetas', { 
            user: req.session.user,
            tarjetas: tarjetas.rows,
            success: null,
            error: 'Error al agregar tarjeta'
        });
    }
});

// Obtener tarjeta para editar
app.get('/tarjetas/obtener/:id', isAuthenticated, async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT * FROM tarjetas WHERE id_tarjeta = $1 AND id_usuario = $2',
            [req.params.id, req.session.user.id]
        );
        
        if (result.rows.length > 0) {
            res.json(result.rows[0]);
        } else {
            res.status(404).json({ error: 'Tarjeta no encontrada' });
        }
        
    } catch (error) {
        console.error('❌ Error al obtener tarjeta:', error);
        res.status(500).json({ error: 'Error al obtener tarjeta' });
    }
});

// Editar tarjeta
app.post('/tarjetas/editar', isAuthenticated, async (req, res) => {
    console.log('\n========================================');
    console.log('✏️ EDITANDO TARJETA');
    console.log('========================================');
    
    const {
        id_tarjeta, nombre_titular, mes_expiracion, 
        año_expiracion, predeterminada
    } = req.body;
    
    const userId = req.session.user.id;
    
    try {
        // Si se marca como predeterminada, quitar predeterminada a las demás
        if (predeterminada === 'true') {
            await pool.query(
                'UPDATE tarjetas SET predeterminada = false WHERE id_usuario = $1',
                [userId]
            );
        }
        
        await pool.query(
            `UPDATE tarjetas SET
                nombre_titular = $1, mes_expiracion = $2, año_expiracion = $3,
                predeterminada = $4
             WHERE id_tarjeta = $5 AND id_usuario = $6`,
            [
                nombre_titular, mes_expiracion, año_expiracion,
                predeterminada === 'true', id_tarjeta, userId
            ]
        );
        
        console.log('✅ Tarjeta actualizada exitosamente');
        console.log('========================================\n');
        
        const tarjetas = await pool.query(
            `SELECT * FROM tarjetas 
             WHERE id_usuario = $1 
             ORDER BY predeterminada DESC, fecha_creacion DESC`,
            [userId]
        );
        
        res.render('mis-tarjetas', { 
            user: req.session.user,
            tarjetas: tarjetas.rows,
            success: '¡Tarjeta actualizada exitosamente!',
            error: null
        });
        
    } catch (error) {
        console.error('❌ Error al editar tarjeta:', error);
        console.log('========================================\n');
        
        const tarjetas = await pool.query(
            `SELECT * FROM tarjetas 
             WHERE id_usuario = $1 
             ORDER BY predeterminada DESC, fecha_creacion DESC`,
            [userId]
        );
        
        res.render('mis-tarjetas', { 
            user: req.session.user,
            tarjetas: tarjetas.rows,
            success: null,
            error: 'Error al actualizar tarjeta'
        });
    }
});

// Establecer tarjeta como predeterminada
app.post('/tarjetas/predeterminada/:id', isAuthenticated, async (req, res) => {
    const userId = req.session.user.id;
    
    try {
        // Quitar predeterminada a todas
        await pool.query(
            'UPDATE tarjetas SET predeterminada = false WHERE id_usuario = $1',
            [userId]
        );
        
        // Establecer la nueva como predeterminada
        await pool.query(
            'UPDATE tarjetas SET predeterminada = true WHERE id_tarjeta = $1 AND id_usuario = $2',
            [req.params.id, userId]
        );
        
        const tarjetas = await pool.query(
            `SELECT * FROM tarjetas 
             WHERE id_usuario = $1 
             ORDER BY predeterminada DESC, fecha_creacion DESC`,
            [userId]
        );
        
        res.render('mis-tarjetas', { 
            user: req.session.user,
            tarjetas: tarjetas.rows,
            success: '¡Tarjeta predeterminada actualizada!',
            error: null
        });
        
    } catch (error) {
        console.error('❌ Error al establecer predeterminada:', error);
        
        const tarjetas = await pool.query(
            `SELECT * FROM tarjetas 
             WHERE id_usuario = $1 
             ORDER BY predeterminada DESC, fecha_creacion DESC`,
            [userId]
        );
        
        res.render('mis-tarjetas', { 
            user: req.session.user,
            tarjetas: tarjetas.rows,
            success: null,
            error: 'Error al actualizar tarjeta predeterminada'
        });
    }
});

// Eliminar tarjeta
app.post('/tarjetas/eliminar/:id', isAuthenticated, async (req, res) => {
    console.log('\n========================================');
    console.log('🗑️ ELIMINANDO TARJETA');
    console.log('========================================');
    
    const userId = req.session.user.id;
    
    try {
        await pool.query(
            'DELETE FROM tarjetas WHERE id_tarjeta = $1 AND id_usuario = $2',
            [req.params.id, userId]
        );
        
        console.log('✅ Tarjeta eliminada exitosamente');
        console.log('========================================\n');
        
        const tarjetas = await pool.query(
            `SELECT * FROM tarjetas 
             WHERE id_usuario = $1 
             ORDER BY predeterminada DESC, fecha_creacion DESC`,
            [userId]
        );
        
        res.render('mis-tarjetas', { 
            user: req.session.user,
            tarjetas: tarjetas.rows,
            success: '¡Tarjeta eliminada exitosamente!',
            error: null
        });
        
    } catch (error) {
        console.error('❌ Error al eliminar tarjeta:', error);
        console.log('========================================\n');
        
        const tarjetas = await pool.query(
            `SELECT * FROM tarjetas 
             WHERE id_usuario = $1 
             ORDER BY predeterminada DESC, fecha_creacion DESC`,
            [userId]
        );
        
        res.render('mis-tarjetas', { 
            user: req.session.user,
            tarjetas: tarjetas.rows,
            success: null,
            error: 'Error al eliminar tarjeta'
        });
    }
});

// ========================================
// RUTAS ADMIN
// ========================================

// Dashboard Admin con datos reales
app.get('/admin/dashboard', isAdmin, async (req, res) => {
    console.log('\n========================================');
    console.log('📊 CARGANDO DASHBOARD ADMIN');
    console.log('========================================');
    
    try {
        // Estadísticas generales
        const stats = await pool.query(`
            SELECT 
                (SELECT COUNT(*) FROM productos) as total_productos,
                (SELECT COUNT(*) FROM productos WHERE activo = true) as productos_activos,
                (SELECT COUNT(*) FROM productos WHERE activo = false) as productos_inactivos,
                (SELECT COUNT(*) FROM productos WHERE stock_disponible < 5) as productos_bajo_stock,
                (SELECT COUNT(*) FROM usuarios WHERE rol = 'cliente') as total_clientes,
                (SELECT COUNT(*) FROM usuarios WHERE rol = 'cliente' AND activo = true) as clientes_activos,
                (SELECT COUNT(*) FROM pedidos) as total_pedidos,
                (SELECT COUNT(*) FROM pedidos WHERE estado = 'pendiente') as pedidos_pendientes,
                (SELECT COALESCE(SUM(total), 0) FROM pedidos WHERE EXTRACT(MONTH FROM fecha_pedido) = EXTRACT(MONTH FROM CURRENT_DATE)) as ventas_mes,
                (SELECT COUNT(*) FROM categorias) as total_categorias
        `);
        
        // Productos destacados (máximo 6)
        const productosDestacados = await pool.query(`
            SELECT id_producto, nombre_producto, precio, stock_disponible, imagen_url
            FROM productos
            WHERE destacado = true AND activo = true
            ORDER BY fecha_agregado DESC
            LIMIT 6
        `);
        
        // Productos con bajo stock (máximo 10)
        const productosBajoStock = await pool.query(`
            SELECT id_producto, nombre_producto, material, precio, stock_disponible
            FROM productos
            WHERE stock_disponible < 5 AND activo = true
            ORDER BY stock_disponible ASC, nombre_producto
            LIMIT 10
        `);
        
        // Últimos clientes registrados (máximo 10)
        const ultimosClientes = await pool.query(`
            SELECT id_usuario, nombre, apellido, email, telefono, fecha_registro
            FROM usuarios
            WHERE rol = 'cliente'
            ORDER BY fecha_registro DESC
            LIMIT 10
        `);
        
        // Productos por categoría
        const productosPorCategoria = await pool.query(`
            SELECT 
                COALESCE(c.nombre_categoria, 'Sin categoría') as nombre_categoria,
                COUNT(p.id_producto) as total
            FROM productos p
            LEFT JOIN categorias c ON p.id_categoria = c.id_categoria
            WHERE p.activo = true
            GROUP BY c.nombre_categoria
            ORDER BY total DESC
        `);
        
        console.log('📊 Estadísticas cargadas:');
        console.log('   - Total productos:', stats.rows[0].total_productos);
        console.log('   - Total clientes:', stats.rows[0].total_clientes);
        console.log('   - Total pedidos:', stats.rows[0].total_pedidos);
        console.log('   - Productos destacados:', productosDestacados.rows.length);
        console.log('   - Productos bajo stock:', productosBajoStock.rows.length);
        console.log('========================================\n');
        
        res.render('admin/dashboard', { 
            user: req.session.user,
            stats: stats.rows[0],
            productosDestacados: productosDestacados.rows,
            productosBajoStock: productosBajoStock.rows,
            ultimosClientes: ultimosClientes.rows,
            productosPorCategoria: productosPorCategoria.rows
        });
        
    } catch (error) {
        console.error('❌ Error al cargar dashboard:', error);
        console.log('========================================\n');
        
        // Valores por defecto en caso de error
        res.render('admin/dashboard', { 
            user: req.session.user,
            stats: { 
                total_productos: 0,
                productos_activos: 0,
                productos_inactivos: 0,
                productos_bajo_stock: 0,
                total_clientes: 0,
                clientes_activos: 0,
                total_pedidos: 0,
                pedidos_pendientes: 0,
                ventas_mes: 0,
                total_categorias: 0
            },
            productosDestacados: [],
            productosBajoStock: [],
            ultimosClientes: [],
            productosPorCategoria: []
        });
    }
});

// ========================================
// RUTAS ADMIN - PRODUCTOS
// ========================================

// Gestión de Productos - Ver lista
app.get('/admin/productos', isAdmin, async (req, res) => {
    try {
        const productos = await pool.query(
            `SELECT p.*, c.nombre_categoria 
             FROM productos p 
             LEFT JOIN categorias c ON p.id_categoria = c.id_categoria 
             ORDER BY p.id_producto DESC`
        );
        
        const categorias = await pool.query(
            'SELECT * FROM categorias ORDER BY nombre_categoria'
        );
        
        res.render('admin/productos', { 
            admin: req.session.user,
            productos: productos.rows,
            categorias: categorias.rows,
            success: null,
            error: null
        });
        
    } catch (error) {
        console.error('❌ Error al cargar productos:', error);
        res.render('admin/productos', { 
            admin: req.session.user,
            productos: [],
            categorias: [],
            success: null,
            error: 'Error al cargar productos'
        });
    }
});

// Agregar producto CON IMAGEN Y CATEGORÍA
app.post('/admin/productos/agregar', isAdmin, upload.single('imagen'), async (req, res) => {
    console.log('\n========================================');
    console.log('📦 AGREGANDO NUEVO PRODUCTO');
    console.log('========================================');
    
    const {
        nombre_producto, id_categoria, material, precio, precio_descuento,
        stock_disponible, descripcion, destacado, activo
    } = req.body;
    
    console.log('Datos recibidos:', {
        nombre_producto,
        id_categoria,
        material,
        precio,
        stock_disponible,
        imagen: req.file ? req.file.filename : 'Sin imagen'
    });
    
    try {
        // Obtener la URL de la imagen subida
        const imagen_url = req.file ? `/images/productos/${req.file.filename}` : null;
        
        console.log('Imagen URL:', imagen_url);
        console.log('Categoría ID:', id_categoria);
        
        await pool.query(
            `INSERT INTO productos (
                nombre_producto, id_categoria, material, precio, precio_descuento,
                stock_disponible, descripcion, imagen_url,
                destacado, activo
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
            [
                nombre_producto, 
                id_categoria || null, 
                material, 
                precio, 
                precio_descuento || null,
                stock_disponible, 
                descripcion, 
                imagen_url,
                destacado === 'true', 
                activo === 'true'
            ]
        );
        
        console.log('✅ Producto agregado exitosamente');
        console.log('========================================\n');
        
        const productos = await pool.query(
            `SELECT p.*, c.nombre_categoria 
             FROM productos p 
             LEFT JOIN categorias c ON p.id_categoria = c.id_categoria 
             ORDER BY p.id_producto DESC`
        );
        
        const categorias = await pool.query(
            'SELECT * FROM categorias ORDER BY nombre_categoria'
        );
        
        res.render('admin/productos', { 
            admin: req.session.user,
            productos: productos.rows,
            categorias: categorias.rows,
            success: '¡Producto agregado exitosamente!',
            error: null
        });
        
    } catch (error) {
        console.error('❌ Error al agregar producto:', error);
        console.log('========================================\n');
        
        const productos = await pool.query(
            `SELECT p.*, c.nombre_categoria 
             FROM productos p 
             LEFT JOIN categorias c ON p.id_categoria = c.id_categoria 
             ORDER BY p.id_producto DESC`
        );
        
        const categorias = await pool.query(
            'SELECT * FROM categorias ORDER BY nombre_categoria'
        );
        
        res.render('admin/productos', { 
            admin: req.session.user,
            productos: productos.rows,
            categorias: categorias.rows,
            success: null,
            error: 'Error al agregar producto: ' + error.message
        });
    }
});

// Obtener producto para editar
app.get('/admin/productos/obtener/:id', isAdmin, async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT * FROM productos WHERE id_producto = $1',
            [req.params.id]
        );
        
        if (result.rows.length > 0) {
            res.json(result.rows[0]);
        } else {
            res.status(404).json({ error: 'Producto no encontrado' });
        }
        
    } catch (error) {
        console.error('❌ Error al obtener producto:', error);
        res.status(500).json({ error: 'Error al obtener producto' });
    }
});

// Editar producto CON IMAGEN Y CATEGORÍA
app.post('/admin/productos/editar', isAdmin, upload.single('imagen'), async (req, res) => {
    console.log('\n========================================');
    console.log('✏️ EDITANDO PRODUCTO');
    console.log('========================================');
    
    const {
        id_producto, nombre_producto, id_categoria, material, precio, precio_descuento,
        stock_disponible, descripcion, destacado, activo, imagen_actual
    } = req.body;
    
    console.log('ID Producto:', id_producto);
    console.log('Categoría ID:', id_categoria);
    console.log('Nueva imagen:', req.file ? req.file.filename : 'Sin cambios');
    
    try {
        // Si se subió nueva imagen, usar esa; si no, mantener la actual
        const imagen_url = req.file ? `/images/productos/${req.file.filename}` : imagen_actual;
        
        // Si hay nueva imagen, eliminar la anterior
        if (req.file && imagen_actual && imagen_actual.startsWith('/images/productos/')) {
            const oldImagePath = path.join(__dirname, 'public', imagen_actual);
            if (fs.existsSync(oldImagePath)) {
                fs.unlinkSync(oldImagePath);
                console.log('🗑️ Imagen anterior eliminada');
            }
        }
        
        await pool.query(
            `UPDATE productos SET
                nombre_producto = $1, id_categoria = $2, material = $3, precio = $4, precio_descuento = $5,
                stock_disponible = $6, descripcion = $7, imagen_url = $8,
                destacado = $9, activo = $10
             WHERE id_producto = $11`,
            [
                nombre_producto, 
                id_categoria || null, 
                material, 
                precio, 
                precio_descuento || null,
                stock_disponible, 
                descripcion, 
                imagen_url,
                destacado === 'true', 
                activo === 'true', 
                id_producto
            ]
        );
        
        console.log('✅ Producto actualizado exitosamente');
        console.log('========================================\n');
        
        const productos = await pool.query(
            `SELECT p.*, c.nombre_categoria 
             FROM productos p 
             LEFT JOIN categorias c ON p.id_categoria = c.id_categoria 
             ORDER BY p.id_producto DESC`
        );
        
        const categorias = await pool.query(
            'SELECT * FROM categorias ORDER BY nombre_categoria'
        );
        
        res.render('admin/productos', { 
            admin: req.session.user,
            productos: productos.rows,
            categorias: categorias.rows,
            success: '¡Producto actualizado exitosamente!',
            error: null
        });
        
    } catch (error) {
        console.error('❌ Error al editar producto:', error);
        console.log('========================================\n');
        
        const productos = await pool.query(
            `SELECT p.*, c.nombre_categoria 
             FROM productos p 
             LEFT JOIN categorias c ON p.id_categoria = c.id_categoria 
             ORDER BY p.id_producto DESC`
        );
        
        const categorias = await pool.query(
            'SELECT * FROM categorias ORDER BY nombre_categoria'
        );
        
        res.render('admin/productos', { 
            admin: req.session.user,
            productos: productos.rows,
            categorias: categorias.rows,
            success: null,
            error: 'Error al actualizar producto: ' + error.message
        });
    }
});

// Eliminar producto
app.post('/admin/productos/eliminar/:id', isAdmin, async (req, res) => {
    console.log('\n========================================');
    console.log('🗑️ ELIMINANDO PRODUCTO');
    console.log('========================================');
    
    try {
        // Obtener la imagen para eliminarla
        const producto = await pool.query(
            'SELECT imagen_url FROM productos WHERE id_producto = $1',
            [req.params.id]
        );
        
        if (producto.rows.length > 0 && producto.rows[0].imagen_url) {
            const imagePath = path.join(__dirname, 'public', producto.rows[0].imagen_url);
            if (fs.existsSync(imagePath)) {
                fs.unlinkSync(imagePath);
                console.log('🗑️ Imagen eliminada');
            }
        }
        
        await pool.query(
            'DELETE FROM productos WHERE id_producto = $1',
            [req.params.id]
        );
        
        console.log('✅ Producto eliminado exitosamente');
        console.log('========================================\n');
        
        const productos = await pool.query(
            `SELECT p.*, c.nombre_categoria 
             FROM productos p 
             LEFT JOIN categorias c ON p.id_categoria = c.id_categoria 
             ORDER BY p.id_producto DESC`
        );
        
        const categorias = await pool.query(
            'SELECT * FROM categorias ORDER BY nombre_categoria'
        );
        
        res.render('admin/productos', { 
            admin: req.session.user,
            productos: productos.rows,
            categorias: categorias.rows,
            success: '¡Producto eliminado exitosamente!',
            error: null
        });
        
    } catch (error) {
        console.error('❌ Error al eliminar producto:', error);
        console.log('========================================\n');
        
        const productos = await pool.query(
            `SELECT p.*, c.nombre_categoria 
             FROM productos p 
             LEFT JOIN categorias c ON p.id_categoria = c.id_categoria 
             ORDER BY p.id_producto DESC`
        );
        
        const categorias = await pool.query(
            'SELECT * FROM categorias ORDER BY nombre_categoria'
        );
        
        res.render('admin/productos', { 
            admin: req.session.user,
            productos: productos.rows,
            categorias: categorias.rows,
            success: null,
            error: 'Error al eliminar producto: ' + error.message
        });
    }
});

// ========================================
// RUTAS ADMIN - CATEGORÍAS
// ========================================

// Ver categorías
app.get('/admin/categorias', isAdmin, async (req, res) => {
    console.log('\n========================================');
    console.log('🏷️  CARGANDO CATEGORÍAS ADMIN');
    console.log('========================================');
    
    try {
        const categoriasResult = await pool.query(
            `SELECT 
                c.id_categoria,
                c.nombre_categoria,
                c.descripcion,
                COUNT(p.id_producto) as total_productos
             FROM categorias c
             LEFT JOIN productos p ON c.id_categoria = p.id_categoria
             GROUP BY c.id_categoria
             ORDER BY c.nombre_categoria ASC`
        );
        
        console.log('✅ Categorías cargadas:', categoriasResult.rows.length);
        console.log('========================================\n');
        
        res.render('admin/admin-categorias', { 
            user: req.session.user,
            categorias: categoriasResult.rows,
            currentPage: 'categorias',
            success: null,
            error: null
        });
        
    } catch (error) {
        console.error('❌ Error al cargar categorías:', error);
        console.log('========================================\n');
        res.render('admin/admin-categorias', { 
            user: req.session.user,
            categorias: [],
            currentPage: 'categorias',
            success: null,
            error: 'Error al cargar categorías'
        });
    }
});

// Agregar categoría
app.post('/admin/categorias/agregar', isAdmin, async (req, res) => {
    console.log('\n========================================');
    console.log('➕ AGREGANDO NUEVA CATEGORÍA');
    console.log('========================================');
    
    const { nombre_categoria, descripcion } = req.body;
    
    try {
        // Verificar si ya existe
        const existe = await pool.query(
            'SELECT * FROM categorias WHERE LOWER(nombre_categoria) = LOWER($1)',
            [nombre_categoria]
        );
        
        if (existe.rows.length > 0) {
            console.log('❌ La categoría ya existe');
            
            const categoriasResult = await pool.query(
                `SELECT 
                    c.id_categoria,
                    c.nombre_categoria,
                    c.descripcion,
                    COUNT(p.id_producto) as total_productos
                 FROM categorias c
                 LEFT JOIN productos p ON c.id_categoria = p.id_categoria
                 GROUP BY c.id_categoria
                 ORDER BY c.nombre_categoria ASC`
            );
            
            return res.render('admin/admin-categorias', { 
                user: req.session.user,
                categorias: categoriasResult.rows,
                currentPage: 'categorias',
                success: null,
                error: 'Esta categoría ya existe'
            });
        }
        
        await pool.query(
            'INSERT INTO categorias (nombre_categoria, descripcion) VALUES ($1, $2)',
            [nombre_categoria, descripcion || null]
        );
        
        console.log('✅ Categoría agregada:', nombre_categoria);
        console.log('========================================\n');
        
        const categoriasResult = await pool.query(
            `SELECT 
                c.id_categoria,
                c.nombre_categoria,
                c.descripcion,
                COUNT(p.id_producto) as total_productos
             FROM categorias c
             LEFT JOIN productos p ON c.id_categoria = p.id_categoria
             GROUP BY c.id_categoria
             ORDER BY c.nombre_categoria ASC`
        );
        
        res.render('admin/admin-categorias', { 
            user: req.session.user,
            categorias: categoriasResult.rows,
            currentPage: 'categorias',
            success: '¡Categoría agregada exitosamente!',
            error: null
        });
        
    } catch (error) {
        console.error('❌ Error al agregar categoría:', error);
        console.log('========================================\n');
        
        const categoriasResult = await pool.query(
            `SELECT 
                c.id_categoria,
                c.nombre_categoria,
                c.descripcion,
                COUNT(p.id_producto) as total_productos
             FROM categorias c
             LEFT JOIN productos p ON c.id_categoria = p.id_categoria
             GROUP BY c.id_categoria
             ORDER BY c.nombre_categoria ASC`
        );
        
        res.render('admin/admin-categorias', { 
            user: req.session.user,
            categorias: categoriasResult.rows,
            currentPage: 'categorias',
            success: null,
            error: 'Error al agregar categoría'
        });
    }
});

// Obtener categoría para editar
app.get('/admin/categorias/obtener/:id', isAdmin, async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT * FROM categorias WHERE id_categoria = $1',
            [req.params.id]
        );
        
        if (result.rows.length > 0) {
            res.json(result.rows[0]);
        } else {
            res.status(404).json({ error: 'Categoría no encontrada' });
        }
        
    } catch (error) {
        console.error('❌ Error al obtener categoría:', error);
        res.status(500).json({ error: 'Error al obtener categoría' });
    }
});

// Editar categoría
app.post('/admin/categorias/editar', isAdmin, async (req, res) => {
    console.log('\n========================================');
    console.log('✏️ EDITANDO CATEGORÍA');
    console.log('========================================');
    
    const { id_categoria, nombre_categoria, descripcion } = req.body;
    
    try {
        // Verificar si el nuevo nombre ya existe en otra categoría
        const existe = await pool.query(
            'SELECT * FROM categorias WHERE LOWER(nombre_categoria) = LOWER($1) AND id_categoria != $2',
            [nombre_categoria, id_categoria]
        );
        
        if (existe.rows.length > 0) {
            console.log('❌ El nombre ya está en uso');
            
            const categoriasResult = await pool.query(
                `SELECT 
                    c.id_categoria,
                    c.nombre_categoria,
                    c.descripcion,
                    COUNT(p.id_producto) as total_productos
                 FROM categorias c
                 LEFT JOIN productos p ON c.id_categoria = p.id_categoria
                 GROUP BY c.id_categoria
                 ORDER BY c.nombre_categoria ASC`
            );
            
            return res.render('admin/admin-categorias', { 
                user: req.session.user,
                categorias: categoriasResult.rows,
                currentPage: 'categorias',
                success: null,
                error: 'Ya existe una categoría con ese nombre'
            });
        }
        
        await pool.query(
            'UPDATE categorias SET nombre_categoria = $1, descripcion = $2 WHERE id_categoria = $3',
            [nombre_categoria, descripcion || null, id_categoria]
        );
        
        console.log('✅ Categoría actualizada');
        console.log('========================================\n');
        
        const categoriasResult = await pool.query(
            `SELECT 
                c.id_categoria,
                c.nombre_categoria,
                c.descripcion,
                COUNT(p.id_producto) as total_productos
             FROM categorias c
             LEFT JOIN productos p ON c.id_categoria = p.id_categoria
             GROUP BY c.id_categoria
             ORDER BY c.nombre_categoria ASC`
        );
        
        res.render('admin/admin-categorias', { 
            user: req.session.user,
            categorias: categoriasResult.rows,
            currentPage: 'categorias',
            success: '¡Categoría actualizada exitosamente!',
            error: null
        });
        
    } catch (error) {
        console.error('❌ Error al editar categoría:', error);
        console.log('========================================\n');
        
        const categoriasResult = await pool.query(
            `SELECT 
                c.id_categoria,
                c.nombre_categoria,
                c.descripcion,
                COUNT(p.id_producto) as total_productos
             FROM categorias c
             LEFT JOIN productos p ON c.id_categoria = p.id_categoria
             GROUP BY c.id_categoria
             ORDER BY c.nombre_categoria ASC`
        );
        
        res.render('admin/admin-categorias', { 
            user: req.session.user,
            categorias: categoriasResult.rows,
            currentPage: 'categorias',
            success: null,
            error: 'Error al actualizar categoría'
        });
    }
});

// Eliminar categoría
app.post('/admin/categorias/eliminar/:id', isAdmin, async (req, res) => {
    console.log('\n========================================');
    console.log('🗑️  ELIMINANDO CATEGORÍA');
    console.log('========================================');
    
    try {
        // Verificar si tiene productos
        const productosCheck = await pool.query(
            'SELECT COUNT(*) as total FROM productos WHERE id_categoria = $1',
            [req.params.id]
        );
        
        if (parseInt(productosCheck.rows[0].total) > 0) {
            console.log('❌ No se puede eliminar: tiene productos asociados');
            
            const categoriasResult = await pool.query(
                `SELECT 
                    c.id_categoria,
                    c.nombre_categoria,
                    c.descripcion,
                    COUNT(p.id_producto) as total_productos
                 FROM categorias c
                 LEFT JOIN productos p ON c.id_categoria = p.id_categoria
                 GROUP BY c.id_categoria
                 ORDER BY c.nombre_categoria ASC`
            );
            
            return res.render('admin/admin-categorias', { 
                user: req.session.user,
                categorias: categoriasResult.rows,
                currentPage: 'categorias',
                success: null,
                error: 'No se puede eliminar una categoría con productos asociados'
            });
        }
        
        await pool.query(
            'DELETE FROM categorias WHERE id_categoria = $1',
            [req.params.id]
        );
        
        console.log('✅ Categoría eliminada exitosamente');
        console.log('========================================\n');
        
        const categoriasResult = await pool.query(
            `SELECT 
                c.id_categoria,
                c.nombre_categoria,
                c.descripcion,
                COUNT(p.id_producto) as total_productos
             FROM categorias c
             LEFT JOIN productos p ON c.id_categoria = p.id_categoria
             GROUP BY c.id_categoria
             ORDER BY c.nombre_categoria ASC`
        );
        
        res.render('admin/admin-categorias', { 
            user: req.session.user,
            categorias: categoriasResult.rows,
            currentPage: 'categorias',
            success: '¡Categoría eliminada exitosamente!',
            error: null
        });
        
    } catch (error) {
        console.error('❌ Error al eliminar categoría:', error);
        console.log('========================================\n');
        
        const categoriasResult = await pool.query(
            `SELECT 
                c.id_categoria,
                c.nombre_categoria,
                c.descripcion,
                COUNT(p.id_producto) as total_productos
             FROM categorias c
             LEFT JOIN productos p ON c.id_categoria = p.id_categoria
             GROUP BY c.id_categoria
             ORDER BY c.nombre_categoria ASC`
        );
        
        res.render('admin/admin-categorias', { 
            user: req.session.user,
            categorias: categoriasResult.rows,
            currentPage: 'categorias',
            success: null,
            error: 'Error al eliminar categoría'
        });
    }
});

// ========================================
// RUTAS ADMIN - PEDIDOS
// ========================================

// Ver pedidos - Con datos completos
app.get('/admin/pedidos', isAdmin, async (req, res) => {
    console.log('\n========================================');
    console.log('📦 CARGANDO PEDIDOS ADMIN');
    console.log('========================================');
    
    try {
        // Obtener todos los pedidos con información de usuario y dirección
        const pedidosResult = await pool.query(
            `SELECT 
                p.*,
                u.nombre as cliente_nombre,
                u.apellido as cliente_apellido,
                u.email as cliente_email,
                u.telefono as cliente_telefono,
                d.nombre_completo as direccion_nombre,
                d.telefono as direccion_telefono,
                d.direccion_linea1,
                d.direccion_linea2,
                d.municipio as direccion_municipio,
                d.departamento as direccion_departamento,
                d.codigo_postal as direccion_codigo_postal,
                d.referencias as direccion_referencias
             FROM pedidos p
             LEFT JOIN usuarios u ON p.id_usuario = u.id_usuario
             LEFT JOIN direcciones d ON p.id_direccion_envio = d.id_direccion
             ORDER BY p.fecha_pedido DESC`
        );
        
        // Para cada pedido, obtener sus detalles
        const pedidos = await Promise.all(pedidosResult.rows.map(async (pedido) => {
            const detallesResult = await pool.query(
                `SELECT * FROM detalles_pedido WHERE id_pedido = $1`,
                [pedido.id_pedido]
            );
            
            return {
                ...pedido,
                detalles: detallesResult.rows
            };
        }));
        
        console.log('✅ Pedidos cargados:', pedidos.length);
        console.log('========================================\n');
        
        res.render('admin/admin-pedidos', { 
            user: req.session.user,
            pedidos: pedidos,
            currentPage: 'pedidos'
        });
        
    } catch (error) {
        console.error('❌ Error al cargar pedidos:', error);
        console.log('========================================\n');
        res.render('admin/admin-pedidos', { 
            user: req.session.user,
            pedidos: [],
            currentPage: 'pedidos'
        });
    }
});

// Cambiar estado de pedido
app.post('/admin/pedidos/cambiar-estado', isAdmin, async (req, res) => {
    console.log('\n========================================');
    console.log('🔄 CAMBIANDO ESTADO DE PEDIDO');
    console.log('========================================');
    
    const { id_pedido, nuevo_estado } = req.body;
    
    console.log('ID Pedido:', id_pedido);
    console.log('Nuevo Estado:', nuevo_estado);
    
    try {
        await pool.query(
            'UPDATE pedidos SET estado = $1 WHERE id_pedido = $2',
            [nuevo_estado, id_pedido]
        );
        
        console.log('✅ Estado actualizado exitosamente');
        console.log('========================================\n');
        
        res.redirect('/admin/pedidos');
        
    } catch (error) {
        console.error('❌ Error al cambiar estado:', error);
        console.log('========================================\n');
        res.redirect('/admin/pedidos');
    }
});

// ========================================
// RUTAS ADMIN - USUARIOS
// ========================================

// Ver usuarios
app.get('/admin/usuarios', isAdmin, async (req, res) => {
    console.log('\n========================================');
    console.log('👥 CARGANDO USUARIOS ADMIN');
    console.log('========================================');
    
    try {
        const usuariosResult = await pool.query(
            `SELECT 
                u.id_usuario,
                u.nombre,
                u.apellido,
                u.email,
                u.telefono,
                u.rol,
                u.activo,
                u.fecha_registro,
                COUNT(p.id_pedido) as total_pedidos
             FROM usuarios u
             LEFT JOIN pedidos p ON u.id_usuario = p.id_usuario
             GROUP BY u.id_usuario
             ORDER BY u.fecha_registro DESC`
        );
        
        console.log('✅ Usuarios cargados:', usuariosResult.rows.length);
        console.log('========================================\n');
        
        res.render('admin/admin-usuarios', { 
            user: req.session.user,
            usuarios: usuariosResult.rows,
            currentPage: 'usuarios',
            success: null,
            error: null
        });
        
    } catch (error) {
        console.error('❌ Error al cargar usuarios:', error);
        console.log('========================================\n');
        res.render('admin/admin-usuarios', { 
            user: req.session.user,
            usuarios: [],
            currentPage: 'usuarios',
            success: null,
            error: 'Error al cargar usuarios'
        });
    }
});

// Obtener usuario para editar
app.get('/admin/usuarios/obtener/:id', isAdmin, async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT id_usuario, nombre, apellido, email, telefono, rol FROM usuarios WHERE id_usuario = $1',
            [req.params.id]
        );
        
        if (result.rows.length > 0) {
            res.json(result.rows[0]);
        } else {
            res.status(404).json({ error: 'Usuario no encontrado' });
        }
        
    } catch (error) {
        console.error('❌ Error al obtener usuario:', error);
        res.status(500).json({ error: 'Error al obtener usuario' });
    }
});

// Editar usuario
app.post('/admin/usuarios/editar', isAdmin, async (req, res) => {
    console.log('\n========================================');
    console.log('✏️ EDITANDO USUARIO');
    console.log('========================================');
    
    const { id_usuario, nombre, apellido, email, telefono, rol } = req.body;
    
    try {
        // Verificar si el email ya existe en otro usuario
        const emailCheck = await pool.query(
            'SELECT * FROM usuarios WHERE email = $1 AND id_usuario != $2',
            [email, id_usuario]
        );
        
        if (emailCheck.rows.length > 0) {
            console.log('❌ El email ya está en uso');
            
            const usuariosResult = await pool.query(
                `SELECT 
                    u.id_usuario,
                    u.nombre,
                    u.apellido,
                    u.email,
                    u.telefono,
                    u.rol,
                    u.activo,
                    u.fecha_registro,
                    COUNT(p.id_pedido) as total_pedidos
                 FROM usuarios u
                 LEFT JOIN pedidos p ON u.id_usuario = p.id_usuario
                 GROUP BY u.id_usuario
                 ORDER BY u.fecha_registro DESC`
            );
            
            return res.render('admin/admin-usuarios', { 
                user: req.session.user,
                usuarios: usuariosResult.rows,
                currentPage: 'usuarios',
                success: null,
                error: 'Ya existe un usuario con ese email'
            });
        }
        
        await pool.query(
            `UPDATE usuarios SET 
                nombre = $1, apellido = $2, email = $3, telefono = $4, rol = $5
             WHERE id_usuario = $6`,
            [nombre, apellido, email, telefono || null, rol, id_usuario]
        );
        
        console.log('✅ Usuario actualizado');
        console.log('========================================\n');
        
        const usuariosResult = await pool.query(
            `SELECT 
                u.id_usuario,
                u.nombre,
                u.apellido,
                u.email,
                u.telefono,
                u.rol,
                u.activo,
                u.fecha_registro,
                COUNT(p.id_pedido) as total_pedidos
             FROM usuarios u
             LEFT JOIN pedidos p ON u.id_usuario = p.id_usuario
             GROUP BY u.id_usuario
             ORDER BY u.fecha_registro DESC`
        );
        
        res.render('admin/admin-usuarios', { 
            user: req.session.user,
            usuarios: usuariosResult.rows,
            currentPage: 'usuarios',
            success: '¡Usuario actualizado exitosamente!',
            error: null
        });
        
    } catch (error) {
        console.error('❌ Error al editar usuario:', error);
        console.log('========================================\n');
        
        const usuariosResult = await pool.query(
            `SELECT 
                u.id_usuario,
                u.nombre,
                u.apellido,
                u.email,
                u.telefono,
                u.rol,
                u.activo,
                u.fecha_registro,
                COUNT(p.id_pedido) as total_pedidos
             FROM usuarios u
             LEFT JOIN pedidos p ON u.id_usuario = p.id_usuario
             GROUP BY u.id_usuario
             ORDER BY u.fecha_registro DESC`
        );
        
        res.render('admin/admin-usuarios', { 
            user: req.session.user,
            usuarios: usuariosResult.rows,
            currentPage: 'usuarios',
            success: null,
            error: 'Error al actualizar usuario'
        });
    }
});

// Desactivar usuario
app.post('/admin/usuarios/desactivar/:id', isAdmin, async (req, res) => {
    console.log('\n========================================');
    console.log('🚫 DESACTIVANDO USUARIO');
    console.log('========================================');
    
    try {
        // No permitir desactivar al usuario actual
        if (parseInt(req.params.id) === req.session.user.id) {
            console.log('❌ No puedes desactivarte a ti mismo');
            
            const usuariosResult = await pool.query(
                `SELECT 
                    u.id_usuario,
                    u.nombre,
                    u.apellido,
                    u.email,
                    u.telefono,
                    u.rol,
                    u.activo,
                    u.fecha_registro,
                    COUNT(p.id_pedido) as total_pedidos
                 FROM usuarios u
                 LEFT JOIN pedidos p ON u.id_usuario = p.id_usuario
                 GROUP BY u.id_usuario
                 ORDER BY u.fecha_registro DESC`
            );
            
            return res.render('admin/admin-usuarios', { 
                user: req.session.user,
                usuarios: usuariosResult.rows,
                currentPage: 'usuarios',
                success: null,
                error: 'No puedes desactivar tu propia cuenta'
            });
        }
        
        await pool.query(
            'UPDATE usuarios SET activo = false WHERE id_usuario = $1',
            [req.params.id]
        );
        
        console.log('✅ Usuario desactivado');
        console.log('========================================\n');
        
        const usuariosResult = await pool.query(
            `SELECT 
                u.id_usuario,
                u.nombre,
                u.apellido,
                u.email,
                u.telefono,
                u.rol,
                u.activo,
                u.fecha_registro,
                COUNT(p.id_pedido) as total_pedidos
             FROM usuarios u
             LEFT JOIN pedidos p ON u.id_usuario = p.id_usuario
             GROUP BY u.id_usuario
             ORDER BY u.fecha_registro DESC`
        );
        
        res.render('admin/admin-usuarios', { 
            user: req.session.user,
            usuarios: usuariosResult.rows,
            currentPage: 'usuarios',
            success: '¡Usuario desactivado exitosamente!',
            error: null
        });
        
    } catch (error) {
        console.error('❌ Error al desactivar usuario:', error);
        console.log('========================================\n');
        
        const usuariosResult = await pool.query(
            `SELECT 
                u.id_usuario,
                u.nombre,
                u.apellido,
                u.email,
                u.telefono,
                u.rol,
                u.activo,
                u.fecha_registro,
                COUNT(p.id_pedido) as total_pedidos
             FROM usuarios u
             LEFT JOIN pedidos p ON u.id_usuario = p.id_usuario
             GROUP BY u.id_usuario
             ORDER BY u.fecha_registro DESC`
        );
        
        res.render('admin/admin-usuarios', { 
            user: req.session.user,
            usuarios: usuariosResult.rows,
            currentPage: 'usuarios',
            success: null,
            error: 'Error al desactivar usuario'
        });
    }
});

// Activar usuario
app.post('/admin/usuarios/activar/:id', isAdmin, async (req, res) => {
    console.log('\n========================================');
    console.log('✅ ACTIVANDO USUARIO');
    console.log('========================================');
    
    try {
        await pool.query(
            'UPDATE usuarios SET activo = true WHERE id_usuario = $1',
            [req.params.id]
        );
        
        console.log('✅ Usuario activado');
        console.log('========================================\n');
        
        const usuariosResult = await pool.query(
            `SELECT 
                u.id_usuario,
                u.nombre,
                u.apellido,
                u.email,
                u.telefono,
                u.rol,
                u.activo,
                u.fecha_registro,
                COUNT(p.id_pedido) as total_pedidos
             FROM usuarios u
             LEFT JOIN pedidos p ON u.id_usuario = p.id_usuario
             GROUP BY u.id_usuario
             ORDER BY u.fecha_registro DESC`
        );
        
        res.render('admin/admin-usuarios', { 
            user: req.session.user,
            usuarios: usuariosResult.rows,
            currentPage: 'usuarios',
            success: '¡Usuario activado exitosamente!',
            error: null
        });
        
    } catch (error) {
        console.error('❌ Error al activar usuario:', error);
        console.log('========================================\n');
        
        const usuariosResult = await pool.query(
            `SELECT 
                u.id_usuario,
                u.nombre,
                u.apellido,
                u.email,
                u.telefono,
                u.rol,
                u.activo,
                u.fecha_registro,
                COUNT(p.id_pedido) as total_pedidos
             FROM usuarios u
             LEFT JOIN pedidos p ON u.id_usuario = p.id_usuario
             GROUP BY u.id_usuario
             ORDER BY u.fecha_registro DESC`
        );
        
        res.render('admin/admin-usuarios', { 
            user: req.session.user,
            usuarios: usuariosResult.rows,
            currentPage: 'usuarios',
            success: null,
            error: 'Error al activar usuario'
        });
    }
});

// ========================================
// RUTAS PROTEGIDAS - MIS PEDIDOS
// ========================================

// Ver mis pedidos
app.get('/mis-pedidos', isAuthenticated, async (req, res) => {
    console.log('\n========================================');
    console.log('📦 CARGANDO MIS PEDIDOS');
    console.log('========================================');
    
    try {
        const pedidosResult = await pool.query(
            `SELECT 
                p.id_pedido,
                p.numero_pedido,
                p.fecha_pedido,
                p.subtotal,
                p.impuestos,
                p.costo_envio,
                p.descuento,
                p.total,
                p.estado,
                p.metodo_pago,
                p.notas,
                p.estado_pago
             FROM pedidos p
             WHERE p.id_usuario = $1
             ORDER BY p.fecha_pedido DESC`,
            [req.session.user.id]
        );
        
        console.log('✅ Pedidos del usuario cargados:', pedidosResult.rows.length);
        console.log('========================================\n');
        
        res.render('mis-pedidos', { 
            user: req.session.user,
            pedidos: pedidosResult.rows,
            success: null,
            error: null
        });
        
    } catch (error) {
        console.error('❌ Error al cargar mis pedidos:', error);
        console.log('========================================\n');
        res.render('mis-pedidos', { 
            user: req.session.user,
            pedidos: [],
            success: null,
            error: 'Error al cargar tus pedidos'
        });
    }
});

// API - Obtener detalle de un pedido específico
app.get('/api/pedido/detalle/:id', isAuthenticated, async (req, res) => {
    console.log('\n========================================');
    console.log('📋 OBTENIENDO DETALLE DEL PEDIDO');
    console.log('========================================');
    
    const pedidoId = req.params.id;
    const userId = req.session.user.id;
    
    try {
        // Obtener pedido con dirección
        const pedidoResult = await pool.query(
            `SELECT 
                p.*,
                d.nombre_completo,
                d.telefono,
                d.direccion_linea1,
                d.direccion_linea2,
                d.municipio,
                d.departamento,
                d.codigo_postal
             FROM pedidos p
             LEFT JOIN direcciones d ON p.id_direccion_envio = d.id_direccion
             WHERE p.id_pedido = $1 AND p.id_usuario = $2`,
            [pedidoId, userId]
        );
        
        if (pedidoResult.rows.length === 0) {
            console.log('❌ Pedido no encontrado o no pertenece al usuario');
            return res.status(404).json({ error: 'Pedido no encontrado' });
        }
        
        const pedido = pedidoResult.rows[0];
        
        // Obtener detalles del pedido (productos)
        const detallesResult = await pool.query(
            `SELECT 
                nombre_producto,
                precio_unitario,
                cantidad,
                subtotal
             FROM detalles_pedido
             WHERE id_pedido = $1`,
            [pedidoId]
        );
        
        console.log('✅ Detalle del pedido #' + pedidoId + ' obtenido');
        console.log('   - Productos:', detallesResult.rows.length);
        console.log('========================================\n');
        
        res.json({
            pedido: pedido,
            detalles: detallesResult.rows
        });
        
    } catch (error) {
        console.error('❌ Error al obtener detalle del pedido:', error);
        console.log('========================================\n');
        res.status(500).json({ error: 'Error al obtener detalle' });
    }
});

// ========================================
// RUTAS PROTEGIDAS - DIRECCIONES
// ========================================

// Ver direcciones
app.get('/mis-direcciones', isAuthenticated, async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT * FROM direcciones 
             WHERE id_usuario = $1 
             ORDER BY predeterminada DESC, fecha_creacion DESC`,
            [req.session.user.id]
        );
        
        res.render('mis-direcciones', { 
            user: req.session.user,
            direcciones: result.rows,
            success: null,
            error: null
        });
        
    } catch (error) {
        console.error('❌ Error al cargar direcciones:', error);
        res.render('mis-direcciones', { 
            user: req.session.user,
            direcciones: [],
            success: null,
            error: 'Error al cargar las direcciones'
        });
    }
});

// Agregar dirección
app.post('/direcciones/agregar', isAuthenticated, async (req, res) => {
    console.log('\n========================================');
    console.log('📍 AGREGANDO NUEVA DIRECCIÓN');
    console.log('========================================');
    
    const {
        nombre_completo, telefono, departamento, municipio,
        direccion_linea1, direccion_linea2, codigo_postal,
        referencias, predeterminada
    } = req.body;
    
    const userId = req.session.user.id;
    
    try {
        // Si se marca como predeterminada, quitar predeterminada a las demás
        if (predeterminada === 'true') {
            await pool.query(
                'UPDATE direcciones SET predeterminada = false WHERE id_usuario = $1',
                [userId]
            );
        }
        
        await pool.query(
            `INSERT INTO direcciones (
                id_usuario, nombre_completo, telefono, departamento, municipio,
                direccion_linea1, direccion_linea2, codigo_postal,
                referencias, predeterminada
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
            [
                userId, nombre_completo, telefono, departamento, municipio,
                direccion_linea1, direccion_linea2 || null, codigo_postal || null,
                referencias || null, predeterminada === 'true'
            ]
        );
        
        console.log('✅ Dirección agregada exitosamente');
        console.log('========================================\n');
        
        const direcciones = await pool.query(
            `SELECT * FROM direcciones 
             WHERE id_usuario = $1 
             ORDER BY predeterminada DESC, fecha_creacion DESC`,
            [userId]
        );
        
        res.render('mis-direcciones', { 
            user: req.session.user,
            direcciones: direcciones.rows,
            success: '¡Dirección agregada exitosamente!',
            error: null
        });
        
    } catch (error) {
        console.error('❌ Error al agregar dirección:', error);
        console.log('========================================\n');
        
        const direcciones = await pool.query(
            `SELECT * FROM direcciones 
             WHERE id_usuario = $1 
             ORDER BY predeterminada DESC, fecha_creacion DESC`,
            [userId]
        );
        
        res.render('mis-direcciones', { 
            user: req.session.user,
            direcciones: direcciones.rows,
            success: null,
            error: 'Error al agregar dirección'
        });
    }
});

// Obtener dirección para editar
app.get('/direcciones/obtener/:id', isAuthenticated, async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT * FROM direcciones WHERE id_direccion = $1 AND id_usuario = $2',
            [req.params.id, req.session.user.id]
        );
        
        if (result.rows.length > 0) {
            res.json(result.rows[0]);
        } else {
            res.status(404).json({ error: 'Dirección no encontrada' });
        }
        
    } catch (error) {
        console.error('❌ Error al obtener dirección:', error);
        res.status(500).json({ error: 'Error al obtener dirección' });
    }
});

// Editar dirección
app.post('/direcciones/editar', isAuthenticated, async (req, res) => {
    console.log('\n========================================');
    console.log('✏️ EDITANDO DIRECCIÓN');
    console.log('========================================');
    
    const {
        id_direccion, nombre_completo, telefono, departamento, municipio,
        direccion_linea1, direccion_linea2, codigo_postal,
        referencias, predeterminada
    } = req.body;
    
    const userId = req.session.user.id;
    
    try {
        // Si se marca como predeterminada, quitar predeterminada a las demás
        if (predeterminada === 'true') {
            await pool.query(
                'UPDATE direcciones SET predeterminada = false WHERE id_usuario = $1',
                [userId]
            );
        }
        
        await pool.query(
            `UPDATE direcciones SET
                nombre_completo = $1, telefono = $2, departamento = $3, municipio = $4,
                direccion_linea1 = $5, direccion_linea2 = $6, codigo_postal = $7,
                referencias = $8, predeterminada = $9
             WHERE id_direccion = $10 AND id_usuario = $11`,
            [
                nombre_completo, telefono, departamento, municipio,
                direccion_linea1, direccion_linea2 || null, codigo_postal || null,
                referencias || null, predeterminada === 'true',
                id_direccion, userId
            ]
        );
        
        console.log('✅ Dirección actualizada exitosamente');
        console.log('========================================\n');
        
        const direcciones = await pool.query(
            `SELECT * FROM direcciones 
             WHERE id_usuario = $1 
             ORDER BY predeterminada DESC, fecha_creacion DESC`,
            [userId]
        );
        
        res.render('mis-direcciones', { 
            user: req.session.user,
            direcciones: direcciones.rows,
            success: '¡Dirección actualizada exitosamente!',
            error: null
        });
        
    } catch (error) {
        console.error('❌ Error al editar dirección:', error);
        console.log('========================================\n');
        
        const direcciones = await pool.query(
            `SELECT * FROM direcciones 
             WHERE id_usuario = $1 
             ORDER BY predeterminada DESC, fecha_creacion DESC`,
            [userId]
        );
        
        res.render('mis-direcciones', { 
            user: req.session.user,
            direcciones: direcciones.rows,
            success: null,
            error: 'Error al actualizar dirección'
        });
    }
});

// Establecer dirección como predeterminada
app.post('/direcciones/predeterminada/:id', isAuthenticated, async (req, res) => {
    const userId = req.session.user.id;
    
    try {
        // Quitar predeterminada a todas
        await pool.query(
            'UPDATE direcciones SET predeterminada = false WHERE id_usuario = $1',
            [userId]
        );
        
        // Establecer la nueva como predeterminada
        await pool.query(
            'UPDATE direcciones SET predeterminada = true WHERE id_direccion = $1 AND id_usuario = $2',
            [req.params.id, userId]
        );
        
        const direcciones = await pool.query(
            `SELECT * FROM direcciones 
             WHERE id_usuario = $1 
             ORDER BY predeterminada DESC, fecha_creacion DESC`,
            [userId]
        );
        
        res.render('mis-direcciones', { 
            user: req.session.user,
            direcciones: direcciones.rows,
            success: '¡Dirección predeterminada actualizada!',
            error: null
        });
        
    } catch (error) {
        console.error('❌ Error al establecer predeterminada:', error);
        
        const direcciones = await pool.query(
            `SELECT * FROM direcciones 
             WHERE id_usuario = $1 
             ORDER BY predeterminada DESC, fecha_creacion DESC`,
            [userId]
        );
        
        res.render('mis-direcciones', { 
            user: req.session.user,
            direcciones: direcciones.rows,
            success: null,
            error: 'Error al actualizar dirección predeterminada'
        });
    }
});

// Eliminar dirección
app.post('/direcciones/eliminar/:id', isAuthenticated, async (req, res) => {
    console.log('\n========================================');
    console.log('🗑️ ELIMINANDO DIRECCIÓN');
    console.log('========================================');
    
    const userId = req.session.user.id;
    
    try {
        await pool.query(
            'DELETE FROM direcciones WHERE id_direccion = $1 AND id_usuario = $2',
            [req.params.id, userId]
        );
        
        console.log('✅ Dirección eliminada exitosamente');
        console.log('========================================\n');
        
        const direcciones = await pool.query(
            `SELECT * FROM direcciones 
             WHERE id_usuario = $1 
             ORDER BY predeterminada DESC, fecha_creacion DESC`,
            [userId]
        );
        
        res.render('mis-direcciones', { 
            user: req.session.user,
            direcciones: direcciones.rows,
            success: '¡Dirección eliminada exitosamente!',
            error: null
        });
        
    } catch (error) {
        console.error('❌ Error al eliminar dirección:', error);
        console.log('========================================\n');
        
        const direcciones = await pool.query(
            `SELECT * FROM direcciones 
             WHERE id_usuario = $1 
             ORDER BY predeterminada DESC, fecha_creacion DESC`,
            [userId]
        );
        
        res.render('mis-direcciones', { 
            user: req.session.user,
            direcciones: direcciones.rows,
            success: null,
            error: 'Error al eliminar dirección'
        });
    }
});

// ========================================
// CERRAR SESIÓN
// ========================================
app.get('/logout', (req, res) => {
    console.log('\n========================================');
    console.log('👋 CERRANDO SESIÓN');
    console.log('Usuario:', req.session.user ? req.session.user.email : 'Desconocido');
    console.log('========================================\n');
    
    req.session.destroy((err) => {
        if (err) {
            console.log('❌ Error al cerrar sesión:', err);
        }
        res.redirect('/login');
    });
});

// ========================================
// RUTA 404
// ========================================
app.use((req, res) => {
    res.status(404).send(`
        <!DOCTYPE html>
        <html lang="es">
        <head>
            <meta charset="UTF-8">
            <title>404 - Página no encontrada</title>
            <style>
                * { margin: 0; padding: 0; box-sizing: border-box; }
                body { font-family: 'Georgia', serif; background: linear-gradient(135deg, #1a1a1a 0%, #2c2c2c 100%); color: white; display: flex; justify-content: center; align-items: center; height: 100vh; text-align: center; }
                h1 { font-size: 8rem; color: #d4af37; }
                a { display: inline-block; padding: 15px 40px; background: linear-gradient(135deg, #d4af37, #ffd700); color: #2c2c2c; text-decoration: none; border-radius: 10px; font-weight: 700; margin-top: 20px; }
            </style>
        </head>
        <body>
            <div>
                <h1>404</h1>
                <h2>Página no encontrada</h2>
                <a href="/">Volver al inicio</a>
            </div>
        </body>
        </html>
    `);
});

// ========================================
// INICIAR SERVIDOR
// ========================================
app.listen(PORT, () => {
    console.log('\n' + '='.repeat(60));
    console.log('🚀 SERVIDOR MGM STEEL INICIADO');
    console.log('='.repeat(60));
    console.log('📍 URL: http://localhost:' + PORT);
    console.log('🗄️  Base de datos: PostgreSQL - mgm_steel');
    console.log('='.repeat(60));
    console.log('🔐 CREDENCIALES DE ADMINISTRADOR:');
    console.log('   📧 Email: mgmsteel@gmail.com');
    console.log('   🔑 Password: Michelle1480');
    console.log('='.repeat(60));
    console.log('✅ Sistema listo\n');
});