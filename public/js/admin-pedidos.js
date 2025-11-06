// admin-pedidos.js - Gestión de pedidos en el admin

document.addEventListener('DOMContentLoaded', function() {
    initOrdersPage();
});

function initOrdersPage() {
    // Botón exportar
    const exportBtn = document.getElementById('exportBtn');
    if (exportBtn) {
        exportBtn.addEventListener('click', exportOrders);
    }
    
    // Búsqueda
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        searchInput.addEventListener('input', debounce(searchOrders, 300));
    }
    
    // Filtros
    const statusFilter = document.getElementById('statusFilter');
    if (statusFilter) {
        statusFilter.addEventListener('change', filterOrders);
    }
    
    const dateFilter = document.getElementById('dateFilter');
    if (dateFilter) {
        dateFilter.addEventListener('change', filterByDate);
    }
    
    const sortSelect = document.getElementById('sortSelect');
    if (sortSelect) {
        sortSelect.addEventListener('change', sortOrders);
    }
    
    // Select all checkbox
    const selectAll = document.getElementById('selectAll');
    if (selectAll) {
        selectAll.addEventListener('change', function() {
            const checkboxes = document.querySelectorAll('.order-checkbox');
            checkboxes.forEach(cb => cb.checked = this.checked);
        });
    }
}

function exportOrders() {
    console.log('Exportando pedidos...');
    
    const selectedOrders = getSelectedOrders();
    
    if (selectedOrders.length === 0) {
        alert('Selecciona al menos un pedido para exportar');
        return;
    }
    
    console.log('Pedidos seleccionados:', selectedOrders);
    
    // En producción, esto haría una petición al servidor
    alert(`Exportando ${selectedOrders.length} pedidos...`);
    
    // Simular descarga
    // window.location.href = `/api/admin/pedidos/export?ids=${selectedOrders.join(',')}`;
}

function searchOrders(e) {
    const searchTerm = e.target.value.toLowerCase();
    const rows = document.querySelectorAll('.orders-table tbody tr');
    
    rows.forEach(row => {
        const orderId = row.cells[1]?.textContent.toLowerCase() || '';
        const customerName = row.querySelector('.customer-cell span')?.textContent.toLowerCase() || '';
        const customerEmail = row.querySelector('.customer-cell small')?.textContent.toLowerCase() || '';
        
        if (orderId.includes(searchTerm) || customerName.includes(searchTerm) || customerEmail.includes(searchTerm)) {
            row.style.display = '';
        } else {
            row.style.display = 'none';
        }
    });
}

function filterOrders() {
    const statusFilter = document.getElementById('statusFilter').value;
    const rows = document.querySelectorAll('.orders-table tbody tr');
    
    rows.forEach(row => {
        const status = row.dataset.status || '';
        
        if (statusFilter === 'all' || status === statusFilter) {
            row.style.display = '';
        } else {
            row.style.display = 'none';
        }
    });
}

function filterByDate() {
    const dateFilter = document.getElementById('dateFilter').value;
    
    if (dateFilter === 'custom') {
        // Aquí podrías abrir un modal para seleccionar rango de fechas personalizado
        alert('Función de filtro personalizado - implementar date picker');
        return;
    }
    
    console.log('Filtrar por fecha:', dateFilter);
    
    // En producción, esto haría una petición al servidor con el filtro de fecha
    // fetch(`/api/admin/pedidos?dateFilter=${dateFilter}`)
}

function sortOrders() {
    const sortValue = document.getElementById('sortSelect').value;
    const tbody = document.querySelector('.orders-table tbody');
    const rows = Array.from(tbody.querySelectorAll('tr'));
    
    rows.sort((a, b) => {
        switch(sortValue) {
            case 'date-desc':
                return parseInt(b.dataset.id) - parseInt(a.dataset.id);
            case 'date-asc':
                return parseInt(a.dataset.id) - parseInt(b.dataset.id);
            case 'total-desc':
                const totalA = parseFloat(a.cells[4].textContent.replace(/[^0-9.-]+/g, ''));
                const totalB = parseFloat(b.cells[4].textContent.replace(/[^0-9.-]+/g, ''));
                return totalB - totalA;
            case 'total-asc':
                const totalA2 = parseFloat(a.cells[4].textContent.replace(/[^0-9.-]+/g, ''));
                const totalB2 = parseFloat(b.cells[4].textContent.replace(/[^0-9.-]+/g, ''));
                return totalA2 - totalB2;
            default:
                return 0;
        }
    });
    
    rows.forEach(row => tbody.appendChild(row));
}

function getSelectedOrders() {
    const checkboxes = document.querySelectorAll('.order-checkbox:checked');
    return Array.from(checkboxes).map(cb => cb.value);
}

// Ver pedido
function viewOrder(orderId) {
    console.log('Ver pedido:', orderId);
    window.location.href = `/admin/pedidos/${orderId}`;
}

// Procesar pedido
function processOrder(orderId) {
    if (!confirm('¿Marcar este pedido como en proceso?')) {
        return;
    }
    
    console.log('Procesar pedido:', orderId);
    
    // En producción, petición al servidor
    // fetch(`/api/admin/pedidos/${orderId}/process`, { method: 'PUT' })
    
    alert(`Pedido #${orderId} marcado como en proceso`);
    
    // Actualizar badge en la UI
    updateOrderStatus(orderId, 'processing', 'En Proceso', 'badge-info');
}

// Marcar como enviado
function shipOrder(orderId) {
    const trackingNumber = prompt('Ingresa el número de rastreo:');
    
    if (!trackingNumber) {
        return;
    }
    
    console.log('Marcar como enviado:', orderId, 'Tracking:', trackingNumber);
    
    // En producción, petición al servidor
    // fetch(`/api/admin/pedidos/${orderId}/ship`, {
    //     method: 'PUT',
    //     body: JSON.stringify({ trackingNumber })
    // })
    
    alert(`Pedido #${orderId} marcado como enviado\nNúmero de rastreo: ${trackingNumber}`);
    
    // Actualizar badge en la UI
    updateOrderStatus(orderId, 'shipped', 'Enviado', 'badge-primary');
}

// Rastrear pedido
function trackOrder(orderId) {
    console.log('Rastrear pedido:', orderId);
    
    // Simular información de rastreo
    alert(`Información de rastreo del pedido #${orderId}\n\n` +
          `Estado: En tránsito\n` +
          `Ubicación: Centro de distribución\n` +
          `Fecha estimada: 25 Oct 2024`);
}

// Imprimir pedido
function printOrder(orderId) {
    console.log('Imprimir pedido:', orderId);
    
    // En producción, esto abriría una ventana de impresión o generaría un PDF
    window.open(`/admin/pedidos/${orderId}/print`, '_blank');
}

// Actualizar estado del pedido en la UI
function updateOrderStatus(orderId, status, statusText, badgeClass) {
    const row = document.querySelector(`tr[data-id="${orderId}"]`);
    if (!row) return;
    
    row.dataset.status = status;
    
    const statusBadge = row.querySelector('.badge');
    if (statusBadge) {
        statusBadge.className = `badge ${badgeClass}`;
        statusBadge.textContent = statusText;
    }
}

// Utilidad: Debounce
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Formatear moneda
function formatCurrency(amount) {
    return new Intl.NumberFormat('es-MX', {
        style: 'currency',
        currency: 'MXN'
    }).format(amount);
}

// Formatear fecha
function formatDate(dateString) {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('es-ES', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    }).format(date);
}