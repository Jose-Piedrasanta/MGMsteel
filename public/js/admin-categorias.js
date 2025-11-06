// admin-categorias.js - Gestión de categorías en el admin

document.addEventListener('DOMContentLoaded', function() {
    initCategoriesPage();
});

function initCategoriesPage() {
    // Botón agregar categoría
    const addCategoryBtn = document.getElementById('addCategoryBtn');
    if (addCategoryBtn) {
        addCategoryBtn.addEventListener('click', () => openCategoryModal('add'));
    }
    
    // Cerrar modal
    const closeModalBtn = document.querySelector('.close-modal');
    if (closeModalBtn) {
        closeModalBtn.addEventListener('click', closeCategoryModal);
    }
    
    // Cerrar modal al hacer clic fuera
    const modal = document.getElementById('categoryModal');
    if (modal) {
        modal.addEventListener('click', function(e) {
            if (e.target === modal) {
                closeCategoryModal();
            }
        });
    }
    
    // Formulario de categoría
    const categoryForm = document.getElementById('categoryForm');
    if (categoryForm) {
        categoryForm.addEventListener('submit', handleCategorySubmit);
    }
    
    // Auto-generar slug desde el nombre
    const categoryName = document.getElementById('categoryName');
    const categorySlug = document.getElementById('categorySlug');
    
    if (categoryName && categorySlug) {
        categoryName.addEventListener('input', function() {
            if (!categorySlug.dataset.manualEdit) {
                categorySlug.value = generateSlug(this.value);
            }
        });
        
        categorySlug.addEventListener('input', function() {
            this.dataset.manualEdit = 'true';
        });
    }
    
    // Búsqueda
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        searchInput.addEventListener('input', debounce(searchCategories, 300));
    }
    
    // Filtros
    const statusFilter = document.getElementById('statusFilter');
    if (statusFilter) {
        statusFilter.addEventListener('change', filterCategories);
    }
    
    const sortSelect = document.getElementById('sortSelect');
    if (sortSelect) {
        sortSelect.addEventListener('change', sortCategories);
    }
    
    // Select all checkbox
    const selectAll = document.getElementById('selectAll');
    if (selectAll) {
        selectAll.addEventListener('change', function() {
            const checkboxes = document.querySelectorAll('.category-checkbox');
            checkboxes.forEach(cb => cb.checked = this.checked);
        });
    }
}

function openCategoryModal(mode = 'add', categoryId = null) {
    const modal = document.getElementById('categoryModal');
    const modalTitle = document.getElementById('modalTitle');
    const form = document.getElementById('categoryForm');
    
    if (!modal || !form) return;
    
    // Limpiar formulario
    form.reset();
    document.getElementById('categoryId').value = '';
    
    if (mode === 'add') {
        modalTitle.textContent = 'Agregar Categoría';
    } else if (mode === 'edit') {
        modalTitle.textContent = 'Editar Categoría';
        if (categoryId) {
            loadCategoryData(categoryId);
        }
    }
    
    modal.style.display = 'flex';
}

function closeCategoryModal() {
    const modal = document.getElementById('categoryModal');
    if (modal) {
        modal.style.display = 'none';
        document.getElementById('categoryForm').reset();
    }
}

function loadCategoryData(categoryId) {
    console.log('Cargando datos de categoría:', categoryId);
    
    // En producción, esto haría una petición al servidor
    // fetch(`/api/admin/categorias/${categoryId}`)
    //     .then(response => response.json())
    //     .then(data => populateForm(data));
    
    // Datos de ejemplo
    const exampleData = {
        1: { name: 'Anillos', slug: 'anillos', description: 'Anillos de compromiso, bodas y más', status: 'active' },
        2: { name: 'Collares', slug: 'collares', description: 'Collares de oro, plata y piedras preciosas', status: 'active' },
        3: { name: 'Aretes', slug: 'aretes', description: 'Aretes de diferentes estilos y materiales', status: 'active' },
        4: { name: 'Pulseras', slug: 'pulseras', description: 'Pulseras elegantes para toda ocasión', status: 'active' },
        5: { name: 'Relojes', slug: 'relojes', description: 'Relojes de lujo y accesorios', status: 'inactive' }
    };
    
    const data = exampleData[categoryId];
    if (data) {
        document.getElementById('categoryId').value = categoryId;
        document.getElementById('categoryName').value = data.name;
        document.getElementById('categorySlug').value = data.slug;
        document.getElementById('categoryDescription').value = data.description;
        document.getElementById('categoryStatus').value = data.status;
    }
}

