document.addEventListener('DOMContentLoaded', function() {
    console.log('✅ Checkout JS cargado');

    const form = document.getElementById('checkout-form');
    const btnConfirmar = document.getElementById('btn-confirmar');
    
    // Modales
    const modalTransferencia = document.getElementById('modal-transferencia');
    const modalTarjetaPago = document.getElementById('modal-tarjeta-pago');
    
    // Inputs de transferencia
    const comprobanteInput = document.getElementById('comprobante-modal');
    const uploadArea = document.getElementById('upload-area');
    const previewModal = document.getElementById('preview-modal');
    const btnConfirmarPedidoFinal = document.getElementById('btn-confirmar-pedido-final');
    
    // Inputs de tarjeta
    const cvvPagoInput = document.getElementById('cvv-pago');
    const btnConfirmarPagoTarjeta = document.getElementById('btn-confirmar-pago-tarjeta');
    
    // Radios de método de pago
    const radioTransferencia = document.getElementById('radio-transferencia');
    const radioEfectivo = document.getElementById('radio-efectivo');
    const radioTarjeta = document.getElementById('radio-tarjeta');

    let archivoComprobante = null;

    // ========================================
    // BOTÓN CONFIRMAR - VALIDAR Y ABRIR MODAL CORRESPONDIENTE
    // ========================================
    if (btnConfirmar) {
        btnConfirmar.addEventListener('click', function() {
            console.log('🔘 Botón Confirmar presionado');
            
            // Validar dirección
            const direccionSeleccionada = document.querySelector('input[name="id_direccion"]:checked');
            if (!direccionSeleccionada) {
                alert('❌ Por favor selecciona una dirección de envío');
                return;
            }

            // Validar método de pago
            const metodoSeleccionado = document.querySelector('input[name="metodo_pago"]:checked');
            if (!metodoSeleccionado) {
                alert('❌ Por favor selecciona un método de pago');
                return;
            }

            // Validar términos
            const terminosAceptados = document.getElementById('check-terminos');
            if (!terminosAceptados.checked) {
                alert('❌ Debes aceptar los términos y condiciones');
                return;
            }

            // Según el método de pago, abrir modal o enviar
            const metodoPago = metodoSeleccionado.value;
            console.log('💳 Método de pago seleccionado:', metodoPago);
            
            if (metodoPago === 'transferencia') {
                abrirModalTransferencia();
            } else if (metodoPago === 'tarjeta') {
                abrirModalTarjetaPago();
            } else {
                // Efectivo - enviar directamente
                enviarFormulario();
            }
        });
    }

    // ========================================
    // MODAL DE TRANSFERENCIA
    // ========================================
    function abrirModalTransferencia() {
        if (modalTransferencia) {
            modalTransferencia.classList.add('active');
            document.body.style.overflow = 'hidden';
            console.log('📄 Modal de transferencia abierto');
        }
    }

    window.cerrarModalTransferencia = function() {
        if (modalTransferencia) {
            modalTransferencia.classList.remove('active');
            document.body.style.overflow = 'auto';
            console.log('❌ Modal de transferencia cerrado');
        }
    };

    // COPIAR NÚMERO DE CUENTA
    window.copiarCuenta = function() {
        const cuenta = '123-456789-0';
        navigator.clipboard.writeText(cuenta).then(() => {
            const btnCopy = event.target.closest('.btn-copy');
            const originalHTML = btnCopy.innerHTML;
            btnCopy.innerHTML = '<i class="fas fa-check"></i>';
            btnCopy.style.background = '#4caf50';
            
            setTimeout(() => {
                btnCopy.innerHTML = originalHTML;
                btnCopy.style.background = '#2196f3';
            }, 2000);
            
            console.log('✅ Número de cuenta copiado');
        });
    };

    // SUBIR COMPROBANTE
    if (comprobanteInput && uploadArea) {
        uploadArea.addEventListener('click', function() {
            comprobanteInput.click();
        });

        uploadArea.addEventListener('dragover', function(e) {
            e.preventDefault();
            uploadArea.classList.add('dragover');
        });

        uploadArea.addEventListener('dragleave', function() {
            uploadArea.classList.remove('dragover');
        });

        uploadArea.addEventListener('drop', function(e) {
            e.preventDefault();
            uploadArea.classList.remove('dragover');
            
            const file = e.dataTransfer.files[0];
            if (file) {
                procesarArchivo(file);
            }
        });

        comprobanteInput.addEventListener('change', function(e) {
            const file = e.target.files[0];
            if (file) {
                procesarArchivo(file);
            }
        });
    }

    function procesarArchivo(file) {
        if (file.size > 5 * 1024 * 1024) {
            alert('❌ El archivo es muy grande. Tamaño máximo: 5MB');
            return;
        }

        const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];
        if (!allowedTypes.includes(file.type)) {
            alert('❌ Formato no permitido. Solo JPG, PNG o PDF');
            return;
        }

        archivoComprobante = file;
        mostrarPreview(file);
        
        if (btnConfirmarPedidoFinal) {
            btnConfirmarPedidoFinal.disabled = false;
        }
        
        console.log('✅ Comprobante cargado:', file.name);
    }

    function mostrarPreview(file) {
        const fileSize = (file.size / 1024 / 1024).toFixed(2);
        const fileName = file.name;
        const fileType = file.type.includes('pdf') ? 'pdf' : 'image';
        const iconClass = fileType === 'pdf' ? 'fa-file-pdf' : 'fa-file-image';
        
        if (previewModal) {
            previewModal.innerHTML = `
                <div class="preview-item-modal">
                    <i class="fas ${iconClass}"></i>
                    <div class="preview-info-modal">
                        <p>${fileName}</p>
                        <small>${fileSize} MB</small>
                    </div>
                    <button type="button" class="btn-remove-modal" onclick="eliminarComprobanteModal()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
            `;
            
            previewModal.classList.add('active');
        }
    }

    window.eliminarComprobanteModal = function() {
        if (comprobanteInput) comprobanteInput.value = '';
        if (previewModal) {
            previewModal.innerHTML = '';
            previewModal.classList.remove('active');
        }
        archivoComprobante = null;
        
        if (btnConfirmarPedidoFinal) {
            btnConfirmarPedidoFinal.disabled = true;
        }
        
        console.log('🗑️ Comprobante eliminado');
    };

    // CONFIRMAR PEDIDO CON TRANSFERENCIA
    if (btnConfirmarPedidoFinal) {
        btnConfirmarPedidoFinal.addEventListener('click', function() {
            if (!archivoComprobante) {
                alert('❌ Debes subir el comprobante de pago');
                return;
            }

            const dataTransfer = new DataTransfer();
            dataTransfer.items.add(archivoComprobante);
            
            let inputFile = document.getElementById('comprobante-real');
            if (!inputFile) {
                inputFile = document.createElement('input');
                inputFile.type = 'file';
                inputFile.name = 'comprobante';
                inputFile.id = 'comprobante-real';
                inputFile.style.display = 'none';
                form.appendChild(inputFile);
            }
            inputFile.files = dataTransfer.files;

            cerrarModalTransferencia();
            enviarFormulario();
        });
    }

    // ========================================
    // MODAL DE TARJETA
    // ========================================
    function abrirModalTarjetaPago() {
        if (modalTarjetaPago) {
            modalTarjetaPago.classList.add('active');
            document.body.style.overflow = 'hidden';
            console.log('💳 Modal de tarjeta abierto');
        } else {
            console.error('❌ Modal de tarjeta no encontrado');
        }
    }

    window.cerrarModalTarjetaPago = function() {
        if (modalTarjetaPago) {
            modalTarjetaPago.classList.remove('active');
            document.body.style.overflow = 'auto';
            
            // Limpiar CVV
            if (cvvPagoInput) {
                cvvPagoInput.value = '';
            }
            
            console.log('❌ Modal de tarjeta cerrado');
        }
    };

    // Validar CVV solo números
    if (cvvPagoInput) {
        cvvPagoInput.addEventListener('input', function(e) {
            e.target.value = e.target.value.replace(/[^0-9]/g, '').slice(0, 4);
        });
    }

    // CONFIRMAR PAGO CON TARJETA
if (btnConfirmarPagoTarjeta) {
    btnConfirmarPagoTarjeta.addEventListener('click', function() {
        console.log('💳 Botón Confirmar Pago Tarjeta presionado');
        
        // Validar que haya tarjeta seleccionada
        const tarjetaSeleccionada = document.querySelector('input[name="tarjeta_seleccionada"]:checked');
        console.log('🔍 Tarjeta seleccionada:', tarjetaSeleccionada);
        
        if (!tarjetaSeleccionada) {
            alert('❌ Por favor selecciona una tarjeta');
            return;
        }
        
        console.log('✅ Tarjeta ID:', tarjetaSeleccionada.value);

        // Validar CVV
        const cvvValue = cvvPagoInput ? cvvPagoInput.value : '';
        console.log('🔍 CVV Input encontrado:', cvvPagoInput ? 'SÍ' : 'NO');
        console.log('🔍 CVV Value:', cvvValue);
        console.log('🔍 CVV Length:', cvvValue.length);
        
        if (!cvvValue || cvvValue.length < 3) {
            alert('❌ Por favor ingresa el CVV de tu tarjeta (3 o 4 dígitos)');
            if (cvvPagoInput) {
                cvvPagoInput.focus();
                cvvPagoInput.style.borderColor = 'red';
            }
            return;
        }

        console.log('✅ CVV válido');

        // Agregar tarjeta e CVV al formulario
        let inputTarjeta = document.getElementById('tarjeta-id-hidden');
        if (!inputTarjeta) {
            inputTarjeta = document.createElement('input');
            inputTarjeta.type = 'hidden';
            inputTarjeta.name = 'id_tarjeta';
            inputTarjeta.id = 'tarjeta-id-hidden';
            form.appendChild(inputTarjeta);
        }
        inputTarjeta.value = tarjetaSeleccionada.value;

        let inputCvv = document.getElementById('cvv-hidden');
        if (!inputCvv) {
            inputCvv = document.createElement('input');
            inputCvv.type = 'hidden';
            inputCvv.name = 'cvv';
            inputCvv.id = 'cvv-hidden';
            form.appendChild(inputCvv);
        }
        inputCvv.value = cvvValue;

        console.log('✅ Datos agregados al formulario:');
        console.log('   - ID Tarjeta:', inputTarjeta.value);
        console.log('   - CVV:', inputCvv.value);
        
        cerrarModalTarjetaPago();
        enviarFormulario();
    });
} else {
    console.error('❌ Botón confirmar pago tarjeta NO encontrado');
}

    // Cerrar modales con ESC
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            if (modalTransferencia && modalTransferencia.classList.contains('active')) {
                cerrarModalTransferencia();
            }
            if (modalTarjetaPago && modalTarjetaPago.classList.contains('active')) {
                cerrarModalTarjetaPago();
            }
        }
    });

    // Cerrar modales al hacer clic fuera
    if (modalTransferencia) {
        modalTransferencia.addEventListener('click', function(e) {
            if (e.target === modalTransferencia) {
                cerrarModalTransferencia();
            }
        });
    }

    if (modalTarjetaPago) {
        modalTarjetaPago.addEventListener('click', function(e) {
            if (e.target === modalTarjetaPago) {
                cerrarModalTarjetaPago();
            }
        });
    }

    // ========================================
    // ENVIAR FORMULARIO
    // ========================================
    function enviarFormulario() {
        if (btnConfirmar) {
            btnConfirmar.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Procesando Pedido...';
            btnConfirmar.disabled = true;
        }
        
        console.log('📤 Enviando formulario...');
        form.submit();
    }

    // ========================================
    // ANIMACIONES
    // ========================================
    const sections = document.querySelectorAll('.checkout-section');
    sections.forEach((section, index) => {
        section.style.opacity = '0';
        section.style.transform = 'translateY(20px)';
        
        setTimeout(() => {
            section.style.transition = 'all 0.5s ease';
            section.style.opacity = '1';
            section.style.transform = 'translateY(0)';
        }, 100 * index);
    });

    const resumen = document.querySelector('.checkout-resumen');
    if (resumen) {
        resumen.style.opacity = '0';
        resumen.style.transform = 'translateX(20px)';
        
        setTimeout(() => {
            resumen.style.transition = 'all 0.6s ease';
            resumen.style.opacity = '1';
            resumen.style.transform = 'translateX(0)';
        }, 300);
    }

    console.log('✅ Checkout completamente cargado');
});