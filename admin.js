// ========================================
// ADMIN DASHBOARD JAVASCRIPT
// ========================================

// State Management
const adminState = {
    currentModule: 'dashboard',
    students: [],
    subjects: [],
    attendanceRecords: [],
    isScanning: false,
    charts: {}
};

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    // Check authentication
    checkAuth();

    // Load data
    loadData();

    // Initialize UI
    initializeNavigation();
    initializeCharts();
    initializeForms();
    initializeScanner();
    initializeExport();

    // Initial render
    updateDashboardStats();
    renderStudentsTable();
    renderSubjectsList();
    renderRecordsTable();
});

// Check Authentication
function checkAuth() {
    const session = sessionStorage.getItem('adminSession');
    if (!session) {
        window.location.href = 'admin-login.html';
    }
}

// Load Data from LocalStorage
function loadData() {
    adminState.students = JSON.parse(localStorage.getItem('students') || '[]');
    let rawSubjects = JSON.parse(localStorage.getItem('subjects') || '[]');
    adminState.attendanceRecords = JSON.parse(localStorage.getItem('attendance') || '[]');

    // Clean subjects (remove null/undefined/empty)
    adminState.subjects = rawSubjects.filter(s => s && s.name && s.code);

    // If no subjects, add defaults ONLY if truly empty and not just cleaned
    if (adminState.subjects.length === 0 && rawSubjects.length === 0) {
        adminState.subjects = [
            { id: 1, name: 'Mathematics', code: 'MATH101' },
            { id: 2, name: 'Physics', code: 'PHY101' },
            { id: 3, name: 'Computer Science', code: 'CS101' }
        ];
        localStorage.setItem('subjects', JSON.stringify(adminState.subjects));
    } else if (adminState.subjects.length !== rawSubjects.length) {
        // Save cleaned version if we filtered something out
        localStorage.setItem('subjects', JSON.stringify(adminState.subjects));
    }
}

// Initialize Navigation
// Initialize Navigation
function initializeNavigation() {
    // Sidebar Navigation
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => {
        item.addEventListener('click', () => {
            const target = item.dataset.target;
            switchModule(target);

            // Auto-close on mobile
            if (window.innerWidth <= 1024) {
                document.querySelector('.sidebar').classList.remove('open');
            }
        });
    });

    // Mobile Sidebar Toggle
    const toggle = document.getElementById('sidebarToggle');
    const sidebar = document.querySelector('.sidebar');

    if (toggle) {
        toggle.addEventListener('click', (e) => {
            e.stopPropagation();
            sidebar.classList.toggle('open');
        });

        // Close sidebar when clicking outside or on the overlay
        document.addEventListener('click', (e) => {
            if (window.innerWidth <= 1024 && sidebar.classList.contains('open')) {
                // Close if clicking the overlay (target === sidebar) OR outside the sidebar entirely
                if (e.target === sidebar || (!sidebar.contains(e.target) && !toggle.contains(e.target))) {
                    sidebar.classList.remove('open');
                }
            }
        });
    }

    // Logout
    document.getElementById('logoutBtn').addEventListener('click', () => {
        sessionStorage.removeItem('adminSession');
        window.location.href = 'admin-login.html';
    });

    // Theme Toggle
    document.getElementById('themeToggle').addEventListener('click', () => {
        const html = document.documentElement;
        const currentTheme = html.getAttribute('data-theme');
        const newTheme = currentTheme === 'light' ? 'dark' : 'light';
        html.setAttribute('data-theme', newTheme);
    });

    // Settings Modal Logic
    const settingsBtn = document.getElementById('settingsBtn');
    const settingsModal = document.getElementById('settingsModal');
    const closeSettings = document.getElementById('closeSettings');
    const settingsForm = document.getElementById('settingsForm');

    if (settingsBtn && settingsModal) {
        settingsBtn.addEventListener('click', () => {
            settingsModal.style.display = 'flex';
            // Pre-fill current credentials (demo only)
            const creds = JSON.parse(localStorage.getItem('adminCredentials')) || { username: 'admin', password: '123' };
            document.getElementById('adminUsername').value = creds.username;
            document.getElementById('adminPassword').value = creds.password;
        });

        closeSettings.addEventListener('click', () => {
            settingsModal.style.display = 'none';
        });

        // Close on outside click
        settingsModal.addEventListener('click', (e) => {
            if (e.target === settingsModal) {
                settingsModal.style.display = 'none';
            }
        });

        // Handle Save
        settingsForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const newUsername = document.getElementById('adminUsername').value;
            const newPassword = document.getElementById('adminPassword').value;

            if (newUsername && newPassword) {
                localStorage.setItem('adminCredentials', JSON.stringify({ username: newUsername, password: newPassword }));
                alert('Admin credentials updated successfully!');
                settingsModal.style.display = 'none';
            }
        });
    }

    // Delete Modal Logic
    const deleteModal = document.getElementById('deleteModal');
    const closeDeleteModal = document.getElementById('closeDeleteModal');
    const cancelDeleteBtn = document.getElementById('cancelDeleteBtn');
    const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');

    if (deleteModal) {
        closeDeleteModal.addEventListener('click', () => {
            deleteModal.style.display = 'none';
            window.subjectToDeleteId = null;
        });

        cancelDeleteBtn.addEventListener('click', () => {
            deleteModal.style.display = 'none';
            window.subjectToDeleteId = null;
        });

        confirmDeleteBtn.addEventListener('click', () => {
            if (window.subjectToDeleteId) {
                if (window.deleteType === 'student') {
                    confirmDeleteStudent(window.subjectToDeleteId);
                } else {
                    confirmDeleteSubject(window.subjectToDeleteId);
                }
                deleteModal.style.display = 'none';
                window.subjectToDeleteId = null;
                window.deleteType = null;
            }
        });

        // Close on outside click
        deleteModal.addEventListener('click', (e) => {
            if (e.target === deleteModal) {
                deleteModal.style.display = 'none';
                window.subjectToDeleteId = null;
                window.deleteType = null;
            }
        });
    }
}

