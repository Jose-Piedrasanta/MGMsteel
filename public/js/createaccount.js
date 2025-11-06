document.addEventListener('DOMContentLoaded', function() {
    console.log('✅ CreateAccount.js cargado');
    
    // Referencias a elementos del DOM
    const createAccountForm = document.getElementById('createAccountForm');
    const nombreInput = document.getElementById('nombre');
    const apellidoInput = document.getElementById('apellido');
    const emailInput = document.getElementById('email');
    const telefonoInput = document.getElementById('telefono');
    const passwordInput = document.getElementById('password');
    const confirmPasswordInput = document.getElementById('confirmPassword');
    const termsCheckbox = document.getElementById('terms');

    // Función para validar email
    function isValidEmail(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    }

    // Función para validar teléfono (formato guatemalteco)
    function isValidPhone(phone) {
        const phoneRegex = /^[\+]?[(]?[0-9]{3}[)]?[-\s\.]?[0-9]{3}[-\s\.]?[0-9]{4,6}$/;
        return phoneRegex.test(phone);
    }

    // Función para validar contraseña
    function isValidPassword(password) {
        return password.length >= 6;
    }

    // Función para validar que las contraseñas coincidan
    function passwordsMatch(password, confirmPassword) {
        return password === confirmPassword;
    }

    // Validación en tiempo real del email
    emailInput.addEventListener('blur', function() {
        if (this.value && !isValidEmail(this.value)) {
            this.style.borderColor = '#dc3545';
        } else if (this.value) {
            this.style.borderColor = '#d4af37';
        } else {
            this.style.borderColor = '#e0e0e0';
        }
    });

    // Validación en tiempo real del teléfono
    telefonoInput.addEventListener('blur', function() {
        if (this.value && !isValidPhone(this.value)) {
            this.style.borderColor = '#dc3545';
        } else if (this.value) {
            this.style.borderColor = '#d4af37';
        } else {
            this.style.borderColor = '#e0e0e0';
        }
    });

    // Validación en tiempo real de la contraseña
    passwordInput.addEventListener('input', function() {
        const hint = this.parentElement.querySelector('.password-hint');
        if (this.value.length > 0 && this.value.length < 6) {
            hint.style.color = '#dc3545';
            this.style.borderColor = '#dc3545';
        } else if (this.value.length >= 6) {
            hint.style.color = '#28a745';
            this.style.borderColor = '#d4af37';
        } else {
            hint.style.color = '#666';
            this.style.borderColor = '#e0e0e0';
        }
    });

    // Validación en tiempo real de confirmar contraseña
    confirmPasswordInput.addEventListener('input', function() {
        if (this.value && !passwordsMatch(passwordInput.value, this.value)) {
            this.style.borderColor = '#dc3545';
        } else if (this.value && passwordsMatch(passwordInput.value, this.value)) {
            this.style.borderColor = '#28a745';
        } else {
            this.style.borderColor = '#e0e0e0';
        }
    });

    // Manejar envío del formulario
    createAccountForm.addEventListener('submit', function(e) {
        console.log('📝 Formulario enviado');
        
        const nombre = nombreInput.value.trim();
        const apellido = apellidoInput.value.trim();
        const email = emailInput.value.trim();
        const telefono = telefonoInput.value.trim();
        const password = passwordInput.value;
        const confirmPassword = confirmPasswordInput.value;
        const termsAccepted = termsCheckbox.checked;

        console.log('Validando datos...');

        // Validar nombre
        if (!nombre || nombre.length < 2) {
            e.preventDefault();
            console.log('❌ Nombre inválido');
            alert('❌ Por favor ingresa un nombre válido (mínimo 2 caracteres)');
            nombreInput.focus();
            return;
        }

        // Validar apellido
        if (!apellido || apellido.length < 2) {
            e.preventDefault();
            console.log('❌ Apellido inválido');
            alert('❌ Por favor ingresa un apellido válido (mínimo 2 caracteres)');
            apellidoInput.focus();
            return;
        }

        // Validar email
        if (!isValidEmail(email)) {
            e.preventDefault();
            console.log('❌ Email inválido');
            alert('❌ Por favor ingresa un correo electrónico válido');
            emailInput.focus();
            return;
        }

        // Validar teléfono
        if (!isValidPhone(telefono)) {
            e.preventDefault();
            console.log('❌ Teléfono inválido');
            alert('❌ Por favor ingresa un número de teléfono válido');
            telefonoInput.focus();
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

        // Validar que las contraseñas coincidan
        if (!passwordsMatch(password, confirmPassword)) {
            e.preventDefault();
            console.log('❌ Passwords no coinciden');
            alert('❌ Las contraseñas no coinciden');
            confirmPasswordInput.focus();
            return;
        }

        // Validar términos y condiciones
        if (!termsAccepted) {
            e.preventDefault();
            console.log('❌ Términos no aceptados');
            alert('❌ Debes aceptar los términos y condiciones');
            return;
        }

        // Si llegamos aquí, todas las validaciones pasaron
        // El formulario se enviará al servidor (NO prevenimos el submit)
        console.log('✅ Todas las validaciones pasadas');
        console.log('📤 Enviando datos al servidor...');
        // NO pongas e.preventDefault() aquí - deja que el form se envíe
    });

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