// admin-users.js - Gestión de usuarios en el admin

document.addEventListener('DOMContentLoaded', function() {
    initUsersPage();
});

function initUsersPage() {
    // Botón agregar usuario
    const addUserBtn = document.getElementById('addUserBtn');
    if (addUserBtn) {
        addUserBtn.addEventListener('click', () => openUserModal('add'));
    }
    
    // Botón exportar
    const exportBtn = document.getElementById('exportBtn');
    if (exportBtn) {
        exportBtn.addEventListener('click', exportUsers);
    }
    
    // Cerrar modal
    const closeModalBtn = document.querySelector('.close-modal');
    if (closeModalBtn) {
        closeModalBtn.addEventListener('click', closeUserModal);
    }
    
    // Cerrar modal al hacer clic fuera
    const modal = document.getElementById('userModal');
    if (modal) {
        modal.addEventListener('click', function(e) {
            if (e.target === modal) {
                closeUserModal();
            }
        });
    }
    
    // Formulario de usuario
    const userForm = document.getElementById('userForm');
    if (userForm) {
        userForm.addEventListener('submit', handleUserSubmit);
    }
    
    // Búsqueda
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        searchInput.addEventListener('input', debounce(searchUsers, 300));
    }
    
    // Filtros
    const roleFilter = document.getElementById('roleFilter');
    if (roleFilter) {
        roleFilter.addEventListener('change', filterUsers);
    }
    
    const statusFilter = document.getElementById('statusFilter');
    if (statusFilter) {
        statusFilter.addEventListener('change', filterUsers);
    }
    
    const sortSelect = document.getElementById('sortSelect');
    if (sortSelect) {
        sortSelect.addEventListener('change', sortUsers);
    }
    
    // Select all checkbox
    const selectAll = document.getElementById('selectAll');
    if (selectAll) {
        selectAll.addEventListener('change', function() {
            const checkboxes = document.querySelectorAll('.user-checkbox');
            checkboxes.forEach(cb => cb.checked = this.checked);
        });
    }
}

function openUserModal(mode = 'add', userId = null) {
    const modal = document.getElementById('userModal');
    const modalTitle = document.getElementById('userModalTitle');
    const form = document.getElementById('userForm');
    
    if (!modal || !form) return;
    
    // Limpiar formulario
    form.reset();
    document.getElementById('userId').value = '';
    
    // Mostrar/ocultar campo de contraseña según el modo
    const passwordGroup = document.getElementById('passwordGroup');
    
    if (mode === 'add') {
        modalTitle.textContent = 'Agregar Usuario';
        if (passwordGroup) passwordGroup.style.display = 'block';
    } else if (mode === 'edit') {
        modalTitle.textContent = 'Editar Usuario';
        if (passwordGroup) passwordGroup.style.display = 'none';
        if (userId) {
            loadUserData(userId);
        }
    }
    
    modal.style.display = 'flex';
}

function closeUserModal() {
    const modal = document.getElementById('userModal');
    if (modal) {
        modal.style.display = 'none';
        document.getElementById('userForm').reset();
    }
}

function loadUserData(userId) {
    console.log('Cargando datos de usuario:', userId);
    
    // En producción, esto haría una petición al servidor
    // fetch(`/api/admin/usuarios/${userId}`)
    
    // Datos de ejemplo
    const exampleData = {
        1: { name: 'Michelle García', email: 'mgmsteel@gmail.com', role: 'admin', status: 'active' },
        2: { name: 'Juan Pérez', email: 'juan.perez@email.com', role: 'user', status: 'active' },
        3: { name: 'María López', email: 'maria.lopez@email.com', role: 'moderator', status: 'active' }
    };
    
    const data = exampleData[userId];
    if (data) {
        document.getElementById('userId').value = userId;
        document.getElementById('userName').value = data.name;
        document.getElementById('userEmail').value = data.email;
        document.getElementById('userRole').value = data.role;
        document.getElementById('userStatus').value = data.status;
    }
}

