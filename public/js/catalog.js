document.addEventListener('DOMContentLoaded', function() {
    const categoryButtons = document.querySelectorAll('.category-btn');
    const priceFilter = document.getElementById('priceFilter');
    const materialFilter = document.getElementById('materialFilter');
    const sortSelect = document.getElementById('sortSelect');
    const searchInput = document.getElementById('searchInput');
    const productCards = document.querySelectorAll('.product-card');

    if (categoryButtons.length > 0) {
        categoryButtons.forEach(button => {
            button.addEventListener('click', function() {
                categoryButtons.forEach(btn => btn.classList.remove('active'));
                this.classList.add('active');
                filterProducts();
            });
        });
    }

    if (priceFilter) {
        priceFilter.addEventListener('change', filterProducts);
    }

    if (materialFilter) {
        materialFilter.addEventListener('change', filterProducts);
    }

    if (sortSelect) {
        sortSelect.addEventListener('change', sortProducts);
    }

    if (searchInput) {
        searchInput.addEventListener('input', filterProducts);
    }

    function filterProducts() {
        const activeCategory = document.querySelector('.category-btn.active');
        const category = activeCategory ? activeCategory.dataset.category : 'all';
        const priceRange = priceFilter ? priceFilter.value : 'all';
        const material = materialFilter ? materialFilter.value : 'all';
        const searchTerm = searchInput ? searchInput.value.toLowerCase() : '';

        let visibleCount = 0;

        productCards.forEach(card => {
            const cardCategory = card.dataset.category;
            const cardPrice = parseFloat(card.dataset.price);
            const cardMaterial = card.dataset.material;
            const cardName = card.querySelector('.product-name') ? 
                             card.querySelector('.product-name').textContent.toLowerCase() : '';

            let showCard = true;

            if (category !== 'all' && cardCategory !== category) {
                showCard = false;
            }

            if (priceRange !== 'all') {
                const [min, max] = priceRange.split('-').map(Number);
                if (max) {
                    if (cardPrice < min || cardPrice > max) {
                        showCard = false;
                    }
                } else {
                    if (cardPrice < min) {
                        showCard = false;
                    }
                }
            }

            if (material !== 'all' && cardMaterial !== material) {
                showCard = false;
            }

            if (searchTerm && !cardName.includes(searchTerm)) {
                showCard = false;
            }

            if (showCard) {
                card.style.display = 'block';
                visibleCount++;
            } else {
                card.style.display = 'none';
            }
        });

        updateNoResultsMessage(visibleCount);
    }

    function sortProducts() {
        const sortValue = sortSelect.value;
        const productGrid = document.querySelector('.product-grid');
        if (!productGrid) return;
        
        const cards = Array.from(productCards);

        cards.sort((a, b) => {
            const priceA = parseFloat(a.dataset.price);
            const priceB = parseFloat(b.dataset.price);
            const nameA = a.querySelector('.product-name') ? 
                         a.querySelector('.product-name').textContent : '';
            const nameB = b.querySelector('.product-name') ? 
                         b.querySelector('.product-name').textContent : '';

            switch(sortValue) {
                case 'price-asc':
                    return priceA - priceB;
                case 'price-desc':
                    return priceB - priceA;
                case 'name-asc':
                    return nameA.localeCompare(nameB);
                case 'name-desc':
                    return nameB.localeCompare(nameA);
                default:
                    return 0;
            }
        });

        cards.forEach(card => productGrid.appendChild(card));
    }

    function updateNoResultsMessage(count) {
        let noResultsMsg = document.querySelector('.no-results-message');
        const productGrid = document.querySelector('.product-grid');
        
        if (count === 0) {
            if (!noResultsMsg && productGrid) {
                noResultsMsg = document.createElement('div');
                noResultsMsg.className = 'no-results-message';
                noResultsMsg.innerHTML = `
                    <p style="text-align: center; padding: 3rem; color: #666; grid-column: 1 / -1;">
                        No se encontraron productos que coincidan con tu búsqueda.
                    </p>
                `;
                productGrid.appendChild(noResultsMsg);
            }
        } else {
            if (noResultsMsg) {
                noResultsMsg.remove();
            }
        }
    }

    const addToCartButtons = document.querySelectorAll('.add-to-cart-btn');
    addToCartButtons.forEach(button => {
        button.addEventListener('click', function(e) {
            e.preventDefault();
            const productCard = this.closest('.product-card');
            const productName = productCard.querySelector('.product-name') ? 
                               productCard.querySelector('.product-name').textContent : 'Producto';
            
            alert(productName + ' agregado al carrito');
        });
    });
});