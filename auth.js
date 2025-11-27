// ========================================
// AUTHENTICATION JAVASCRIPT
// ========================================

// Initialize authentication
document.addEventListener('DOMContentLoaded', () => {
    initializeAuth();
});

// Initialize Auth Event Listeners
function initializeAuth() {
    const adminForm = document.getElementById('adminLoginForm');
    const studentForm = document.getElementById('studentLoginForm');

    if (adminForm) {
        adminForm.addEventListener('submit', handleAdminLogin);
    }

    if (studentForm) {
        studentForm.addEventListener('submit', handleStudentLogin);
    }
}

// Handle Admin Login
function handleAdminLogin(e) {
    e.preventDefault();

    const username = document.getElementById('adminUsername').value.trim();
    const password = document.getElementById('adminPassword').value;
    const submitBtn = e.target.querySelector('button[type="submit"]');

    // Clear previous messages
    clearMessages();

    // Add loading state
    submitBtn.classList.add('loading');

    // Simulate authentication delay
    setTimeout(() => {
        // Demo credentials (replace with actual authentication)
        if (username === 'admin' && password === 'admin123') {
            // Store session
            sessionStorage.setItem('adminSession', JSON.stringify({
                username: username,
                role: 'admin',
                loginTime: new Date().toISOString()
            }));

            // Show success message
            showMessage('success', 'Login successful! Redirecting...');

            // Redirect to admin dashboard
            setTimeout(() => {
                window.location.href = 'admin.html';
            }, 1000);
        } else {
            // Show error message
            submitBtn.classList.remove('loading');
            showMessage('error', 'Invalid username or password');
        }
    }, 1000);
}

// Handle Student Login
function handleStudentLogin(e) {
    e.preventDefault();

    const rollNumber = document.getElementById('studentRoll').value.trim();
    const password = document.getElementById('studentPassword').value;
    const submitBtn = e.target.querySelector('button[type="submit"]');

    // Clear previous messages
    clearMessages();

    // Add loading state
    submitBtn.classList.add('loading');

    // Simulate authentication delay
    setTimeout(() => {
        // Get students from localStorage
        const students = JSON.parse(localStorage.getItem('students') || '[]');

        // Find student by roll number
        const student = students.find(s => s.rollNumber === rollNumber);

        // Demo: Accept any password for registered students, or use default password
        if (student || (rollNumber && password === 'student123')) {
            const studentData = student || {
                id: Date.now(),
                name: 'Demo Student',
                rollNumber: rollNumber,
                email: `${rollNumber}@student.edu`
            };

            // Store session
            sessionStorage.setItem('studentSession', JSON.stringify({
                ...studentData,
                role: 'student',
                loginTime: new Date().toISOString()
            }));

            // Show success message
            showMessage('success', 'Login successful! Redirecting...');

            // Redirect to student dashboard
            setTimeout(() => {
                window.location.href = 'student.html';
            }, 1000);
        } else {
            // Show error message
            submitBtn.classList.remove('loading');
            showMessage('error', 'Invalid roll number or password');
        }
    }, 1000);
}

// Show Message
function showMessage(type, text) {
    const form = document.querySelector('.auth-form');

    // Remove existing messages
    clearMessages();

    // Create message element
    const messageDiv = document.createElement('div');
    messageDiv.className = `${type}-message`;
    messageDiv.textContent = text;

    // Insert before form
    form.parentNode.insertBefore(messageDiv, form);
}

// Clear Messages
function clearMessages() {
    const messages = document.querySelectorAll('.error-message, .success-message');
    messages.forEach(msg => msg.remove());
}

// Check if user is already logged in
function checkExistingSession() {
    const adminSession = sessionStorage.getItem('adminSession');
    const studentSession = sessionStorage.getItem('studentSession');

    // If on login page and already logged in, redirect to dashboard
    if (window.location.pathname.includes('admin-login.html') && adminSession) {
        window.location.href = 'admin.html';
    }

    if (window.location.pathname.includes('student-login.html') && studentSession) {
        window.location.href = 'student.html';
    }
}

// Run session check
checkExistingSession();

// Logout function (to be used in dashboards)
function logout(role) {
    if (role === 'admin') {
        sessionStorage.removeItem('adminSession');
        window.location.href = 'admin-login.html';
    } else if (role === 'student') {
        sessionStorage.removeItem('studentSession');
        window.location.href = 'student-login.html';
    }
}

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        logout
    };
}