// Switch Module
function switchModule(moduleId) {
    // Update Nav
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
        if (item.dataset.target === moduleId) item.classList.add('active');
    });

    // Update Content
    document.querySelectorAll('.module').forEach(mod => {
        mod.classList.remove('active');
    });
    document.getElementById(moduleId).classList.add('active');

    // Update Title
    const titles = {
        dashboard: 'Dashboard',
        register: 'Register Student',
        students: 'Manage Students',
        subjects: 'Manage Subjects',
        scan: 'Face Scan Attendance',
        records: 'View Records'
    };
    document.getElementById('pageTitle').textContent = titles[moduleId];

    // Stop scanner if leaving scan module
    if (adminState.currentModule === 'scan' && moduleId !== 'scan') {
        stopScanner();
    }

    adminState.currentModule = moduleId;

    // Refresh data if needed
    if (moduleId === 'dashboard') updateDashboardStats();
    if (moduleId === 'records') renderRecordsTable();
}

// Initialize Charts
function initializeCharts() {
    // Weekly Attendance Chart
    const weeklyCtx = document.getElementById('weeklyChart').getContext('2d');
    adminState.charts.weekly = new Chart(weeklyCtx, {
        type: 'line',
        data: {
            labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
            datasets: [{
                label: 'Attendance',
                data: [65, 59, 80, 81, 56, 55],
                borderColor: '#0084ff',
                backgroundColor: 'rgba(0, 132, 255, 0.1)',
                tension: 0.4,
                fill: true
            }]
        },
        options: {
            responsive: true,
            plugins: { legend: { display: false } },
            scales: {
                y: { beginAtZero: true, grid: { color: 'rgba(255,255,255,0.1)' } },
                x: { grid: { color: 'rgba(255,255,255,0.1)' } }
            }
        }
    });

    // Subject Chart
    const subjectCtx = document.getElementById('subjectChart').getContext('2d');
    adminState.charts.subject = new Chart(subjectCtx, {
        type: 'bar',
        data: {
            labels: [], // Dynamic
            datasets: [{
                label: 'Attendance %',
                data: [], // Dynamic
                backgroundColor: [
                    'rgba(0, 132, 255, 0.7)',
                    'rgba(139, 92, 246, 0.7)',
                    'rgba(255, 0, 110, 0.7)',
                    'rgba(0, 245, 255, 0.7)',
                    'rgba(168, 85, 247, 0.7)'
                ],
                borderRadius: 6
            }]
        },
        options: {
            responsive: true,
            plugins: { legend: { display: false } },
            scales: {
                y: { beginAtZero: true, max: 100, grid: { color: 'rgba(255,255,255,0.1)' } },
                x: { grid: { display: false } }
            }
        }
    });

    // Donut Chart
    const donutCtx = document.getElementById('donutChart').getContext('2d');
    adminState.charts.donut = new Chart(donutCtx, {
        type: 'doughnut',
        data: {
            labels: ['Present', 'Absent', 'Late'],
            datasets: [{
                data: [300, 50, 25],
                backgroundColor: ['#10b981', '#ef4444', '#f59e0b'],
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            cutout: '70%',
            plugins: { legend: { position: 'bottom', labels: { color: '#94a3b8' } } }
        }
    });
}

// Update Dashboard Stats
function updateDashboardStats() {
    document.getElementById('totalStudents').textContent = adminState.students.length;
    document.getElementById('totalClasses').textContent = adminState.subjects.length;

    // Calculate today's attendance
    const today = new Date().toLocaleDateString();
    const todayCount = adminState.attendanceRecords.filter(r => r.date === today).length;
    document.getElementById('todayAttendance').textContent = todayCount;

    // Calculate average (mock calculation)
    const avg = adminState.students.length > 0
        ? Math.round((todayCount / adminState.students.length) * 100)
        : 0;
    document.getElementById('avgAttendance').textContent = `${avg}%`;

    // Update Subject Chart
    updateSubjectChart();
}

// Initialize Forms (Register Student & Add Subject)
function initializeForms() {
    // Register Student Form
    const regForm = document.getElementById('registrationForm');
    if (regForm) {
        regForm.addEventListener('submit', handleStudentRegistration);
    }

    // Camera Controls for Registration
    document.getElementById('startCameraBtn').addEventListener('click', startRegistrationCamera);
    document.getElementById('captureFaceBtn').addEventListener('click', captureFaceData);

    // Add Subject Form
    const subForm = document.getElementById('subjectForm');
    if (subForm) {
        subForm.addEventListener('submit', handleAddSubject);
    }

    // Student Search
    document.getElementById('studentSearch').addEventListener('input', (e) => {
        const term = e.target.value.toLowerCase();
        const filtered = adminState.students.filter(s =>
            s.name.toLowerCase().includes(term) ||
            s.rollNumber.toLowerCase().includes(term)
        );
        renderStudentsTable(filtered);
    });
}

// Start Registration Camera
async function startRegistrationCamera() {
    const video = document.getElementById('regVideo');
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        video.srcObject = stream;
        document.getElementById('captureFaceBtn').disabled = false;
        document.getElementById('captureStatus').textContent = 'Camera active - Position face in circle';
        document.getElementById('captureStatus').className = 'status-text success';

        // Load models if not loaded
        await faceapi.nets.tinyFaceDetector.loadFromUri('https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.12/model/');
        await faceapi.nets.faceLandmark68Net.loadFromUri('https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.12/model/');
        await faceapi.nets.faceRecognitionNet.loadFromUri('https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.12/model/');

    } catch (error) {
        console.error('Camera error:', error);
        alert('Could not access camera');
    }
}

// Capture Face Data
async function captureFaceData() {
    const video = document.getElementById('regVideo');
    const canvas = document.getElementById('regCanvas');

    // Detect face
    const detection = await faceapi.detectSingleFace(video, new faceapi.TinyFaceDetectorOptions())
        .withFaceLandmarks()
        .withFaceDescriptor();

    if (detection) {
        // Save descriptor temporarily
        window.tempFaceDescriptor = Array.from(detection.descriptor);

        // Draw on canvas
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(video, 0, 0);
        faceapi.draw.drawDetections(canvas, detection);

        document.getElementById('captureStatus').textContent = 'Face captured successfully!';

        // Stop camera
        const stream = video.srcObject;
        stream.getTracks().forEach(track => track.stop());
        video.srcObject = null;
        document.getElementById('captureFaceBtn').disabled = true;

    } else {
        alert('No face detected. Please try again.');
    }
}

// Handle Student Registration
function handleStudentRegistration(e) {
    e.preventDefault();

    if (!window.tempFaceDescriptor) {
        alert('Please capture face data first');
        return;
    }

    const newStudent = {
        id: Date.now(),
        name: document.getElementById('regName').value,
        rollNumber: document.getElementById('regRoll').value,
        email: document.getElementById('regEmail').value,
        course: document.getElementById('regCourse').value,
        faceDescriptor: window.tempFaceDescriptor,
        registeredDate: new Date().toLocaleDateString()
    };

    adminState.students.push(newStudent);
    localStorage.setItem('students', JSON.stringify(adminState.students));

    alert('Student registered successfully!');
    e.target.reset();
    window.tempFaceDescriptor = null;

    // Clear canvas
    const canvas = document.getElementById('regCanvas');
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    document.getElementById('captureStatus').textContent = 'Camera inactive';

    updateDashboardStats();
}

// Render Students Table
function renderStudentsTable(data = adminState.students) {
    const tbody = document.querySelector('#studentsTable tbody');
    tbody.innerHTML = '';

    data.forEach(student => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
      <td>${student.rollNumber}</td>
      <td>${student.name}</td>
      <td>${student.email}</td>
      <td>${student.course}</td>
      <td><span class="badge success">Registered</span></td>
      <td>
        <button class="action-btn btn-delete" onclick="deleteStudent(${student.id})">Delete</button>
      </td>
    `;
        tbody.appendChild(tr);
    });
}

// Delete Student
window.deleteStudent = function (id) {
    window.subjectToDeleteId = id;
    window.deleteType = 'student';
    const deleteModal = document.getElementById('deleteModal');
    if (deleteModal) {
        // Update text for student
        deleteModal.querySelector('p').textContent = 'Are you sure you want to delete this student? This action cannot be undone.';
        deleteModal.style.display = 'flex';
    } else {
        if (confirm('Are you sure you want to delete this student?')) {
            confirmDeleteStudent(id);
        }
    }
};

// Confirm Delete Student
function confirmDeleteStudent(id) {
    adminState.students = adminState.students.filter(s => s.id !== id);
    localStorage.setItem('students', JSON.stringify(adminState.students));
    renderStudentsTable();
    updateDashboardStats();
}

// Handle Add Subject
function handleAddSubject(e) {
    e.preventDefault();

    const name = document.getElementById('subjectName').value.trim();
    const code = document.getElementById('subjectCode').value.trim();

    if (!name || !code) {
        alert('Please fill in both Subject Name and Code.');
        return;
    }

    // Check for duplicates
    const exists = adminState.subjects.some(s =>
        s.name.toLowerCase() === name.toLowerCase() ||
        s.code.toLowerCase() === code.toLowerCase()
    );

    if (exists) {
        alert('Subject with this Name or Code already exists!');
        return;
    }

    const newSubject = {
        id: Date.now(),
        name: name,
        code: code
    };

    adminState.subjects.push(newSubject);
    localStorage.setItem('subjects', JSON.stringify(adminState.subjects));

    e.target.reset();
    renderSubjectsList();
    updateDashboardStats();
}

// Render Subjects List
function renderSubjectsList() {
    const container = document.getElementById('subjectList');
    const scanSelect = document.getElementById('scanSubjectSelect');
    const filterSelect = document.getElementById('filterSubject');

    container.innerHTML = '';

    // Reset selects
    scanSelect.innerHTML = '<option value="">Select Subject</option>';
    filterSelect.innerHTML = '<option value="all">All Subjects</option>';

    adminState.subjects.forEach(sub => {
        // Skip invalid entries
        if (!sub || !sub.name || !sub.code) return;

        // List Item
        const div = document.createElement('div');
        div.className = 'subject-item';
        div.innerHTML = `
      <div class="subject-info">
        <h4>${sub.name}</h4>
        <p>${sub.code}</p>
      </div>
      <button class="action-btn btn-delete" onclick="deleteSubject(${sub.id})">×</button>
    `;
        container.appendChild(div);

        // Options
        const opt1 = document.createElement('option');
        opt1.value = sub.name;
        opt1.textContent = sub.name;
        scanSelect.appendChild(opt1);

        const opt2 = document.createElement('option');
        opt2.value = sub.name;
        opt2.textContent = sub.name;
        filterSelect.appendChild(opt2);
    });
}

// Update Subject Chart Data
function updateSubjectChart() {
    if (!adminState.charts.subject) return;

    const labels = adminState.subjects.map(s => s.name);
    const data = adminState.subjects.map(s => {
        // Calculate attendance % for this subject
        // This is a simplified calculation: (Total Present / (Total Students * Total Classes Held)) * 100
        // For now, we'll just count total present records for this subject
        const presentCount = adminState.attendanceRecords.filter(r => r.subject === s.name).length;
        // Mocking "Total Classes Held" as 1 for now to avoid 0 division, or just showing raw count
        // Better: Show raw count or normalize if we tracked class sessions. 
        // Let's show raw count for now as it's more accurate than a fake %.
        return presentCount;
    });

    // Update chart
    adminState.charts.subject.data.labels = labels;
    adminState.charts.subject.data.datasets[0].data = data;
    adminState.charts.subject.data.datasets[0].label = 'Total Present'; // Update label
    adminState.charts.subject.update();
}

// Delete Subject (Opens Modal)
window.deleteSubject = function (id) {
    window.subjectToDeleteId = id;
    window.deleteType = 'subject';
    const deleteModal = document.getElementById('deleteModal');
    if (deleteModal) {
        // Update text for subject
        deleteModal.querySelector('p').textContent = 'Are you sure you want to delete this subject? This action cannot be undone.';
        deleteModal.style.display = 'flex';
    } else {
        // Fallback if modal missing
        if (confirm('Delete this subject?')) {
            confirmDeleteSubject(id);
        }
    }
};

// Confirm Delete Subject
function confirmDeleteSubject(id) {
    adminState.subjects = adminState.subjects.filter(s => s.id !== id);
    localStorage.setItem('subjects', JSON.stringify(adminState.subjects));
    renderSubjectsList();
    updateDashboardStats();
}

// Initialize Scanner
function initializeScanner() {
    document.getElementById('startScanBtn').addEventListener('click', startScanner);
    document.getElementById('stopScanBtn').addEventListener('click', stopScanner);
}

// Start Scanner
async function startScanner() {
    const subject = document.getElementById('scanSubjectSelect').value;
    if (!subject) {
        alert('Please select a subject first');
        return;
    }

    const video = document.getElementById('scanVideo');
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        video.srcObject = stream;

        document.getElementById('startScanBtn').style.display = 'none';
        document.getElementById('stopScanBtn').style.display = 'inline-block';

        adminState.isScanning = true;
        detectFacesLoop(video, subject);

    } catch (error) {
        console.error('Scanner error:', error);
        alert('Camera access failed');
    }
}

// Stop Scanner
function stopScanner() {
    const video = document.getElementById('scanVideo');
    if (video.srcObject) {
        video.srcObject.getTracks().forEach(track => track.stop());
        video.srcObject = null;
    }

    document.getElementById('startScanBtn').style.display = 'inline-block';
    document.getElementById('stopScanBtn').style.display = 'none';
    adminState.isScanning = false;
}

// Detect Faces Loop
async function detectFacesLoop(video, subject) {
    if (!adminState.isScanning) return;

    const canvas = document.getElementById('scanCanvas');
    const displaySize = { width: video.videoWidth, height: video.videoHeight };
    faceapi.matchDimensions(canvas, displaySize);

    try {
        const detections = await faceapi.detectAllFaces(video, new faceapi.TinyFaceDetectorOptions())
            .withFaceLandmarks()
            .withFaceDescriptors();

        const resizedDetections = faceapi.resizeResults(detections, displaySize);
        canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
        faceapi.draw.drawDetections(canvas, resizedDetections);

        // Match faces
        if (detections.length > 0) {
            matchAndMarkAttendance(detections, subject);
        }

    } catch (error) {
        console.error('Detection error:', error);
    }

    if (adminState.isScanning) {
        requestAnimationFrame(() => detectFacesLoop(video, subject));
    }
}

// Match and Mark Attendance
function matchAndMarkAttendance(detections, subject) {
    detections.forEach(detection => {
        let bestMatch = null;
        let bestDistance = 0.6;

        adminState.students.forEach(student => {
            // Reconstruct Float32Array from stored array
            const storedDescriptor = new Float32Array(student.faceDescriptor);
            const distance = faceapi.euclideanDistance(detection.descriptor, storedDescriptor);

            if (distance < bestDistance) {
                bestDistance = distance;
                bestMatch = student;
            }
        });

        if (bestMatch) {
            markAttendance(bestMatch, subject);
        }
    });
}

// Mark Attendance
function markAttendance(student, subject) {
    const now = new Date();
    const dateStr = now.toLocaleDateString();

    // Check duplicate
    const exists = adminState.attendanceRecords.some(r =>
        r.studentId === student.id &&
        r.subject === subject &&
        r.date === dateStr
    );

    if (!exists) {
        const record = {
            id: Date.now(),
            studentId: student.id,
            studentName: student.name,
            rollNumber: student.rollNumber,
            subject: subject,
            date: dateStr,
            time: now.toLocaleTimeString(),
            status: 'Present'
        };

        adminState.attendanceRecords.push(record);
        localStorage.setItem('attendance', JSON.stringify(adminState.attendanceRecords));

        // Log to UI
        const log = document.getElementById('liveAttendanceLog');
        const entry = document.createElement('div');
        entry.className = 'result-item fade-in';
        entry.innerHTML = `✅ Marked: <strong>${student.name}</strong> (${student.rollNumber})`;
        log.prepend(entry);

        // Update stats
        updateDashboardStats();
    }
}

// Render Records Table
function renderRecordsTable() {
    const tbody = document.querySelector('#recordsTable tbody');
    const filterSub = document.getElementById('filterSubject').value;
    const filterDate = document.getElementById('filterDate').value;

    let filtered = adminState.attendanceRecords;

    if (filterSub !== 'all') {
        filtered = filtered.filter(r => r.subject === filterSub);
    }

    if (filterDate) {
        const dateStr = new Date(filterDate).toLocaleDateString();
        filtered = filtered.filter(r => r.date === dateStr);
    }

    tbody.innerHTML = '';
    filtered.forEach(record => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
      <td>${record.date}</td>
      <td>${record.time}</td>
      <td>${record.studentName}</td>
      <td>${record.rollNumber}</td>
      <td>${record.subject}</td>
      <td><span class="badge success">Present</span></td>
    `;
        tbody.appendChild(tr);
    });
}

