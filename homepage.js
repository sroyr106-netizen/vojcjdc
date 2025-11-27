// ========================================
// HOMEPAGE JAVASCRIPT - AI ATTENDANCE SYSTEM
// ========================================

// State Management
const state = {
    modelsLoaded: false,
    scanning: false,
    currentSubject: '',
    students: [],
    attendanceRecords: []
};

// Initialize on page load
document.addEventListener('DOMContentLoaded', async () => {
    await loadFaceAPIModels();
    initializeEventListeners();
    loadStudentsFromStorage();
    loadSubjectsFromStorage(); // Load subjects from Admin
    loadAttendanceFromStorage();
});

// Load Subjects from LocalStorage (Synced with Admin)
function loadSubjectsFromStorage() {
    const storedSubjects = localStorage.getItem('subjects');
    const subjectSelect = document.getElementById('subject-select');

    if (storedSubjects && subjectSelect) {
        const subjects = JSON.parse(storedSubjects);

        // Clear existing options except the first one
        subjectSelect.innerHTML = '<option value="">-- Select Subject --</option>';

        subjects.forEach(sub => {
            const option = document.createElement('option');
            option.value = sub.name;
            option.textContent = sub.name;
            subjectSelect.appendChild(option);
        });

        console.log(`Loaded ${subjects.length} subjects from storage`);
    }
}

// Load Face-API.js Models
async function loadFaceAPIModels() {
    try {
        const MODEL_URL = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.12/model/';

        updateScanStatus('Loading AI models...', 'scanning');

        await Promise.all([
            faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
            faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
            faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
            faceapi.nets.ssdMobilenetv1.loadFromUri(MODEL_URL)
        ]);

        state.modelsLoaded = true;
        updateScanStatus('AI models loaded - Ready to scan', 'success');
        console.log('Face-API models loaded successfully');
    } catch (error) {
        console.error('Error loading Face-API models:', error);
        updateScanStatus('Failed to load AI models', 'error');
    }
}

// Initialize Event Listeners
function initializeEventListeners() {
    const startBtn = document.getElementById('startScan');
    const stopBtn = document.getElementById('stopScan');
    const subjectSelect = document.getElementById('subject-select');

    if (startBtn) {
        startBtn.addEventListener('click', startScanning);
    }

    if (stopBtn) {
        stopBtn.addEventListener('click', stopScanning);
    }

    if (subjectSelect) {
        subjectSelect.addEventListener('change', (e) => {
            state.currentSubject = e.target.value;
        });
    }
}

// Start Scanning
async function startScanning() {
    if (!state.modelsLoaded) {
        alert('Please wait for AI models to load');
        return;
    }

    if (!state.currentSubject) {
        alert('Please select a subject first');
        return;
    }

    const video = document.getElementById('video');
    const canvas = document.getElementById('canvas');
    const scannerDisplay = document.querySelector('.scanner-display');
    const startBtn = document.getElementById('startScan');
    const stopBtn = document.getElementById('stopScan');

    try {
        // Request camera access
        const stream = await navigator.mediaDevices.getUserMedia({
            video: {
                width: { ideal: 640 },
                height: { ideal: 480 }
            }
        });

        video.srcObject = stream;
        state.scanning = true;

        // Update UI
        scannerDisplay.classList.add('active');
        startBtn.style.display = 'none';
        stopBtn.style.display = 'flex';
        updateScanStatus('Scanning for faces...', 'scanning');

        // Wait for video to load
        await new Promise((resolve) => {
            video.onloadedmetadata = () => {
                video.play();
                resolve();
            };
        });

        // Set canvas dimensions
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;

        // Start detection loop
        detectFaces(video, canvas);

    } catch (error) {
        console.error('Error starting camera:', error);
        alert('Failed to access camera. Please check permissions.');
        updateScanStatus('Camera access denied', 'error');
    }
}

// Stop Scanning
function stopScanning() {
    const video = document.getElementById('video');
    const scannerDisplay = document.querySelector('.scanner-display');
    const startBtn = document.getElementById('startScan');
    const stopBtn = document.getElementById('stopScan');

    // Stop video stream
    if (video.srcObject) {
        video.srcObject.getTracks().forEach(track => track.stop());
        video.srcObject = null;
    }

    state.scanning = false;

    // Update UI
    scannerDisplay.classList.remove('active');
    startBtn.style.display = 'flex';
    stopBtn.style.display = 'none';
    updateScanStatus('Scanning stopped', 'success');
}

