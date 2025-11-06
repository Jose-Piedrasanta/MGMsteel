document.addEventListener('DOMContentLoaded', function() {
    console.log('✅ Tarjetas.js cargado');

    const modal = document.getElementById('modal-tarjeta');
    const btnNuevaTarjeta = document.getElementById('btn-nueva-tarjeta');
    const formTarjeta = document.getElementById('form-tarjeta');
    const numeroTarjetaInput = document.getElementById('numero_tarjeta');
    const cvvInput = document.getElementById('cvv');
    const tarjetaTipoIcon = document.getElementById('tarjeta-tipo-icon');

    // ========================================
    // ABRIR MODAL - NUEVA TARJETA
    // ========================================
    if (btnNuevaTarjeta) {
        btnNuevaTarjeta.addEventListener('click', function() {
            document.getElementById('modal-title').innerHTML = '<i class="fas fa-credit-card"></i> Nueva Tarjeta';
            formTarjeta.action = '/tarjetas/agregar';
            formTarjeta.reset();
            document.getElementById('id_tarjeta').value = '';
            tarjetaTipoIcon.innerHTML = '';
            modal.classList.add('active');
            document.body.style.overflow = 'hidden';
        });
    }

    // ========================================
    // ABRIR MODAL - EDITAR TARJETA
    // ========================================
    const botonesEditar = document.querySelectorAll('.btn-edit');
    botonesEditar.forEach(btn => {
        btn.addEventListener('click', async function() {
            const idTarjeta = this.getAttribute('data-id');
            
            try {
                const response = await fetch(`/tarjetas/obtener/${idTarjeta}`);
                const tarjeta = await response.json();
                
                document.getElementById('modal-title').innerHTML = '<i class="fas fa-edit"></i> Editar Tarjeta';
                formTarjeta.action = '/tarjetas/editar';
                
                document.getElementById('id_tarjeta').value = tarjeta.id_tarjeta;
                document.getElementById('nombre_titular').value = tarjeta.nombre_titular;
                document.getElementById('numero_tarjeta').value = '•••• •••• •••• ' + tarjeta.numero_tarjeta;
                document.getElementById('mes_expiracion').value = tarjeta.mes_expiracion;
                document.getElementById('año_expiracion').value = tarjeta.año_expiracion;
                document.getElementById('predeterminada').checked = tarjeta.predeterminada;
                
                // Deshabilitar edición del número de tarjeta
                numeroTarjetaInput.setAttribute('readonly', 'readonly');
                numeroTarjetaInput.style.background = '#f5f5f5';
                
                detectarTipoTarjeta(tarjeta.numero_tarjeta);
                
                modal.classList.add('active');
                document.body.style.overflow = 'hidden';
                
            } catch (error) {
                console.error('Error al cargar tarjeta:', error);
                alert('Error al cargar la tarjeta');
            }
        });
    });

    // ========================================
    // CERRAR MODAL
    // ========================================
    window.cerrarModalTarjeta = function() {
        modal.classList.remove('active');
        document.body.style.overflow = 'auto';
        formTarjeta.reset();
        
        // Rehabilitar número de tarjeta
        numeroTarjetaInput.removeAttribute('readonly');
        numeroTarjetaInput.style.background = 'white';
        tarjetaTipoIcon.innerHTML = '';
    };

    // Cerrar modal con ESC
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && modal.classList.contains('active')) {
            cerrarModalTarjeta();
        }
    });

    // Cerrar modal al hacer clic fuera
    modal.addEventListener('click', function(e) {
        if (e.target === modal) {
            cerrarModalTarjeta();
        }
    });

    // ========================================
    // FORMATEAR NÚMERO DE TARJETA
    // ========================================
    if (numeroTarjetaInput) {
        numeroTarjetaInput.addEventListener('input', function(e) {
            let value = e.target.value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
            let formattedValue = value.match(/.{1,4}/g)?.join(' ') || value;
            e.target.value = formattedValue;
            
            // Detectar tipo de tarjeta
            detectarTipoTarjeta(value);
        });
    }

    function detectarTipoTarjeta(numero) {
        numero = numero.replace(/\s+/g, '');
        
        let icono = '';
        
        if (/^4/.test(numero)) {
            // Visa
            icono = '<i class="fab fa-cc-visa" style="color: #1a237e;"></i>';
        } else if (/^5[1-5]/.test(numero) || /^2[2-7]/.test(numero)) {
            // Mastercard
            icono = '<i class="fab fa-cc-mastercard" style="color: #eb001b;"></i>';
        } else if (/^3[47]/.test(numero)) {
            // American Express
            icono = '<i class="fab fa-cc-amex" style="color: #006fcf;"></i>';
        } else if (numero.length > 0) {
            icono = '<i class="fas fa-credit-card" style="color: #666;"></i>';
        }
        
        tarjetaTipoIcon.innerHTML = icono;
    }

    // ========================================
    // FORMATEAR CVV
    // ========================================
    if (cvvInput) {
        cvvInput.addEventListener('input', function(e) {
            e.target.value = e.target.value.replace(/[^0-9]/g, '').slice(0, 4);
        });
    }

    // ========================================
    // VALIDACIÓN DEL FORMULARIO
    // ========================================
    if (formTarjeta) {
        formTarjeta.addEventListener('submit', function(e) {
            const nombreTitular = document.getElementById('nombre_titular').value.trim();
            const numeroTarjeta = document.getElementById('numero_tarjeta').value.replace(/\s+/g, '');
            const mesExpiracion = document.getElementById('mes_expiracion').value;
            const añoExpiracion = document.getElementById('año_expiracion').value;
            const cvv = document.getElementById('cvv').value;

            // Validar nombre del titular
            if (nombreTitular.length < 5) {
                e.preventDefault();
                alert('❌ El nombre del titular debe tener al menos 5 caracteres');
                return;
            }

            // Validar número de tarjeta (solo si no está en modo edición)
if (!numeroTarjetaInput.hasAttribute('readonly')) {
    if (numeroTarjeta.length < 13 || numeroTarjeta.length > 19) {
        e.preventDefault();
        alert('❌ El número de tarjeta debe tener entre 13 y 19 dígitos');
        return;
    }

    // Verificar que solo contenga números
    if (!/^\d+$/.test(numeroTarjeta)) {
        e.preventDefault();
        alert('❌ El número de tarjeta solo debe contener dígitos');
        return;
    }
}

            // Validar fecha de expiración
            if (!mesExpiracion || !añoExpiracion) {
                e.preventDefault();
                alert('❌ Debes seleccionar la fecha de vencimiento');
                return;
            }

            const hoy = new Date();
            const fechaExpiracion = new Date(añoExpiracion, parseInt(mesExpiracion) - 1);
            
            if (fechaExpiracion < hoy) {
                e.preventDefault();
                alert('❌ La tarjeta está vencida');
                return;
            }

            // Validar CVV
            if (cvv.length < 3 || cvv.length > 4) {
                e.preventDefault();
                alert('❌ CVV inválido (debe ser 3 o 4 dígitos)');
                return;
            }

            console.log('✅ Formulario de tarjeta validado');
        });
    }

    // ========================================
    // ALGORITMO DE LUHN PARA VALIDAR TARJETA
    // ========================================
    function validarLuhn(numero) {
        let suma = 0;
        let esSegundo = false;
        
        for (let i = numero.length - 1; i >= 0; i--) {
            let digito = parseInt(numero.charAt(i));
            
            if (esSegundo) {
                digito *= 2;
                if (digito > 9) {
                    digito -= 9;
                }
            }
            
            suma += digito;
            esSegundo = !esSegundo;
        }
        
        return (suma % 10) === 0;
    }

    // ========================================
    // ANIMACIONES DE ENTRADA
    // ========================================
    const tarjetasCards = document.querySelectorAll('.tarjeta-card');
    tarjetasCards.forEach((card, index) => {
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

    console.log('✅ Tarjetas completamente cargado');
});