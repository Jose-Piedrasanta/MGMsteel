document.addEventListener('DOMContentLoaded', function() {
    console.log('✅ Producto-Carrito.js cargado');

    // ========================================
    // FUNCIONALIDADES DEL CATÁLOGO
    // ========================================

    // Búsqueda de productos
    const searchInput = document.getElementById('search-input');
    if (searchInput) {
        searchInput.addEventListener('input', function() {
            const searchTerm = this.value.toLowerCase();
            filtrarProductos();
        });
    }

    // Filtros por categoría
    const filtrosBtns = document.querySelectorAll('.filtro-btn');
    filtrosBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            // Remover clase active de todos
            filtrosBtns.forEach(b => b.classList.remove('active'));
            // Agregar clase active al clickeado
            this.classList.add('active');
            
            filtrarProductos();
        });
    });

    // Ordenar productos
    const ordenarSelect = document.getElementById('ordenar-select');
    if (ordenarSelect) {
        ordenarSelect.addEventListener('change', function() {
            ordenarProductos(this.value);
        });
    }

    // Función para filtrar productos
    function filtrarProductos() {
        const searchTerm = searchInput ? searchInput.value.toLowerCase() : '';
        const categoriaActiva = document.querySelector('.filtro-btn.active');
        const categoria = categoriaActiva ? categoriaActiva.getAttribute('data-categoria') : 'todas';
        
        const productos = document.querySelectorAll('.producto-card');
        
        productos.forEach(producto => {
            const nombre = producto.getAttribute('data-nombre') || '';
            const productoCategoria = producto.getAttribute('data-categoria') || '';
            
            const coincideBusqueda = nombre.includes(searchTerm);
            const coincideCategoria = categoria === 'todas' || productoCategoria === categoria;
            
            if (coincideBusqueda && coincideCategoria) {
                producto.style.display = 'block';
                setTimeout(() => {
                    producto.style.opacity = '1';
                    producto.style.transform = 'scale(1)';
                }, 10);
            } else {
                producto.style.opacity = '0';
                producto.style.transform = 'scale(0.9)';
                setTimeout(() => {
                    producto.style.display = 'none';
                }, 300);
            }
        });
    }

    // Función para ordenar productos
    function ordenarProductos(criterio) {
        const grid = document.getElementById('productos-grid');
        if (!grid) return;
        
        const productos = Array.from(grid.querySelectorAll('.producto-card'));
        
        productos.sort((a, b) => {
            switch(criterio) {
                case 'precio-asc':
                    return parseFloat(a.getAttribute('data-precio')) - parseFloat(b.getAttribute('data-precio'));
                case 'precio-desc':
                    return parseFloat(b.getAttribute('data-precio')) - parseFloat(a.getAttribute('data-precio'));
                case 'nombre':
                    return a.getAttribute('data-nombre').localeCompare(b.getAttribute('data-nombre'));
                case 'destacado':
                default:
                    // Los destacados primero
                    const aDestacado = a.querySelector('.badge-destacado') ? 1 : 0;
                    const bDestacado = b.querySelector('.badge-destacado') ? 1 : 0;
                    return bDestacado - aDestacado;
            }
        });
        
        // Reordenar en el DOM
        productos.forEach(producto => {
            grid.appendChild(producto);
        });
        
        // Animar
        productos.forEach((producto, index) => {
            producto.style.opacity = '0';
            producto.style.transform = 'translateY(20px)';
            setTimeout(() => {
                producto.style.transition = 'all 0.5s ease';
                producto.style.opacity = '1';
                producto.style.transform = 'translateY(0)';
            }, 50 * index);
        });
    }

    // Animación de entrada de productos en catálogo
    const productosCards = document.querySelectorAll('.producto-card');
    productosCards.forEach((card, index) => {
        card.style.opacity = '0';
        card.style.transform = 'translateY(30px)';
        
        setTimeout(() => {
            card.style.transition = 'all 0.6s ease';
            card.style.opacity = '1';
            card.style.transform = 'translateY(0)';
        }, 100 * index);
    });

    // ========================================
    // FUNCIONALIDADES DEL DETALLE DEL PRODUCTO
    // ========================================

    // Cambiar imagen principal al hacer clic en thumbnail
    const thumbnails = document.querySelectorAll('.thumbnail');
    const imagenPrincipal = document.getElementById('imagen-principal');
    
    thumbnails.forEach(thumb => {
        thumb.addEventListener('click', function() {
            // Remover clase active de todos
            thumbnails.forEach(t => t.classList.remove('active'));
            // Agregar clase active al clickeado
            this.classList.add('active');
            
            // Cambiar imagen principal con animación
            if (imagenPrincipal) {
                imagenPrincipal.style.opacity = '0';
                setTimeout(() => {
                    imagenPrincipal.src = this.src;
                    imagenPrincipal.style.opacity = '1';
                }, 300);
            }
        });
    });

    // Control de cantidad en detalle del producto
    const btnCantidadMenos = document.querySelector('.btn-cantidad-menos');
    const btnCantidadMas = document.querySelector('.btn-cantidad-mas');
    const cantidadInput = document.getElementById('cantidad-input');

    if (btnCantidadMenos && cantidadInput) {
        btnCantidadMenos.addEventListener('click', function() {
            let cantidad = parseInt(cantidadInput.value);
            if (cantidad > 1) {
                cantidadInput.value = cantidad - 1;
            }
        });
    }

    if (btnCantidadMas && cantidadInput) {
        btnCantidadMas.addEventListener('click', function() {
            let cantidad = parseInt(cantidadInput.value);
            const max = parseInt(cantidadInput.max);
            if (cantidad < max) {
                cantidadInput.value = cantidad + 1;
            }
        });
    }

    // Validar cantidad al escribir directamente
    if (cantidadInput) {
        cantidadInput.addEventListener('change', function() {
            let cantidad = parseInt(this.value);
            const min = parseInt(this.min) || 1;
            const max = parseInt(this.max) || 99;
            
            if (cantidad < min) {
                this.value = min;
            } else if (cantidad > max) {
                this.value = max;
            }
        });
    }

    // Botón "Comprar Ahora"
    const btnComprarAhora = document.querySelector('.btn-comprar-ahora');
    if (btnComprarAhora) {
        btnComprarAhora.addEventListener('click', function(e) {
            e.preventDefault();
            
            // Primero agregar al carrito
            const form = document.querySelector('.form-agregar-carrito-detalle');
            if (form) {
                const formData = new FormData(form);
                
                // Enviar formulario mediante fetch
                fetch('/carrito/agregar', {
                    method: 'POST',
                    body: new URLSearchParams(formData)
                }).then(response => {
                    if (response.ok) {
                        // Redirigir a checkout
                        window.location.href = '/checkout';
                    }
                }).catch(error => {
                    console.error('Error:', error);
                    alert('Error al agregar al carrito');
                });
            }
        });
    }

    // Botón "Notificarme"
    const btnNotificar = document.querySelector('.btn-notificar');
    if (btnNotificar) {
        btnNotificar.addEventListener('click', function() {
            alert('📧 Te notificaremos cuando este producto esté disponible nuevamente.');
        });
    }

    // ========================================
    // FUNCIONALIDADES DEL CARRITO - BOTONES DE CANTIDAD
    // ========================================

    const btnMenos = document.querySelectorAll('.btn-menos');
    const btnMas = document.querySelectorAll('.btn-mas');
    const inputsCantidad = document.querySelectorAll('.input-cantidad');

    // Función para actualizar cantidad en el carrito
    function actualizarCantidad(idCarrito, nuevaCantidad) {
        const form = document.querySelector(`input[name="id_carrito"][value="${idCarrito}"]`).closest('form');
        const input = form.querySelector('.input-cantidad');
        
        if (nuevaCantidad < 1) {
            nuevaCantidad = 1;
        }
        
        input.value = nuevaCantidad;
        form.submit();
    }

    // Botón menos en carrito
    btnMenos.forEach(btn => {
        btn.addEventListener('click', function() {
            const idCarrito = this.getAttribute('data-id');
            const form = this.closest('.cantidad-form');
            const input = form.querySelector('.input-cantidad');
            const cantidadActual = parseInt(input.value);
            
            if (cantidadActual > 1) {
                actualizarCantidad(idCarrito, cantidadActual - 1);
            }
        });
    });

    // Botón más en carrito
    btnMas.forEach(btn => {
        btn.addEventListener('click', function() {
            const idCarrito = this.getAttribute('data-id');
            const form = this.closest('.cantidad-form');
            const input = form.querySelector('.input-cantidad');
            const cantidadActual = parseInt(input.value);
            
            if (cantidadActual < 99) {
                actualizarCantidad(idCarrito, cantidadActual + 1);
            }
        });
    });

    // Cambio manual del input en carrito
    inputsCantidad.forEach(input => {
        input.addEventListener('change', function() {
            const idCarrito = this.getAttribute('data-id');
            let cantidad = parseInt(this.value);
            
            if (isNaN(cantidad) || cantidad < 1) {
                cantidad = 1;
            }
            if (cantidad > 99) {
                cantidad = 99;
            }
            
            actualizarCantidad(idCarrito, cantidad);
        });

        // Prevenir que escriban letras
        input.addEventListener('keypress', function(e) {
            if (!/[0-9]/.test(e.key) && e.key !== 'Enter') {
                e.preventDefault();
            }
        });
    });

    // ========================================
    // FUNCIONALIDADES COMPARTIDAS
    // ========================================

    // Animación de botones de agregar al carrito
    const botonesAgregar = document.querySelectorAll('.btn-agregar-carrito, .btn-agregar-carrito-grande');
    botonesAgregar.forEach(btn => {
        btn.addEventListener('click', function(e) {
            // Efecto de clic
            this.style.transform = 'scale(0.95)';
            setTimeout(() => {
                this.style.transform = 'scale(1)';
            }, 150);
        });
    });

    // Confirmación al agregar al carrito (feedback visual)
    const formsAgregar = document.querySelectorAll('.form-agregar-carrito, .form-agregar-carrito-detalle');
    formsAgregar.forEach(form => {
        form.addEventListener('submit', function(e) {
            const btn = this.querySelector('button[type="submit"]');
            if (btn) {
                const originalText = btn.innerHTML;
                btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Agregando...';
                btn.disabled = true;
                
                // El formulario se enviará normalmente
                // La animación se verá antes de la redirección
            }
        });
    });

    // Animación de entrada para página de detalle
    const productoDetalle = document.querySelector('.producto-detalle');
    if (productoDetalle) {
        productoDetalle.style.opacity = '0';
        productoDetalle.style.transform = 'translateY(30px)';
        
        setTimeout(() => {
            productoDetalle.style.transition = 'all 0.6s ease';
            productoDetalle.style.opacity = '1';
            productoDetalle.style.transform = 'translateY(0)';
        }, 100);
    }

    // Scroll suave para breadcrumb
    const breadcrumbLinks = document.querySelectorAll('.breadcrumb a');
    breadcrumbLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            // Permitir navegación normal
            // Solo agregar efecto visual
            this.style.transform = 'scale(0.95)';
            setTimeout(() => {
                this.style.transform = 'scale(1)';
            }, 150);
        });
    });

    // Auto-ocultar alertas
    const alerts = document.querySelectorAll('.alert');
    alerts.forEach(alert => {
        setTimeout(() => {
            alert.style.transition = 'all 0.5s ease';
            alert.style.opacity = '0';
            alert.style.transform = 'translateY(-20px)';
            setTimeout(() => alert.remove(), 500);
        }, 5000);
    });

    console.log('✅ Todas las funcionalidades de producto y carrito cargadas');
});