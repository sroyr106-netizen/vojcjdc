// ========================================
// AI CHATBOT JAVASCRIPT
// ========================================

// Chatbot State
const chatbotState = {
    isOpen: false,
    conversationHistory: []
};

// Initialize chatbot
document.addEventListener('DOMContentLoaded', () => {
    initializeChatbot();
});

// Initialize Chatbot Event Listeners
function initializeChatbot() {
    const toggle = document.getElementById('chatbotToggle');
    const close = document.getElementById('chatbotClose');
    const sendBtn = document.getElementById('chatbotSend');
    const input = document.getElementById('chatbotInput');

    if (toggle) {
        toggle.addEventListener('click', toggleChatbot);
    }

    if (close) {
        close.addEventListener('click', toggleChatbot);
    }

    if (sendBtn) {
        sendBtn.addEventListener('click', sendMessage);
    }

    if (input) {
        input.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                sendMessage();
            }
        });
    }
}

// Toggle Chatbot Window
function toggleChatbot() {
    const window = document.getElementById('chatbotWindow');
    chatbotState.isOpen = !chatbotState.isOpen;

    if (chatbotState.isOpen) {
        window.style.display = 'flex';
        document.getElementById('chatbotInput').focus();
    } else {
        window.style.display = 'none';
    }
}

// Send Message
function sendMessage() {
    const input = document.getElementById('chatbotInput');
    const message = input.value.trim();

    if (!message) return;

    // Add user message to chat
    addMessageToChat('user', message);

    // Clear input
    input.value = '';

    // Show typing indicator
    showTypingIndicator();

    // Generate bot response
    setTimeout(() => {
        hideTypingIndicator();
        const response = generateBotResponse(message);
        addMessageToChat('bot', response);
    }, 1000 + Math.random() * 1000); // Random delay for realism
}

// Add Message to Chat
function addMessageToChat(type, content) {
    const messagesContainer = document.getElementById('chatbotMessages');

    const messageDiv = document.createElement('div');
    messageDiv.className = `${type}-message`;

    const avatar = document.createElement('div');
    avatar.className = 'message-avatar';

    if (type === 'bot') {
        avatar.innerHTML = `<svg width="24" height="24" viewBox="0 0 24 24" fill="url(#botGradient)"><circle cx="12" cy="12" r="10"/></svg>`;
    } else {
        avatar.innerHTML = `<svg width="24" height="24" viewBox="0 0 24 24" fill="white"><circle cx="12" cy="12" r="10"/></svg>`;
    }

    const messageContent = document.createElement('div');
    messageContent.className = 'message-content';
    messageContent.textContent = content;

    messageDiv.appendChild(avatar);
    messageDiv.appendChild(messageContent);

    messagesContainer.appendChild(messageDiv);

    // Scroll to bottom
    messagesContainer.scrollTop = messagesContainer.scrollHeight;

    // Store in conversation history
    chatbotState.conversationHistory.push({ type, content });
}

// Show Typing Indicator
function showTypingIndicator() {
    const messagesContainer = document.getElementById('chatbotMessages');

    const typingDiv = document.createElement('div');
    typingDiv.className = 'typing-indicator';
    typingDiv.id = 'typingIndicator';

    typingDiv.innerHTML = `
    <div class="message-avatar">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="url(#botGradient)">
        <circle cx="12" cy="12" r="10"/>
      </svg>
    </div>
    <div class="typing-dots">
      <span></span>
      <span></span>
      <span></span>
    </div>
  `;

    messagesContainer.appendChild(typingDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

// Hide Typing Indicator
function hideTypingIndicator() {
    const indicator = document.getElementById('typingIndicator');
    if (indicator) {
        indicator.remove();
    }
}

// Generate Bot Response
function generateBotResponse(userMessage) {
    const lowerMessage = userMessage.toLowerCase();

    // Context-aware responses
    const responses = {
        greeting: [
            "Hello! How can I assist you with the AI Attendance System today?",
            "Hi there! I'm here to help you navigate the attendance system.",
            "Greetings! What would you like to know about our AI-powered attendance?"
        ],
        attendance: [
            "Our AI-powered face recognition system automatically marks attendance when it detects registered faces. Simply select a subject and start scanning!",
            "To mark attendance, ensure you're registered in the system, select your subject, and face the camera during scan time.",
            "The face recognition technology uses advanced neural networks to identify students in milliseconds!"
        ],
        admin: [
            "Admins can register students, manage records, view detailed analytics, and export attendance data to PDF or Excel.",
            "The Admin Portal offers comprehensive tools including student registration with face capture, subject management, and real-time face scanning.",
            "Admin features include: Dashboard with charts, Student Management, Subject Management, Face Scan, and Record Viewing with export options."
        ],
        student: [
            "Students can view their attendance history, check their attendance percentage, and track records by subject.",
            "The Student Portal provides a beautiful timeline view of your attendance with detailed statistics.",
            "You can access your personalized dashboard to monitor your attendance across all subjects."
        ],
        help: [
            "I can help you with:\n• Understanding how face recognition works\n• Navigating the admin or student portals\n• Troubleshooting attendance issues\n• Learning about system features\n\nWhat would you like to know?",
            "Need assistance? I can guide you through registration, attendance marking, viewing records, or any other feature!",
            "Feel free to ask about admin features, student portals, face scanning, or general system usage!"
        ],
        thanks: [
            "You're welcome! Feel free to ask if you need anything else!",
            "Happy to help! Let me know if you have more questions.",
            "Glad I could assist! Don't hesitate to reach out again!"
        ],
        default: [
            "I'm here to help with the AI Attendance System. Could you please provide more details about what you need?",
            "I'd be happy to assist! Can you tell me more about what you're looking for?",
            "Let me help you with that. Could you clarify your question?"
        ]
    };

    // Match user intent
    if (/hello|hi|hey|greetings/i.test(lowerMessage)) {
        return getRandomResponse(responses.greeting);
    } else if (/attendance|mark|scan|face|recognition/i.test(lowerMessage)) {
        return getRandomResponse(responses.attendance);
    } else if (/admin|manage|register|dashboard/i.test(lowerMessage)) {
        return getRandomResponse(responses.admin);
    } else if (/student|portal|history|view/i.test(lowerMessage)) {
        return getRandomResponse(responses.student);
    } else if (/help|how|what|guide/i.test(lowerMessage)) {
        return getRandomResponse(responses.help);
    } else if (/thank|thanks|appreciate/i.test(lowerMessage)) {
        return getRandomResponse(responses.thanks);
    } else {
        return getRandomResponse(responses.default);
    }
}

// Get Random Response
function getRandomResponse(responseArray) {
    return responseArray[Math.floor(Math.random() * responseArray.length)];
}

// Export chatbot functions for use in other pages
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        initializeChatbot,
        sendMessage,
        generateBotResponse
    };
}
