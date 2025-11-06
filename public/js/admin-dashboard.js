document.addEventListener('DOMContentLoaded', function() {
    console.log('✅ Admin Dashboard JS cargado');

    // Animación de las tarjetas de estadísticas
    const statCards = document.querySelectorAll('.stat-card');
    statCards.forEach((card, index) => {
        card.style.opacity = '0';
        card.style.transform = 'translateY(30px)';
        
        setTimeout(() => {
            card.style.transition = 'all 0.6s ease';
            card.style.opacity = '1';
            card.style.transform = 'translateY(0)';
        }, 100 * index);
    });

    // Animación de las barras de progreso
    const progressBars = document.querySelectorAll('.progress-bar');
    progressBars.forEach((bar, index) => {
        const width = bar.style.width;
        bar.style.width = '0';
        
        setTimeout(() => {
            bar.style.transition = 'width 1s ease';
            bar.style.width = width;
        }, 500 + (100 * index));
    });

    // Animación de las secciones
    const sections = document.querySelectorAll('.dashboard-section');
    sections.forEach((section, index) => {
        section.style.opacity = '0';
        section.style.transform = 'translateY(20px)';
        
        setTimeout(() => {
            section.style.transition = 'all 0.5s ease';
            section.style.opacity = '1';
            section.style.transform = 'translateY(0)';
        }, 200 + (100 * index));
    });

    // Actualizar números con animación
    const statNumbers = document.querySelectorAll('.stat-number');
    statNumbers.forEach(statNumber => {
        const finalValue = parseFloat(statNumber.textContent.replace(/[^\d.-]/g, ''));
        if (!isNaN(finalValue) && finalValue > 0) {
            animateValue(statNumber, 0, finalValue, 1500);
        }
    });

    function animateValue(element, start, end, duration) {
        const range = end - start;
        const increment = range / (duration / 16);
        let current = start;
        
        const timer = setInterval(() => {
            current += increment;
            if ((increment > 0 && current >= end) || (increment < 0 && current <= end)) {
                current = end;
                clearInterval(timer);
            }
            
            // Formatear según si es dinero o número
            if (element.textContent.includes('GTQ')) {
                element.textContent = 'GTQ ' + current.toFixed(2);
            } else {
                element.textContent = Math.floor(current);
            }
        }, 16);
    }

    console.log('✅ Animaciones del dashboard inicializadas');
});

// Aplicar ancho de barras de progreso
const progressBars = document.querySelectorAll('.progress-bar[data-width]');
progressBars.forEach(bar => {
    const width = bar.getAttribute('data-width');
    bar.style.width = width + '%';
});