function handleUserSubmit(e) {
    e.preventDefault();
    
    const userId = document.getElementById('userId').value;
    const formData = new FormData(e.target);
    const data = Object.fromEntries(formData);
    
    console.log('Datos de usuario:', data);
    
    // Validaciones
    if (!data.userName || !data.userEmail) {
        alert('El nombre y email son obligatorios');
        return;
    }
    
    if (!userId && !data.userPassword) {
        alert('La contraseña es obligatoria para nuevos usuarios');
        return;
    }
    
    // En producción, petición al servidor
    if (userId) {
        // Actualizar usuario existente
        console.log('Actualizando usuario:', userId);
        alert('Usuario actualizado correctamente');
    } else {
        // Crear nuevo usuario
        console.log('Creando nuevo usuario');
        alert('Usuario creado correctamente');
    }
    
    closeUserModal();
    
    // Recargar la página o actualizar la tabla
    // location.reload();
}

function exportUsers() {
    console.log('Exportando usuarios...');
    
    const selectedUsers = getSelectedUsers();
    
    if (selectedUsers.length === 0) {
        alert('Selecciona al menos un usuario para exportar');
        return;
    }
    
    console.log('Usuarios seleccionados:', selectedUsers);
    
    // En producción, esto haría una petición al servidor
    alert(`Exportando ${selectedUsers.length} usuarios...`);
}

function searchUsers(e) {
    const searchTerm = e.target.value.toLowerCase();
    const rows = document.querySelectorAll('.users-table tbody tr');
    
    rows.forEach(row => {
        const userName = row.querySelector('.user-cell span')?.textContent.toLowerCase() || '';
        const userEmail = row.cells[2]?.textContent.toLowerCase() || '';
        
        if (userName.includes(searchTerm) || userEmail.includes(searchTerm)) {
            row.style.display = '';
        } else {
            row.style.display = 'none';
        }
    });
}

function filterUsers() {
    const roleFilter = document.getElementById('roleFilter').value;
    const statusFilter = document.getElementById('statusFilter').value;
    const rows = document.querySelectorAll('.users-table tbody tr');
    
    rows.forEach(row => {
        const role = row.dataset.role || '';
        const status = row.dataset.status || '';
        
        let showRow = true;
        
        if (roleFilter !== 'all' && !row.querySelector(`.badge-${roleFilter}`)) {
            showRow = false;
        }
        
        if (statusFilter !== 'all' && status !== statusFilter) {
            showRow = false;
        }
        
        row.style.display = showRow ? '' : 'none';
    });
}

function sortUsers() {
    const sortValue = document.getElementById('sortSelect').value;
    const tbody = document.querySelector('.users-table tbody');
    const rows = Array.from(tbody.querySelectorAll('tr'));
    
    rows.sort((a, b) => {
        switch(sortValue) {
            case 'name-asc':
                const nameA = a.querySelector('.user-cell span').textContent;
                const nameB = b.querySelector('.user-cell span').textContent;
                return nameA.localeCompare(nameB);
            case 'name-desc':
                const nameA2 = a.querySelector('.user-cell span').textContent;
                const nameB2 = b.querySelector('.user-cell span').textContent;
                return nameB2.localeCompare(nameA2);
            case 'date-desc':
                return parseInt(b.dataset.id) - parseInt(a.dataset.id);
            case 'date-asc':
                return parseInt(a.dataset.id) - parseInt(b.dataset.id);
            default:
                return 0;
        }
    });
    
    rows.forEach(row => tbody.appendChild(row));
}

function getSelectedUsers() {
    const checkboxes = document.querySelectorAll('.user-checkbox:checked');
    return Array.from(checkboxes).map(cb => cb.value);
}

// Ver usuario
function viewUser(userId) {
    console.log('Ver usuario:', userId);
    window.location.href = `/admin/usuarios/${userId}`;
}

// Editar usuario
function editUser(userId) {
    console.log('Editar usuario:', userId);
    openUserModal('edit', userId);
}

// Eliminar usuario
function deleteUser(userId) {
    if (!confirm('¿Estás seguro de que deseas eliminar este usuario?')) {
        return;
    }
    
    console.log('Eliminar usuario:', userId);
    
    // En producción, petición al servidor
    // fetch(`/api/admin/usuarios/${userId}`, { method: 'DELETE' })
    
    alert(`Usuario #${userId} eliminado correctamente`);
    
    // Simular eliminación de la fila
    const row = document.querySelector(`tr[data-id="${userId}"]`);
    if (row) {
        row.remove();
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