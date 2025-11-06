document.addEventListener('DOMContentLoaded', function() {
    console.log('✅ Admin Productos JS cargado');

    // Elementos del DOM
    const modal = document.getElementById('modal-producto');
    const btnNuevoProducto = document.getElementById('btn-nuevo-producto');
    const formProducto = document.getElementById('form-producto');
    const modalTitle = document.getElementById('modal-title');
    const searchInput = document.getElementById('search-productos');
    
    // Upload de imágenes
    const uploadArea = document.getElementById('upload-area');
    const inputImagen = document.getElementById('imagen');
    const previewImagen = document.getElementById('preview-imagen');
    const uploadContent = document.getElementById('upload-content');
    const btnCambiarImagen = document.getElementById('btn-cambiar-imagen');

    // Abrir modal para nuevo producto
    if (btnNuevoProducto) {
        btnNuevoProducto.addEventListener('click', function() {
            limpiarFormulario();
            modalTitle.textContent = 'Nuevo Producto';
            formProducto.action = '/admin/productos/agregar';
            document.getElementById('id_producto').value = '';
            abrirModal();
        });
    }

    // Botones de editar
    const botonesEditar = document.querySelectorAll('.btn-editar-producto');
    botonesEditar.forEach(btn => {
        btn.addEventListener('click', function() {
            const productoId = this.getAttribute('data-id');
            cargarProducto(productoId);
        });
    });

    // ========================================
    // FUNCIONALIDAD DE SUBIDA DE IMÁGENES
    // ========================================

    // Click en el área de upload
    if (uploadArea) {
        uploadArea.addEventListener('click', function() {
            inputImagen.click();
        });
    }

    // Cuando se selecciona un archivo
    if (inputImagen) {
        inputImagen.addEventListener('change', function(e) {
            const file = e.target.files[0];
            if (file) {
                mostrarVistaPrevia(file);
            }
        });
    }

    // Drag and Drop
    if (uploadArea) {
        uploadArea.addEventListener('dragover', function(e) {
            e.preventDefault();
            this.classList.add('dragover');
        });

        uploadArea.addEventListener('dragleave', function(e) {
            e.preventDefault();
            this.classList.remove('dragover');
        });

        uploadArea.addEventListener('drop', function(e) {
            e.preventDefault();
            this.classList.remove('dragover');
            
            const file = e.dataTransfer.files[0];
            if (file && file.type.startsWith('image/')) {
                // Asignar el archivo al input
                const dataTransfer = new DataTransfer();
                dataTransfer.items.add(file);
                inputImagen.files = dataTransfer.files;
                
                mostrarVistaPrevia(file);
            } else {
                alert('Por favor, sube solo archivos de imagen (JPG, PNG, WEBP)');
            }
        });
    }

    // Botón cambiar imagen
    if (btnCambiarImagen) {
        btnCambiarImagen.addEventListener('click', function(e) {
            e.stopPropagation();
            inputImagen.click();
        });
    }

    // Función para mostrar vista previa
    function mostrarVistaPrevia(file) {
        // Validar tamaño (5MB máximo)
        if (file.size > 5 * 1024 * 1024) {
            alert('La imagen es demasiado grande. Máximo 5MB.');
            return;
        }

        // Validar tipo
        if (!file.type.startsWith('image/')) {
            alert('Por favor, sube solo archivos de imagen.');
            return;
        }

        const reader = new FileReader();
        reader.onload = function(e) {
            previewImagen.src = e.target.result;
            previewImagen.style.display = 'block';
            uploadContent.style.display = 'none';
            btnCambiarImagen.style.display = 'inline-block';
        };
        reader.readAsDataURL(file);
    }

    // ========================================
    // BÚSQUEDA DE PRODUCTOS
    // ========================================

    if (searchInput) {
        searchInput.addEventListener('input', function() {
            const searchTerm = this.value.toLowerCase();
            const filas = document.querySelectorAll('.data-table tbody tr[data-nombre]');
            
            filas.forEach(fila => {
                const nombre = fila.getAttribute('data-nombre');
                if (nombre.includes(searchTerm)) {
                    fila.style.display = '';
                } else {
                    fila.style.display = 'none';
                }
            });
        });
    }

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

    // Animación de entrada de filas
    const filas = document.querySelectorAll('.data-table tbody tr');
    filas.forEach((fila, index) => {
        fila.style.opacity = '0';
        fila.style.transform = 'translateX(-20px)';
        
        setTimeout(() => {
            fila.style.transition = 'all 0.4s ease';
            fila.style.opacity = '1';
            fila.style.transform = 'translateX(0)';
        }, 50 * index);
    });
});

