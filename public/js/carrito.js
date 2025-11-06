document.addEventListener('DOMContentLoaded', function() {
    console.log('✅ Carrito.js cargado');

    // Botones de cantidad
    const btnMenos = document.querySelectorAll('.btn-menos');
    const btnMas = document.querySelectorAll('.btn-mas');
    const inputsCantidad = document.querySelectorAll('.input-cantidad');

    // Función para actualizar cantidad
    function actualizarCantidad(idCarrito, nuevaCantidad) {
        const form = document.createElement('form');
        form.method = 'POST';
        form.action = '/carrito/actualizar';
        
        const inputId = document.createElement('input');
        inputId.type = 'hidden';
        inputId.name = 'id_carrito';
        inputId.value = idCarrito;
        
        const inputCantidad = document.createElement('input');
        inputCantidad.type = 'hidden';
        inputCantidad.name = 'cantidad';
        inputCantidad.value = nuevaCantidad;
        
        form.appendChild(inputId);
        form.appendChild(inputCantidad);
        document.body.appendChild(form);
        form.submit();
    }

    // Botón menos
    btnMenos.forEach(btn => {
        btn.addEventListener('click', function() {
            const idCarrito = this.getAttribute('data-id');
            const input = document.querySelector(`.input-cantidad[data-id="${idCarrito}"]`);
            let cantidad = parseInt(input.value);
            
            if (cantidad > 1) {
                cantidad--;
                actualizarCantidad(idCarrito, cantidad);
            }
        });
    });

    // Botón más
    btnMas.forEach(btn => {
        btn.addEventListener('click', function() {
            const idCarrito = this.getAttribute('data-id');
            const input = document.querySelector(`.input-cantidad[data-id="${idCarrito}"]`);
            let cantidad = parseInt(input.value);
            
            if (cantidad < 99) {
                cantidad++;
                actualizarCantidad(idCarrito, cantidad);
            }
        });
    });

    // Input cambio directo
    inputsCantidad.forEach(input => {
        input.addEventListener('change', function() {
            const idCarrito = this.getAttribute('data-id');
            let cantidad = parseInt(this.value);
            
            if (cantidad < 1) cantidad = 1;
            if (cantidad > 99) cantidad = 99;
            
            actualizarCantidad(idCarrito, cantidad);
        });
    });

    // Animación de entrada
    const productoItems = document.querySelectorAll('.producto-item');
    productoItems.forEach((item, index) => {
        item.style.opacity = '0';
        item.style.transform = 'translateY(20px)';
        
        setTimeout(() => {
            item.style.transition = 'all 0.5s ease';
            item.style.opacity = '1';
            item.style.transform = 'translateY(0)';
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
});