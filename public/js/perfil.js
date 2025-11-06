document.addEventListener('DOMContentLoaded', function() {
    console.log('✅ Perfil.js cargado');

    // ========================================
    // FUNCIÓN PARA ACTIVAR MODO EDICIÓN
    // ========================================
    window.toggleEditMode = function(seccion) {
        const form = document.getElementById(`form-${seccion}`);
        
        if (!form) {
            console.error('Formulario no encontrado:', seccion);
            return;
        }

        const inputs = form.querySelectorAll('input:not([type="hidden"]):not([disabled])');
        const acciones = form.querySelector('.form-actions');
        const btnEditar = form.closest('.perfil-section').querySelector('.btn-edit-section');
        const infoGrid = form.querySelector('.info-grid');
        
        // Verificar si ya está en modo edición
        const enEdicion = inputs[0] && !inputs[0].hasAttribute('readonly');
        
        if (enEdicion) {
            // Ya está en edición, enviar el formulario
            form.submit();
        } else {
            // Activar modo edición
            inputs.forEach(input => {
                input.removeAttribute('readonly');
                input.style.background = '#fff';
                input.style.borderColor = '#d4af37';
            });
            
            // Mostrar acciones
            if (acciones) {
                acciones.style.display = 'flex';
            }
            
            // Mostrar el grid si estaba oculto (para cambiar contraseña)
            if (infoGrid && infoGrid.style.display === 'none') {
                infoGrid.style.display = 'grid';
            }
            
            // Cambiar texto del botón
            if (btnEditar) {
                btnEditar.innerHTML = '<i class="fas fa-save"></i> Guardar';
                btnEditar.style.background = 'linear-gradient(135deg, #28a745, #5cd67c)';
            }
        }
    };

    // ========================================
    // FUNCIÓN PARA CANCELAR EDICIÓN
    // ========================================
    window.cancelEdit = function(seccion) {
        // Recargar la página para restaurar valores originales
        window.location.reload();
    };

    // ========================================
    // VALIDACIÓN DE FORMULARIOS
    // ========================================
    const formInfoPersonal = document.getElementById('form-info-personal');
    if (formInfoPersonal) {
        formInfoPersonal.addEventListener('submit', function(e) {
            const nombre = this.querySelector('[name="nombre"]').value.trim();
            const apellido = this.querySelector('[name="apellido"]').value.trim();
            const email = this.querySelector('[name="email"]').value.trim();

            if (nombre.length < 2) {
                e.preventDefault();
                alert('❌ El nombre debe tener al menos 2 caracteres');
                return;
            }

            if (apellido.length < 2) {
                e.preventDefault();
                alert('❌ El apellido debe tener al menos 2 caracteres');
                return;
            }

            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(email)) {
                e.preventDefault();
                alert('❌ Por favor ingresa un correo electrónico válido');
                return;
            }

            console.log('✅ Formulario validado, enviando...');
        });
    }

    const formPassword = document.getElementById('form-cambiar-password');
    if (formPassword) {
        formPassword.addEventListener('submit', function(e) {
            const passwordActual = this.querySelector('[name="password_actual"]').value;
            const passwordNueva = this.querySelector('[name="password_nueva"]').value;
            const passwordConfirmar = this.querySelector('[name="password_confirmar"]').value;

            if (!passwordActual) {
                e.preventDefault();
                alert('❌ Debes ingresar tu contraseña actual');
                return;
            }

            if (passwordNueva.length < 6) {
                e.preventDefault();
                alert('❌ La nueva contraseña debe tener al menos 6 caracteres');
                return;
            }

            if (passwordNueva !== passwordConfirmar) {
                e.preventDefault();
                alert('❌ Las contraseñas no coinciden');
                return;
            }

            console.log('✅ Cambio de contraseña validado, enviando...');
        });
    }

    // ========================================
    // ANIMACIONES DE ENTRADA
    // ========================================
    const sections = document.querySelectorAll('.perfil-section');
    sections.forEach((section, index) => {
        section.style.opacity = '0';
        section.style.transform = 'translateY(20px)';
        
        setTimeout(() => {
            section.style.transition = 'all 0.5s ease';
            section.style.opacity = '1';
            section.style.transform = 'translateY(0)';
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

    console.log('✅ Perfil completamente cargado');
});