// Detect Faces
async function detectFaces(video, canvas) {
    if (!state.scanning) return;

    const ctx = canvas.getContext('2d');

    try {
        const detections = await faceapi.detectAllFaces(
            video,
            new faceapi.TinyFaceDetectorOptions()
        ).withFaceLandmarks().withFaceDescriptors();

        // Clear canvas
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        if (detections.length > 0) {
            // Resize detections to canvas dimensions
            const resizedDetections = faceapi.resizeResults(detections, {
                width: canvas.width,
                height: canvas.height
            });

            // Draw detections
            faceapi.draw.drawDetections(canvas, resizedDetections);
            faceapi.draw.drawFaceLandmarks(canvas, resizedDetections);

            // Match faces with stored students
            matchFaces(resizedDetections);

            updateScanStatus(`Detected ${detections.length} face(s)`, 'scanning');
        } else {
            updateScanStatus('No faces detected', 'scanning');
        }

    } catch (error) {
        console.error('Error detecting faces:', error);
    }

    // Continue detection loop
    requestAnimationFrame(() => detectFaces(video, canvas));
}

// Match Faces with Stored Students
function matchFaces(detections) {
    if (state.students.length === 0) {
        console.log('No registered students to match');
        return;
    }

    detections.forEach(detection => {
        const descriptor = detection.descriptor;

        // Find best match
        let bestMatch = null;
        let bestDistance = 0.6; // Threshold for matching

        state.students.forEach(student => {
            if (student.faceDescriptor) {
                const distance = faceapi.euclideanDistance(descriptor, student.faceDescriptor);

                if (distance < bestDistance) {
                    bestDistance = distance;
                    bestMatch = student;
                }
            }
        });

        // Mark attendance if match found
        if (bestMatch) {
            markAttendance(bestMatch);
        }
    });
}

// Mark Attendance
function markAttendance(student) {
    const now = new Date();
    const dateStr = now.toLocaleDateString();
    const timeStr = now.toLocaleTimeString();

    // Check if already marked today for this subject
    const alreadyMarked = state.attendanceRecords.some(record =>
        record.studentId === student.id &&
        record.subject === state.currentSubject &&
        record.date === dateStr
    );

    if (!alreadyMarked) {
        const record = {
            id: Date.now(),
            studentId: student.id,
            studentName: student.name,
            rollNumber: student.rollNumber,
            subject: state.currentSubject,
            date: dateStr,
            time: timeStr,
            status: 'Present'
        };

        state.attendanceRecords.push(record);
        saveAttendanceToStorage();
        displayAttendanceResult(record);

        // Play success sound (optional)
        playSuccessSound();
    }
}

// Display Attendance Result
function displayAttendanceResult(record) {
    const resultsContainer = document.getElementById('attendanceResults');
    const resultsList = document.getElementById('resultsList');

    const resultItem = document.createElement('div');
    resultItem.className = 'result-item fade-in';
    resultItem.innerHTML = `
    <div>
      <div class="result-name">${record.studentName}</div>
      <div class="result-time">Roll: ${record.rollNumber} • ${record.time}</div>
    </div>
  `;

    resultsList.appendChild(resultItem);
    resultsContainer.style.display = 'block';

    updateScanStatus(`Attendance marked: ${record.studentName}`, 'success');

    // Auto-remove after 5 seconds
    setTimeout(() => {
        resultItem.style.opacity = '0';
        setTimeout(() => resultItem.remove(), 300);
    }, 5000);
}

// Update Scan Status
function updateScanStatus(message, status = 'ready') {
    const statusElement = document.getElementById('scanStatus');
    const statusText = statusElement.querySelector('span');

    statusText.textContent = message;
    statusElement.className = `scan-status ${status}`;
}

// Play Success Sound
function playSuccessSound() {
    // Create a simple beep sound using Web Audio API
    try {
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);

        oscillator.frequency.value = 800;
        oscillator.type = 'sine';

        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);

        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.3);
    } catch (error) {
        console.log('Audio not supported');
    }
}

// Load Students from LocalStorage
function loadStudentsFromStorage() {
    const stored = localStorage.getItem('students');
    if (stored) {
        state.students = JSON.parse(stored).map(student => {
            // Convert descriptor array back to Float32Array
            if (student.faceDescriptor) {
                student.faceDescriptor = new Float32Array(student.faceDescriptor);
            }
            return student;
        });
        console.log(`Loaded ${state.students.length} students from storage`);
    }
}

// Load Attendance from LocalStorage
function loadAttendanceFromStorage() {
    const stored = localStorage.getItem('attendance');
    if (stored) {
        state.attendanceRecords = JSON.parse(stored);
        console.log(`Loaded ${state.attendanceRecords.length} attendance records from storage`);
    }
}

// Save Attendance to LocalStorage
function saveAttendanceToStorage() {
    localStorage.setItem('attendance', JSON.stringify(state.attendanceRecords));
}

// Utility: Get current timestamp
function getCurrentTimestamp() {
    const now = new Date();
    return {
        date: now.toLocaleDateString(),
        time: now.toLocaleTimeString(),
        timestamp: now.getTime()
    };
}
