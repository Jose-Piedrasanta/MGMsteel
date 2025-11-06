document.addEventListener('DOMContentLoaded', () => {
    // Referencias al modal
    const modal = document.getElementById('modal-detalle-pedido');
    const modalTitle = document.getElementById('modal-title-pedido');
    const modalContent = document.getElementById('pedido-detalle-contenido');
    const btnReordenar = document.getElementById('btn-reordenar');

    // Función que renderiza el HTML del detalle... (ESTA FUNCIÓN SE MANTIENE IGUAL)
    const generarDetalleHTML = (pedido, detalles) => {
        // Formato de fecha
        const fechaFormateada = new Date(pedido.fecha_pedido).toLocaleDateString('es-GT', { year: 'numeric', month: 'long', day: 'numeric' });
        
        // Determinar el texto de método de pago
        let metodoPagoTexto;
        if (pedido.metodo_pago === 'transferencia') {
            metodoPagoTexto = 'Transferencia Bancaria';
        } else if (pedido.metodo_pago === 'efectivo') {
            metodoPagoTexto = 'Pago Contra Entrega';
        } else {
            metodoPagoTexto = 'Tarjeta de Crédito/Débito';
        }

        // Generar lista de productos
        const productosListaHTML = detalles.map(detalle => `
            <div class="producto-pedido-item">
                <div>
                    <strong>${detalle.nombre_producto}</strong>
                    <span>x${detalle.cantidad}</span>
                </div>
                <span>GTQ ${(detalle.precio_unitario * detalle.cantidad).toFixed(2)}</span>
            </div>
        `).join('');

        // Usamos la estructura de pedido-confirmado.ejs
        return `
            <div class="pedido-info">
                <div class="info-item">
                    <span class="label">Número de Pedido:</span>
                    <span class="valor pedido-numero">#${pedido.id_pedido}</span>
                </div>
                <div class="info-item">
                    <span class="label">Fecha:</span>
                    <span class="valor">${fechaFormateada}</span>
                </div>
                <div class="info-item">
                    <span class="label">Estado:</span>
                   <span class="valor"><span class="badge status-${pedido.estado.toLowerCase().replace(/\s/g, '-')}" style="color:white;">${pedido.estado}</span></span>
                </div>
                <div class="info-item">
                    <span class="label">Método de Pago:</span>
                    <span class="valor">${metodoPagoTexto}</span>
                </div>
                <div class="info-item">
                    <span class="label">Total:</span>
                    <span class="valor total">GTQ ${pedido.total.toFixed(2)}</span>
                </div>
                <div class="info-item">
                    <span class="label">Estado de Pago:</span>
                    <span class="valor">${pedido.estado_pago || 'Pendiente'}</span>
                </div>
            </div>

            <div class="direccion-envio">
                <h3><i class="fas fa-map-marker-alt"></i> Dirección de Envío</h3>
                <p><strong>${pedido.nombre_completo}</strong></p>
                <p>${pedido.direccion_linea1}${pedido.direccion_linea2 ? ', ' + pedido.direccion_linea2 : ''}</p>
                <p>${pedido.municipio}, ${pedido.departamento}</p>
                <p><i class="fas fa-phone"></i> ${pedido.telefono}</p>
            </div>

            <div class="productos-pedido">
                <h3><i class="fas fa-box"></i> Productos</h3>
                <div class="productos-lista">
                    ${productosListaHTML}
                </div>
                
                <div class="resumen-pago-detalle">
                    <div class="resumen-fila"><span>Subtotal:</span> <span>GTQ ${pedido.subtotal.toFixed(2)}</span></div>
                    <div class="resumen-fila"><span>Impuestos:</span> <span>GTQ ${pedido.impuestos.toFixed(2)}</span></div>
                    <div class="resumen-fila"><span>Costo de Envío:</span> <span>GTQ ${pedido.costo_envio.toFixed(2)}</span></div>
                    ${pedido.descuento > 0 ? `<div class="resumen-fila descuento"><span>Descuento:</span> <span>- GTQ ${pedido.descuento.toFixed(2)}</span></div>` : ''}
                    <div class="resumen-total-final">
                        <h4>Total Final:</h4>
                        <h4>**GTQ ${pedido.total.toFixed(2)}**</h4>
                    </div>
                </div>
            </div>
            
            ${pedido.notas ? `
            <div class="notas-detalle-box">
                <h4><i class="fas fa-info-circle"></i> Notas del Pedido</h4>
                <p>${pedido.notas}</p>
            </div>
            ` : ''}
            
            <div class="acciones-confirmacion" style="margin-top: 20px;">
                <a href="/mis-pedidos/factura/${pedido.id_pedido}" target="_blank" class="btn-secondary" style="margin-left: auto;">
                    <i class="fas fa-file-pdf"></i> Descargar Factura
                </a>
            </div>
        `;
    };

    // ❌ ELIMINA LA FUNCIÓN mockPedidoDetalle POR COMPLETO

    // ✅ FUNCIÓN ACTUALIZADA CON LLAMADA A LA API REAL
    async function abrirModalDetalle(id) {
        // 1. Mostrar estado de carga y abrir modal
        modalTitle.textContent = `Detalle del Pedido #${id}`;
        modalContent.innerHTML = '<p class="loading-message"><i class="fas fa-spinner fa-spin"></i> Cargando detalle...</p>';
        modal.style.display = 'block';
        document.body.style.overflow = 'hidden';

        try {
            // 2. Llamada REAL a la API del servidor: /api/pedido/detalle/:id
            const response = await fetch(`/api/pedido/detalle/${id}`);
            
            if (!response.ok) {
                modalContent.innerHTML = '<p class="alert alert-error"><i class="fas fa-exclamation-circle"></i> Error al cargar el detalle. Pedido no encontrado o la sesión expiró.</p>';
                return;
            }

            const data = await response.json();
            const { pedido, detalles } = data;

            // 3. Formatear números (CRUCIAL para evitar el error .toFixed is not a function)
            pedido.subtotal = parseFloat(pedido.subtotal);
            pedido.impuestos = parseFloat(pedido.impuestos || 0);
            pedido.costo_envio = parseFloat(pedido.costo_envio || 0);
            pedido.descuento = parseFloat(pedido.descuento || 0);
            pedido.total = parseFloat(pedido.total);
            
            detalles.forEach(d => {
                // Asegúrate de que las propiedades del detalle sean números para el cálculo en el HTML
                d.precio_unitario = parseFloat(d.precio_unitario);
                d.cantidad = parseInt(d.cantidad);
            });

            // 4. Generar el HTML con los datos reales y formateados
            modalContent.innerHTML = generarDetalleHTML(pedido, detalles); 
            
            // Ocultamos el botón de reordenar
            btnReordenar.style.display = 'none'; 

        } catch (error) {
            console.error('Error fetching pedido detail:', error);
            modalContent.innerHTML = '<p class="alert alert-error"><i class="fas fa-exclamation-circle"></i> No se pudo obtener el detalle. Revisa tu conexión o servidor.</p>';
        }
    }

    // Funciones para cerrar modal y listeners (ESTOS SE MANTIENEN IGUAL)
    window.cerrarModalDetalle = function() {
        modal.style.display = 'none';
        document.body.style.overflow = ''; 
    }

    document.querySelectorAll('.btn-detalle').forEach(button => {
        button.addEventListener('click', (event) => {
            const pedidoId = event.currentTarget.getAttribute('data-id');
            abrirModalDetalle(pedidoId);
        });
    });

    window.onclick = function(event) {
        if (event.target == modal) {
            cerrarModalDetalle();
        }
    }
});