function handleCategorySubmit(e) {
    e.preventDefault();
    
    const categoryId = document.getElementById('categoryId').value;
    const formData = new FormData(e.target);
    const data = Object.fromEntries(formData);
    
    console.log('Datos de categoría:', data);
    
    // Validaciones
    if (!data.categoryName || !data.categorySlug) {
        alert('El nombre y slug son obligatorios');
        return;
    }
    
    // En producción, petición al servidor
    if (categoryId) {
        // Actualizar categoría existente
        console.log('Actualizando categoría:', categoryId);
        alert('Categoría actualizada correctamente');
    } else {
        // Crear nueva categoría
        console.log('Creando nueva categoría');
        alert('Categoría creada correctamente');
    }
    
    closeCategoryModal();
    
    // Recargar la página o actualizar la tabla
    // location.reload();
}

function generateSlug(text) {
    return text
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

function searchCategories(e) {
    const searchTerm = e.target.value.toLowerCase();
    const rows = document.querySelectorAll('.categories-table tbody tr');
    
    rows.forEach(row => {
        const categoryName = row.querySelector('.category-cell span')?.textContent.toLowerCase() || '';
        const slug = row.cells[2]?.textContent.toLowerCase() || '';
        const description = row.cells[3]?.textContent.toLowerCase() || '';
        
        if (categoryName.includes(searchTerm) || slug.includes(searchTerm) || description.includes(searchTerm)) {
            row.style.display = '';
        } else {
            row.style.display = 'none';
        }
    });
}

function filterCategories() {
    const statusFilter = document.getElementById('statusFilter').value;
    const rows = document.querySelectorAll('.categories-table tbody tr');
    
    rows.forEach(row => {
        const status = row.dataset.status || '';
        
        if (statusFilter === 'all' || status === statusFilter) {
            row.style.display = '';
        } else {
            row.style.display = 'none';
        }
    });
}

function sortCategories() {
    const sortValue = document.getElementById('sortSelect').value;
    const tbody = document.querySelector('.categories-table tbody');
    const rows = Array.from(tbody.querySelectorAll('tr'));
    
    rows.sort((a, b) => {
        switch(sortValue) {
            case 'name-asc':
                const nameA = a.querySelector('.category-cell span').textContent;
                const nameB = b.querySelector('.category-cell span').textContent;
                return nameA.localeCompare(nameB);
            case 'name-desc':
                const nameA2 = a.querySelector('.category-cell span').textContent;
                const nameB2 = b.querySelector('.category-cell span').textContent;
                return nameB2.localeCompare(nameA2);
            case 'products-desc':
                const countA = parseInt(a.querySelector('.count-badge').textContent);
                const countB = parseInt(b.querySelector('.count-badge').textContent);
                return countB - countA;
            case 'products-asc':
                const countA2 = parseInt(a.querySelector('.count-badge').textContent);
                const countB2 = parseInt(b.querySelector('.count-badge').textContent);
                return countA2 - countB2;
            case 'date-desc':
                return parseInt(b.dataset.id) - parseInt(a.dataset.id);
            default:
                return 0;
        }
    });
    
    rows.forEach(row => tbody.appendChild(row));
}

// Ver categoría
function viewCategory(categoryId) {
    console.log('Ver categoría:', categoryId);
    window.location.href = `/admin/categorias/${categoryId}`;
}

// Editar categoría
function editCategory(categoryId) {
    console.log('Editar categoría:', categoryId);
    openCategoryModal('edit', categoryId);
}

// Eliminar categoría
function deleteCategory(categoryId) {
    if (!confirm('¿Estás seguro de que deseas eliminar esta categoría?')) {
        return;
    }
    
    console.log('Eliminar categoría:', categoryId);
    
    // En producción, petición al servidor
    // fetch(`/api/admin/categorias/${categoryId}`, { method: 'DELETE' })
    
    alert(`Categoría #${categoryId} eliminada correctamente`);
    
    // Simular eliminación de la fila
    const row = document.querySelector(`tr[data-id="${categoryId}"]`);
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