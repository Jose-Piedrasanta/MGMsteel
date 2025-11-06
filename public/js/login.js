document.addEventListener('DOMContentLoaded', function() {
    console.log('✅ Login.js cargado');
    
    // Referencias a elementos del DOM
    const loginForm = document.getElementById('loginForm');
    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');
    const forgotPasswordLink = document.getElementById('forgotPassword');

    // Función para validar email
    function isValidEmail(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    }

    // Función para validar contraseña
    function isValidPassword(password) {
        return password.length >= 6;
    }

    // Manejar envío del formulario
    loginForm.addEventListener('submit', function(e) {
        console.log('📝 Formulario de login enviado');
        
        const email = emailInput.value.trim();
        const password = passwordInput.value;

        console.log('Email ingresado:', email);

        // Validar email
        if (!isValidEmail(email)) {
            e.preventDefault();
            console.log('❌ Email inválido');
            alert('❌ Por favor ingresa un correo electrónico válido');
            emailInput.focus();
            return;
        }

        // Validar contraseña
        if (!isValidPassword(password)) {
            e.preventDefault();
            console.log('❌ Password muy corta');
            alert('❌ La contraseña debe tener al menos 6 caracteres');
            passwordInput.focus();
            return;
        }

        // Si llegamos aquí, el formulario se enviará al servidor
        console.log('✅ Validaciones pasadas - Enviando al servidor...');
        // NO pongas e.preventDefault() aquí
    });

    // Manejar "Olvidé mi contraseña"
    if (forgotPasswordLink) {
        forgotPasswordLink.addEventListener('click', function(e) {
            e.preventDefault();
            alert('📧 Se enviará un enlace de recuperación a tu correo electrónico');
        });
    }

    // Animación de focus en los inputs
    const inputs = document.querySelectorAll('.form-group input');
    inputs.forEach(input => {
        input.addEventListener('focus', function() {
            this.parentElement.style.transform = 'scale(1.02)';
            this.parentElement.style.transition = 'transform 0.3s ease';
        });

        input.addEventListener('blur', function() {
            this.parentElement.style.transform = 'scale(1)';
        });
    });
});