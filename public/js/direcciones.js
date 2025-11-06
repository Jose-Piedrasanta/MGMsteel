document.addEventListener('DOMContentLoaded', function() {
    console.log('✅ Direcciones.js cargado');

    const modal = document.getElementById('modal-direccion');
    const btnNuevaDireccion = document.getElementById('btn-nueva-direccion');
    const formDireccion = document.getElementById('form-direccion');

    // ========================================
    // ABRIR MODAL - NUEVA DIRECCIÓN
    // ========================================
    if (btnNuevaDireccion) {
        btnNuevaDireccion.addEventListener('click', function() {
            document.getElementById('modal-title').textContent = 'Nueva Dirección';
            formDireccion.action = '/direcciones/agregar';
            formDireccion.reset();
            document.getElementById('id_direccion').value = '';
            modal.style.display = 'flex';
            
            setTimeout(() => {
                modal.querySelector('.modal-content').style.opacity = '1';
                modal.querySelector('.modal-content').style.transform = 'scale(1)';
            }, 10);
        });
    }

    // ========================================
    // ABRIR MODAL - EDITAR DIRECCIÓN
    // ========================================
    const botonesEditar = document.querySelectorAll('.btn-edit');
    botonesEditar.forEach(btn => {
        btn.addEventListener('click', async function() {
            const idDireccion = this.getAttribute('data-id');
            
            try {
                const response = await fetch(`/direcciones/obtener/${idDireccion}`);
                const direccion = await response.json();
                
                document.getElementById('modal-title').textContent = 'Editar Dirección';
                formDireccion.action = '/direcciones/editar';
                
                document.getElementById('id_direccion').value = direccion.id_direccion;
                document.getElementById('nombre_completo').value = direccion.nombre_completo;
                document.getElementById('telefono').value = direccion.telefono;
                document.getElementById('departamento').value = direccion.departamento;
                document.getElementById('municipio').value = direccion.municipio;
                document.getElementById('direccion_linea1').value = direccion.direccion_linea1;
                document.getElementById('direccion_linea2').value = direccion.direccion_linea2 || '';
                document.getElementById('codigo_postal').value = direccion.codigo_postal || '';
                document.getElementById('referencias').value = direccion.referencias || '';
                document.getElementById('predeterminada').checked = direccion.predeterminada;
                
                modal.style.display = 'flex';
                
                setTimeout(() => {
                    modal.querySelector('.modal-content').style.opacity = '1';
                    modal.querySelector('.modal-content').style.transform = 'scale(1)';
                }, 10);
                
            } catch (error) {
                console.error('Error al cargar dirección:', error);
                alert('Error al cargar la dirección');
            }
        });
    });

    // ========================================
    // CERRAR MODAL
    // ========================================
    window.cerrarModal = function() {
        modal.querySelector('.modal-content').style.opacity = '0';
        modal.querySelector('.modal-content').style.transform = 'scale(0.9)';
        
        setTimeout(() => {
            modal.style.display = 'none';
            formDireccion.reset();
        }, 300);
    };

    // Cerrar modal al hacer clic fuera
    if (modal) {
        modal.addEventListener('click', function(e) {
            if (e.target === modal) {
                cerrarModal();
            }
        });
    }

    // Cerrar modal con tecla ESC
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && modal && modal.style.display === 'flex') {
            cerrarModal();
        }
    });

    // ========================================
    // VALIDACIÓN DEL FORMULARIO
    // ========================================
    if (formDireccion) {
        formDireccion.addEventListener('submit', function(e) {
            const nombreCompleto = document.getElementById('nombre_completo').value.trim();
            const telefono = document.getElementById('telefono').value.trim();
            const departamento = document.getElementById('departamento').value;
            const municipio = document.getElementById('municipio').value.trim();
            const direccionLinea1 = document.getElementById('direccion_linea1').value.trim();

            if (nombreCompleto.length < 5) {
                e.preventDefault();
                alert('❌ El nombre completo debe tener al menos 5 caracteres');
                return;
            }

            if (telefono.length < 8) {
                e.preventDefault();
                alert('❌ El teléfono debe tener al menos 8 dígitos');
                return;
            }

            if (!departamento) {
                e.preventDefault();
                alert('❌ Debes seleccionar un departamento');
                return;
            }

            if (municipio.length < 3) {
                e.preventDefault();
                alert('❌ El municipio debe tener al menos 3 caracteres');
                return;
            }

            if (direccionLinea1.length < 10) {
                e.preventDefault();
                alert('❌ La dirección debe ser más específica (mínimo 10 caracteres)');
                return;
            }

            console.log('✅ Formulario de dirección validado');
        });
    }

    // ========================================
    // ANIMACIONES DE ENTRADA
    // ========================================
    const direccionesCards = document.querySelectorAll('.direccion-card');
    direccionesCards.forEach((card, index) => {
        card.style.opacity = '0';
        card.style.transform = 'translateY(20px)';
        
        setTimeout(() => {
            card.style.transition = 'all 0.5s ease';
            card.style.opacity = '1';
            card.style.transform = 'translateY(0)';
        }, 100 * index);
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

    console.log('✅ Direcciones completamente cargado');
});