// Función para abrir modal
function abrirModal() {
    const modal = document.getElementById('modal-producto');
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

// Función para cerrar modal
function cerrarModal() {
    const modal = document.getElementById('modal-producto');
    modal.classList.remove('active');
    document.body.style.overflow = 'auto';
    limpiarFormulario();
}

// Función para limpiar formulario
function limpiarFormulario() {
    const form = document.getElementById('form-producto');
    if (form) {
        form.reset();
        document.getElementById('id_producto').value = '';
        document.getElementById('imagen_actual').value = '';
        document.getElementById('activo').checked = true;
        document.getElementById('destacado').checked = false;
        
        // Limpiar preview de imagen
        const previewImagen = document.getElementById('preview-imagen');
        const uploadContent = document.getElementById('upload-content');
        const btnCambiarImagen = document.getElementById('btn-cambiar-imagen');
        
        if (previewImagen) {
            previewImagen.style.display = 'none';
            previewImagen.src = '';
        }
        if (uploadContent) {
            uploadContent.style.display = 'block';
        }
        if (btnCambiarImagen) {
            btnCambiarImagen.style.display = 'none';
        }
    }
}

// Función para cargar datos del producto (editar)
function cargarProducto(productoId) {
    console.log('Cargando producto ID:', productoId);
    
    fetch(`/admin/productos/obtener/${productoId}`)
        .then(response => response.json())
        .then(producto => {
            console.log('Producto cargado:', producto);
            
            // Llenar el formulario
            document.getElementById('id_producto').value = producto.id_producto;
            document.getElementById('nombre_producto').value = producto.nombre_producto;
            document.getElementById('id_categoria').value = producto.id_categoria || '';
            document.getElementById('material').value = producto.material || '';
            document.getElementById('precio').value = producto.precio;
            document.getElementById('precio_descuento').value = producto.precio_descuento || '';
            document.getElementById('stock_disponible').value = producto.stock_disponible;
            document.getElementById('descripcion').value = producto.descripcion || '';
            document.getElementById('destacado').checked = producto.destacado;
            document.getElementById('activo').checked = producto.activo;
            document.getElementById('imagen_actual').value = producto.imagen_url || '';
            
            // Mostrar imagen actual si existe
            if (producto.imagen_url) {
                const previewImagen = document.getElementById('preview-imagen');
                const uploadContent = document.getElementById('upload-content');
                const btnCambiarImagen = document.getElementById('btn-cambiar-imagen');
                
                previewImagen.src = producto.imagen_url;
                previewImagen.style.display = 'block';
                uploadContent.style.display = 'none';
                btnCambiarImagen.style.display = 'inline-block';
            }
            
            // Cambiar título y action del formulario
            document.getElementById('modal-title').textContent = 'Editar Producto';
            document.getElementById('form-producto').action = '/admin/productos/editar';
            
            abrirModal();
        })
        .catch(error => {
            console.error('Error al cargar producto:', error);
            alert('Error al cargar los datos del producto');
        });
}

// Cerrar modal al hacer clic fuera
document.addEventListener('click', function(e) {
    const modal = document.getElementById('modal-producto');
    if (e.target === modal) {
        cerrarModal();
    }
});

// Cerrar modal con tecla ESC
document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
        cerrarModal();
    }
});