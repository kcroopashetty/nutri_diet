document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const chatArea = document.getElementById('chat-area');
    const messageInput = document.getElementById('user-input'); // Renamed from userInput
    const sendButton = document.getElementById('send-btn'); // Renamed from sendBtn
    const themeToggle = document.getElementById('theme-toggle');
    const body = document.body;
    const landingPage = document.getElementById('landing-page');
    const startBtn = document.getElementById('start-btn');
    const appContainer = document.getElementById('app-container');
    const profileModal = document.getElementById('profile-modal');
    const profileForm = document.getElementById('profile-form');
    const micBtn = document.getElementById('mic-btn');
    const homeBtn = document.getElementById('home-btn');

    let userProfile = JSON.parse(localStorage.getItem('userProfile')) || null;
    let isListening = false;

    // Navigation Transitions
    if (startBtn) {
        startBtn.addEventListener('click', () => {
            landingPage.classList.remove('fade-in'); // Reset for repeat visits
            landingPage.classList.add('fade-out');
            setTimeout(() => {
                landingPage.classList.add('hidden');
                appContainer.classList.remove('hidden');
                appContainer.classList.add('fade-in');

                // Show profile modal if not set
                if (!userProfile) {
                    profileModal.classList.remove('hidden');
                } else {
                    messageInput.focus();
                }
            }, 500);
        });
    }

    if (homeBtn) {
        homeBtn.addEventListener('click', () => {
            appContainer.classList.add('fade-out');
            setTimeout(() => {
                appContainer.classList.add('hidden');
                appContainer.classList.remove('fade-out');
                landingPage.classList.remove('hidden', 'fade-out');
                landingPage.classList.add('fade-in');
            }, 500);
        });
    }

    // Profile Form Handling
    if (profileForm) {
        profileForm.addEventListener('submit', (e) => {
            e.preventDefault();
            userProfile = {
                age: document.getElementById('age-group').value,
                diet: document.getElementById('diet-pref').value,
                goal: document.getElementById('primary-goal').value,
                activity: document.getElementById('activity-level').value
            };
            localStorage.setItem('userProfile', JSON.stringify(userProfile));
            profileModal.classList.add('hidden');
            messageInput.focus();

            // Initial personalized greeting
            appendMessage(`Profile updated! I'm now tailoring my advice for a ${userProfile.age} interested in ${userProfile.goal.replace('-', ' ')}. How can I help you first?`, 'bot');
        });
    }

    // Voice / Mic Toggle (Visual only for now)
    if (micBtn) {
        micBtn.addEventListener('click', () => {
            isListening = !isListening;
            micBtn.classList.toggle('listening', isListening);
            if (isListening) {
                messageInput.placeholder = "Listening...";
                // In a real app, Web Speech API would start here
            } else {
                messageInput.placeholder = "Ask about macros, diet plans...";
            }
        });
    }

    // Theme Logic
    const currentTheme = localStorage.getItem('theme') || 'light';
    if (currentTheme === 'dark') {
        body.setAttribute('data-theme', 'dark');
        themeToggle.innerHTML = '<i class="fa-solid fa-sun"></i>';
    }

    const toggleTheme = () => {
        const theme = body.getAttribute('data-theme');
        if (theme === 'dark') {
            body.removeAttribute('data-theme');
            localStorage.setItem('theme', 'light');
            themeToggle.innerHTML = '<i class="fa-solid fa-moon"></i>';
        } else {
            body.setAttribute('data-theme', 'dark');
            localStorage.setItem('theme', 'dark');
            themeToggle.innerHTML = '<i class="fa-solid fa-sun"></i>';
        }
    };

    themeToggle.addEventListener('click', toggleTheme);

    const appendMessage = (text, sender) => {
        const messageDiv = document.createElement('div');
        messageDiv.classList.add('message', `${sender}-message`);

        const contentDiv = document.createElement('div');
        contentDiv.classList.add('message-content');

        if (sender === 'bot') {
            // Simple Markdown Parser + Category Tags
            let formattedText = text
                .replace(/\[TIP\]/g, '<span class="tag tag-tip">[TIP]</span>')
                .replace(/\[FACT\]/g, '<span class="tag tag-fact">[FACT]</span>')
                .replace(/\[WARNING\]/g, '<span class="tag tag-warning">[WARNING]</span>')
                .replace(/\[ACTION\]/g, '<span class="tag tag-action">[ACTION]</span>')
                .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') // Bold
                .replace(/^\* (.*$)/gim, '• $1') // List items
                .replace(/\n/g, '<br>'); // Line breaks

            contentDiv.innerHTML = formattedText;
        } else {
            contentDiv.textContent = text;
        }

        messageDiv.appendChild(contentDiv);
        chatArea.appendChild(messageDiv);
        chatArea.scrollTop = chatArea.scrollHeight;
    };

    const showTypingIndicator = () => {
        const indicatorDiv = document.createElement('div');
        indicatorDiv.classList.add('message', 'bot-message', 'typing-wrapper');
        indicatorDiv.innerHTML = `
            <div class="typing-indicator">
                <div class="dot"></div>
                <div class="dot"></div>
                <div class="dot"></div>
            </div>
        `;
        chatArea.appendChild(indicatorDiv);
        chatArea.scrollTop = chatArea.scrollHeight;
        return indicatorDiv;
    };

    const sendMessage = async () => {
        const message = messageInput.value.trim();
        if (!message) return;

        appendMessage(message, 'user');
        messageInput.value = '';
        sendButton.disabled = true;

        const typingIndicator = showTypingIndicator();

        try {
            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    message,
                    context: userProfile
                })
            });

            const data = await response.json();

            // Remove typing indicator
            typingIndicator.remove();

            if (data.reply) {
                // If it's a refusal message from our system prompt logic, it will come through here
                // You can add custom formatting here if needed, but for now just display it
                appendMessage(data.reply, 'bot');
            } else if (data.error) {
                appendMessage(data.error, 'bot');
            } else {
                appendMessage("Sorry, I'm having trouble connecting to the server.", 'bot');
            }
        } catch (error) {
            typingIndicator.remove();
            appendMessage("Network error. Please try again.", 'bot');
            console.error(error);
        } finally {
            sendButton.disabled = false;
            messageInput.focus();
        }
    };

    sendButton.addEventListener('click', sendMessage);

    messageInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            sendMessage();
        }
    });
});
