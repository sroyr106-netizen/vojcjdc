// ========================================
// STUDENT DASHBOARD JAVASCRIPT
// ========================================

// State Management
const studentState = {
    student: null,
    attendanceRecords: [],
    subjects: []
};

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    // Check authentication
    checkAuth();

    // Load data
    loadData();

    // Initialize UI
    initializeUI();

    // Render
    renderStats();
    renderTimeline();
});

// Check Authentication
function checkAuth() {
    const session = sessionStorage.getItem('studentSession');
    if (!session) {
        window.location.href = 'student-login.html';
    } else {
        studentState.student = JSON.parse(session);
    }
}

// Load Data
function loadData() {
    // Load all records
    const allRecords = JSON.parse(localStorage.getItem('attendance') || '[]');

    // Filter for current student
    studentState.attendanceRecords = allRecords.filter(r =>
        r.studentId === studentState.student.id ||
        r.rollNumber === studentState.student.rollNumber
    );

    // Load subjects
    studentState.subjects = JSON.parse(localStorage.getItem('subjects') || '[]');

    // Sort records by date (newest first)
    studentState.attendanceRecords.sort((a, b) => {
        // Combine date and time for sorting
        const dateA = new Date(`${a.date} ${a.time}`);
        const dateB = new Date(`${b.date} ${b.time}`);
        return dateB - dateA;
    });
}

// Initialize UI
function initializeUI() {
    // Set profile info
    document.getElementById('studentName').textContent = studentState.student.name;
    document.getElementById('studentRoll').textContent = `Roll No: ${studentState.student.rollNumber}`;

    // Logout
    document.getElementById('logoutBtn').addEventListener('click', () => {
        sessionStorage.removeItem('studentSession');
        window.location.href = 'student-login.html';
    });

    // Filter
    const filter = document.getElementById('subjectFilter');

    // Populate filter options
    const uniqueSubjects = [...new Set(studentState.attendanceRecords.map(r => r.subject))];
    uniqueSubjects.forEach(sub => {
        const opt = document.createElement('option');
        opt.value = sub;
        opt.textContent = sub;
        filter.appendChild(opt);
    });

    // Filter event
    filter.addEventListener('change', (e) => {
        renderTimeline(e.target.value);
    });
}

// Render Stats
function renderStats() {
    const totalClasses = studentState.attendanceRecords.length; // Assuming 1 record = 1 class for simplicity in demo
    const present = studentState.attendanceRecords.filter(r => r.status === 'Present').length;
    const absent = studentState.attendanceRecords.filter(r => r.status === 'Absent').length;

    // Calculate percentage
    const percent = totalClasses > 0 ? Math.round((present / totalClasses) * 100) : 0;

    // Update DOM
    animateValue('totalClasses', 0, totalClasses, 1000);
    animateValue('totalPresent', 0, present, 1000);
    animateValue('totalAbsent', 0, absent, 1000);
    document.getElementById('attendancePercent').textContent = `${percent}%`;

    // Color code percentage
    const percentEl = document.getElementById('attendancePercent');
    if (percent >= 75) percentEl.style.color = '#10b981';
    else if (percent >= 60) percentEl.style.color = '#f59e0b';
    else percentEl.style.color = '#ef4444';
}

// Render Timeline
function renderTimeline(filterSubject = 'all') {
    const timeline = document.getElementById('attendanceTimeline');
    timeline.innerHTML = '';

    let records = studentState.attendanceRecords;

    if (filterSubject !== 'all') {
        records = records.filter(r => r.subject === filterSubject);
    }

    if (records.length === 0) {
        timeline.innerHTML = '<div class="text-center text-muted">No attendance records found</div>';
        return;
    }

    records.forEach((record, index) => {
        const item = document.createElement('div');
        item.className = 'timeline-item';
        item.style.animationDelay = `${index * 0.1}s`;

        item.innerHTML = `
      <div class="timeline-dot"></div>
      <div class="timeline-content">
        <div class="timeline-header">
          <span class="timeline-subject">${record.subject}</span>
          <span class="timeline-status status-${record.status.toLowerCase()}">${record.status}</span>
        </div>
        <div class="timeline-date">
          📅 ${record.date} &nbsp; • &nbsp; ⏰ ${record.time}
        </div>
      </div>
    `;

        timeline.appendChild(item);
    });
}

// Animate Value Helper
function animateValue(id, start, end, duration) {
    const obj = document.getElementById(id);
    let startTimestamp = null;
    const step = (timestamp) => {
        if (!startTimestamp) startTimestamp = timestamp;
        const progress = Math.min((timestamp - startTimestamp) / duration, 1);
        obj.innerHTML = Math.floor(progress * (end - start) + start);
        if (progress < 1) {
            window.requestAnimationFrame(step);
        }
    };
    window.requestAnimationFrame(step);
}