// Initialize Export
function initializeExport() {
    // Filter listeners
    document.getElementById('filterSubject').addEventListener('change', renderRecordsTable);
    document.getElementById('filterDate').addEventListener('change', renderRecordsTable);

    // Copy
    document.getElementById('copyBtn').addEventListener('click', () => {
        const table = document.getElementById('recordsTable');
        let text = 'Student Name\tRoll Number\n'; // Header

        // Iterate through rows (skipping header row 0)
        for (let i = 1; i < table.rows.length; i++) {
            const row = table.rows[i];
            // Name is index 2, Roll is index 3 based on table structure
            const name = row.cells[2].innerText;
            const roll = row.cells[3].innerText;
            text += `${name}\t${roll}\n`;
        }

        navigator.clipboard.writeText(text).then(() => alert('Copied Name & Roll Number to clipboard!'));
    });

    // Excel
    document.getElementById('excelBtn').addEventListener('click', () => {
        const wb = XLSX.utils.book_new();
        const ws = XLSX.utils.table_to_sheet(document.getElementById('recordsTable'));
        XLSX.utils.book_append_sheet(wb, ws, "Attendance");
        XLSX.writeFile(wb, "Attendance_Report.xlsx");
    });

    // PDF
    document.getElementById('pdfBtn').addEventListener('click', () => {
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();
        doc.text("Attendance Report", 14, 15);
        doc.autoTable({ html: '#recordsTable', startY: 20 });
        doc.save("Attendance_Report.pdf");
    });
}
