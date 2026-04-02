/**
 * StudySync - Core Application Logic
 */

// ===================== STATE MANAGEMENT =====================
let state = {
    currentUser: null,
    users: [], // List of users {id, name, email, password}
    subjects: [],
    resources: [],
    logs: [],
    timer: {
        minutes: 25,
        seconds: 0,
        isRunning: false,
        mode: 'focus',
        subjectId: null,
        sessionCount: 0,
        totalFocusMinutes: 0
    },
    streak: {
        count: 0,
        lastDate: null
    }
};

const DEFAULT_STATE = {
    subjects: [
        {
            id: 1,
            name: "Advanced Mathematics",
            color: "#6c5ce7",
            deadline: "2026-12-15",
            topics: [
                { id: 101, name: "Linear Algebra", completed: true },
                { id: 102, name: "Calculus III", completed: false },
                { id: 103, name: "Complex Variables", completed: false }
            ]
        },
        {
            id: 2,
            name: "World History",
            color: "#fdcb6e",
            deadline: "2026-11-20",
            topics: [
                { id: 201, name: "Industrial Revolution", completed: true },
                { id: 202, name: "World War II", completed: true }
            ]
        }
    ],
    resources: [
        { id: 1, title: "Calculus Study Guide", type: "article", subjectId: 1, url: "https://example.com", notes: "Very useful for finals" }
    ],
    logs: [],
    timer: { minutes: 25, seconds: 0, isRunning: false, mode: 'focus', subjectId: null, sessionCount: 0, totalFocusMinutes: 0 },
    streak: { count: 0, lastDate: null }
};

// Initialize app
function init() {
    loadUsers();
    checkSession();
    setupEventListeners();
    setupAuthEventListeners();
    setupLandingEventListeners();
    
    if (state.currentUser) {
        loadUserData();
        updateDashboard();
        renderSubjects();
        renderResources();
        renderProgress();
        updateTimerDisplay();
        updateTimerSubjectOptions();
        checkStreak();
    }
    
    // Set greeting based on time
    const hour = new Date().getHours();
    const greeting = document.getElementById('greeting');
    if (hour < 12) greeting.textContent = 'Good Morning! ☀️';
    else if (hour < 18) greeting.textContent = 'Good Afternoon! 🌤️';
    else greeting.textContent = 'Good Evening! 🌙';

    document.getElementById('dateDisplay').textContent = new Date().toLocaleDateString('en-US', { 
        weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' 
    });
}

function loadUsers() {
    const savedUsers = localStorage.getItem('studysync_users');
    if (savedUsers) {
        state.users = JSON.parse(savedUsers);
    }
}

function checkSession() {
    const session = localStorage.getItem('studysync_session');
    if (session) {
        state.currentUser = JSON.parse(session);
        updateUIForAuth(true);
    } else {
        updateUIForAuth(false);
    }
}

function loadUserData() {
    if (!state.currentUser) return;
    const saved = localStorage.getItem(`studysync_data_${state.currentUser.id}`);
    if (saved) {
        const userData = JSON.parse(saved);
        state = { ...state, ...userData };
    } else {
        // Initial state for new user
        state = { ...state, ...JSON.parse(JSON.stringify(DEFAULT_STATE)) };
        saveData();
    }
}

function saveData() {
    if (!state.currentUser) return;
    const { subjects, resources, logs, timer, streak } = state;
    const dataToSave = { subjects, resources, logs, timer, streak };
    localStorage.setItem(`studysync_data_${state.currentUser.id}`, JSON.stringify(dataToSave));
}

function saveUsers() {
    localStorage.setItem('studysync_users', JSON.stringify(state.users));
}

// ===================== AUTH LOGIC =====================
function setupAuthEventListeners() {
    const tabLogin = document.getElementById('tabLogin');
    const tabSignup = document.getElementById('tabSignup');
    const loginForm = document.getElementById('loginForm');
    const signupForm = document.getElementById('signupForm');
    const logoutBtn = document.getElementById('logoutBtn');

    tabLogin.addEventListener('click', () => {
        tabLogin.classList.add('active');
        tabSignup.classList.remove('active');
        loginForm.style.display = 'block';
        signupForm.style.display = 'none';
    });

    tabSignup.addEventListener('click', () => {
        tabSignup.classList.add('active');
        tabLogin.classList.remove('active');
        signupForm.style.display = 'block';
        loginForm.style.display = 'none';
    });

    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const email = document.getElementById('loginEmail').value;
        const pass = document.getElementById('loginPassword').value;
        handleLogin(email, pass);
    });

    signupForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('signupName').value;
        const email = document.getElementById('signupEmail').value;
        const pass = document.getElementById('signupPassword').value;
        handleSignup(name, email, pass);
    });

    logoutBtn.addEventListener('click', logout);
}

function setupLandingEventListeners() {
    const getStartedBtn = document.getElementById('getStartedBtn');
    const heroLoginBtn = document.getElementById('heroLoginBtn');

    if (getStartedBtn) {
        getStartedBtn.addEventListener('click', () => {
            showAuthPage('signup');
        });
    }

    if (heroLoginBtn) {
        heroLoginBtn.addEventListener('click', () => {
            showAuthPage('login');
        });
    }
}

function showAuthPage(tab = 'login') {
    const landingPage = document.getElementById('landingPage');
    const authPage = document.getElementById('authPage');
    
    landingPage.classList.remove('active');
    authPage.classList.add('active');
    
    if (tab === 'signup') {
        document.getElementById('tabSignup').click();
    } else {
        document.getElementById('tabLogin').click();
    }
}

function handleSignup(name, email, password) {
    if (state.users.find(u => u.email === email)) {
        showToast('Email already exists!');
        return;
    }

    const newUser = {
        id: Date.now(),
        name,
        email,
        password
    };

    state.users.push(newUser);
    saveUsers();
    showToast('Account created! Please login.');
    document.getElementById('tabLogin').click();
}

function handleLogin(email, password) {
    const user = state.users.find(u => u.email === email && u.password === password);
    if (user) {
        state.currentUser = user;
        localStorage.setItem('studysync_session', JSON.stringify(user));
        updateUIForAuth(true);
        loadUserData();
        
        // Re-init UI
        updateDashboard();
        renderSubjects();
        renderResources();
        renderProgress();
        updateTimerDisplay();
        updateTimerSubjectOptions();
        checkStreak();
        
        showToast(`Welcome back, ${user.name}!`);
    } else {
        showToast('Invalid email or password.');
    }
}

function logout() {
    state.currentUser = null;
    localStorage.removeItem('studysync_session');
    updateUIForAuth(false);
    showToast('Logged out successfully.');
}

function updateUIForAuth(isAuthenticated) {
    const landingPage = document.getElementById('landingPage');
    const authPage = document.getElementById('authPage');
    const sidebar = document.getElementById('sidebar');
    const mainContent = document.getElementById('mainContent');
    const userProfile = document.getElementById('userProfile');
    const displayUserName = document.getElementById('displayUserName');
    const userAvatar = document.getElementById('userAvatar');

    if (isAuthenticated) {
        landingPage.classList.remove('active');
        authPage.classList.remove('active');
        sidebar.style.display = 'flex';
        mainContent.style.display = 'block';
        userProfile.style.display = 'flex';
        displayUserName.textContent = state.currentUser.name;
        userAvatar.textContent = state.currentUser.name.split(' ').map(n => n[0]).join('').toUpperCase();
    } else {
        landingPage.classList.add('active');
        authPage.classList.remove('active');
        sidebar.style.display = 'none';
        mainContent.style.display = 'none';
    }
}

// ===================== NAVIGATION =====================
function setupEventListeners() {
    // Page Navigation
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => {
        item.addEventListener('click', () => {
            const pageId = item.getAttribute('data-page');
            showPage(pageId);
            
            navItems.forEach(n => n.classList.remove('active'));
            item.classList.add('active');

            // Close sidebar on mobile after navigation
            if (window.innerWidth <= 768) {
                document.getElementById('sidebar').classList.remove('open');
            }
        });
    });

    // Mobile Menu Toggle
    const menuToggle = document.getElementById('menuToggle');
    const sidebar = document.getElementById('sidebar');
    menuToggle.addEventListener('click', () => {
        sidebar.classList.toggle('open');
    });

    // Subject Modal
    const addSubjectBtn = document.getElementById('addSubjectBtn');
    const subjectModal = document.getElementById('subjectModal');
    const closeSubjectModal = document.getElementById('closeSubjectModal');
    const cancelSubjectBtn = document.getElementById('cancelSubjectBtn');
    const subjectForm = document.getElementById('subjectForm');
    const addTopicBtn = document.getElementById('addTopicBtn');

    addSubjectBtn.addEventListener('click', () => {
        openSubjectModal();
    });

    [closeSubjectModal, cancelSubjectBtn].forEach(btn => {
        btn.addEventListener('click', () => subjectModal.classList.remove('show'));
    });

    addTopicBtn.addEventListener('click', () => addTopicInputRow());

    subjectForm.addEventListener('submit', handleSubjectSubmit);

    // Color picker
    const colorSwatches = document.querySelectorAll('.color-swatch');
    colorSwatches.forEach(swatch => {
        swatch.addEventListener('click', () => {
            colorSwatches.forEach(s => s.classList.remove('active'));
            swatch.classList.add('active');
        });
    });

    // Resource Modal
    const addResourceBtn = document.getElementById('addResourceBtn');
    const resourceModal = document.getElementById('resourceModal');
    const closeResourceModal = document.getElementById('closeResourceModal');
    const cancelResourceBtn = document.getElementById('cancelResourceBtn');
    const resourceForm = document.getElementById('resourceForm');

    addResourceBtn.addEventListener('click', () => {
        openResourceModal();
    });

    [closeResourceModal, cancelResourceBtn].forEach(btn => {
        btn.addEventListener('click', () => resourceModal.classList.remove('show'));
    });

    resourceForm.addEventListener('submit', handleResourceSubmit);

    // Filter Chips
    const filterChips = document.querySelectorAll('.filter-chip');
    filterChips.forEach(chip => {
        chip.addEventListener('click', () => {
            filterChips.forEach(c => c.classList.remove('active'));
            chip.classList.add('active');
            renderResources(chip.getAttribute('data-filter'));
        });
    });

    // Timer Controls
    const timerToggle = document.getElementById('timerToggle');
    const timerReset = document.getElementById('timerReset');
    const timerSkip = document.getElementById('timerSkip');
    const timerTabs = document.querySelectorAll('.timer-tab');

    timerToggle.addEventListener('click', toggleTimer);
    timerReset.addEventListener('click', resetTimer);
    timerSkip.addEventListener('click', skipTimer);

    timerTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            timerTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            setTimerMode(tab.getAttribute('data-page') || tab.textContent.toLowerCase().replace(' ', ''));
        });
    });

    // Global Modal Click-away
    window.addEventListener('click', (e) => {
        if (e.target.classList.contains('modal-overlay')) {
            e.target.classList.remove('show');
        }
    });
}

function showPage(pageId) {
    const pages = document.querySelectorAll('.page');
    pages.forEach(page => {
        page.classList.remove('active');
        if (page.id === `page-${pageId}`) {
            page.classList.add('active');
        }
    });
}

// ===================== SUBJECTS =====================
function openSubjectModal(subjectToEdit = null) {
    const modal = document.getElementById('subjectModal');
    const title = document.getElementById('subjectModalTitle');
    const form = document.getElementById('subjectForm');
    const topicsArea = document.getElementById('topicsInputArea');
    const editId = document.getElementById('editSubjectId');

    topicsArea.innerHTML = '';
    form.reset();

    if (subjectToEdit) {
        title.textContent = 'Edit Subject';
        editId.value = subjectToEdit.id;
        document.getElementById('subjectName').value = subjectToEdit.name;
        document.getElementById('subjectDeadline').value = subjectToEdit.deadline || '';
        
        // Pick color
        const swatches = document.querySelectorAll('.color-swatch');
        swatches.forEach(s => {
            s.classList.toggle('active', s.getAttribute('data-color') === subjectToEdit.color);
        });

        // Add topic rows
        subjectToEdit.topics.forEach(t => addTopicInputRow(t.name));
    } else {
        title.textContent = 'Add Subject';
        editId.value = '';
        addTopicInputRow();
    }

    modal.classList.add('show');
}

function addTopicInputRow(value = '') {
    const row = document.createElement('div');
    row.className = 'topic-input-row';
    row.innerHTML = `
        <input type="text" class="form-input topic-input" placeholder="Topic name" value="${value}">
        <button type="button" class="btn-icon remove-topic" title="Remove">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
    `;
    
    row.querySelector('.remove-topic').addEventListener('click', () => {
        if (document.querySelectorAll('.topic-input-row').length > 1) {
            row.remove();
        }
    });

    document.getElementById('topicsInputArea').appendChild(row);
}

function handleSubjectSubmit(e) {
    e.preventDefault();
    
    const name = document.getElementById('subjectName').value;
    const deadline = document.getElementById('subjectDeadline').value;
    const color = document.querySelector('.color-swatch.active').getAttribute('data-color');
    const editId = document.getElementById('editSubjectId').value;
    
    const topicInputs = document.querySelectorAll('.topic-input');
    const topics = Array.from(topicInputs)
        .map(input => input.value.trim())
        .filter(val => val !== '')
        .map(val => ({ name: val, completed: false, id: Date.now() + Math.random() }));

    if (editId) {
        // Edit existing
        const index = state.subjects.findIndex(s => s.id == editId);
        if (index !== -1) {
            // Keep existing completion status for topics with same name
            const oldTopics = state.subjects[index].topics;
            topics.forEach(t => {
                const old = oldTopics.find(ot => ot.name === t.name);
                if (old) t.completed = old.completed;
            });
            
            state.subjects[index] = { 
                ...state.subjects[index], 
                name, deadline, color, topics 
            };
            showToast('Subject updated!');
        }
    } else {
        // Add new
        const newSubject = {
            id: Date.now(),
            name,
            deadline,
            color,
            topics,
            createdAt: new Date().toISOString()
        };
        state.subjects.push(newSubject);
        showToast('New subject added!');
    }

    saveData();
    updateDashboard();
    renderSubjects();
    renderProgress();
    updateTimerSubjectOptions();
    document.getElementById('subjectModal').classList.remove('show');
}

function deleteSubject(id) {
    if (confirm('Are you sure you want to delete this subject?')) {
        state.subjects = state.subjects.filter(s => s.id != id);
        saveData();
        updateDashboard();
        renderSubjects();
        renderProgress();
        updateTimerSubjectOptions();
        showToast('Subject deleted');
    }
}

function toggleTopic(subjectId, topicId) {
    const subject = state.subjects.find(s => s.id == subjectId);
    if (subject) {
        const topic = subject.topics.find(t => t.id == topicId);
        if (topic) {
            const wasCompleted = subject.topics.every(t => t.completed);
            topic.completed = !topic.completed;
            
            const isNowCompleted = subject.topics.every(t => t.completed);
            if (isNowCompleted && !wasCompleted) {
                triggerCelebration();
                showToast(`Congratulations! You've mastered ${subject.name}! 🏆`);
            }

            saveData();
            updateDashboard();
            renderSubjects();
            renderProgress();
        }
    }
}

function triggerCelebration() {
    const canvas = document.getElementById('celebrationCanvas');
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const particles = [];
    const colors = ['#6c5ce7', '#a29bfe', '#00cec9', '#fab1a0', '#fd79a8'];

    for (let i = 0; i < 150; i++) {
        particles.push({
            x: Math.random() * canvas.width,
            y: canvas.height + Math.random() * 100,
            color: colors[Math.floor(Math.random() * colors.length)],
            radius: Math.random() * 4 + 2,
            velocity: {
                x: (Math.random() - 0.5) * 6,
                y: -(Math.random() * 10 + 5)
            },
            gravity: 0.15,
            opacity: 1
        });
    }

    function animate() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        let allDead = true;

        particles.forEach(p => {
            if (p.opacity > 0) {
                allDead = false;
                p.x += p.velocity.x;
                p.y += p.velocity.y;
                p.velocity.y += p.gravity;
                p.opacity -= 0.005;

                ctx.globalAlpha = p.opacity;
                ctx.fillStyle = p.color;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
                ctx.fill();
            }
        });

        if (!allDead) {
            requestAnimationFrame(animate);
        }
    }

    animate();
}

// ===================== RESOURCES =====================
function openResourceModal(resourceToEdit = null) {
    const modal = document.getElementById('resourceModal');
    const subjectSelect = document.getElementById('resourceSubject');
    
    // Populate subject select
    subjectSelect.innerHTML = '<option value="">None</option>';
    state.subjects.forEach(s => {
        const opt = document.createElement('option');
        opt.value = s.id;
        opt.textContent = s.name;
        subjectSelect.appendChild(opt);
    });

    if (resourceToEdit) {
        document.getElementById('resourceModalTitle').textContent = 'Edit Resource';
        document.getElementById('editResourceId').value = resourceToEdit.id;
        document.getElementById('resourceTitle').value = resourceToEdit.title;
        document.getElementById('resourceType').value = resourceToEdit.type;
        document.getElementById('resourceSubject').value = resourceToEdit.subjectId || '';
        document.getElementById('resourceUrl').value = resourceToEdit.url || '';
        document.getElementById('resourceNotes').value = resourceToEdit.notes || '';
    } else {
        document.getElementById('resourceModalTitle').textContent = 'Add Resource';
        document.getElementById('editResourceId').value = '';
        document.getElementById('resourceForm').reset();
    }

    modal.classList.add('show');
}

function handleResourceSubmit(e) {
    e.preventDefault();
    
    const title = document.getElementById('resourceTitle').value;
    const type = document.getElementById('resourceType').value;
    const subjectId = document.getElementById('resourceSubject').value;
    const url = document.getElementById('resourceUrl').value;
    const notes = document.getElementById('resourceNotes').value;
    const editId = document.getElementById('editResourceId').value;

    if (editId) {
        const index = state.resources.findIndex(r => r.id == editId);
        if (index !== -1) {
            state.resources[index] = { ...state.resources[index], title, type, subjectId, url, notes };
            showToast('Resource updated!');
        }
    } else {
        const newResource = {
            id: Date.now(),
            title, type, subjectId, url, notes,
            createdAt: new Date().toISOString()
        };
        state.resources.push(newResource);
        showToast('Resource added!');
    }

    saveData();
    renderResources();
    document.getElementById('resourceModal').classList.remove('show');
}

function deleteResource(id) {
    state.resources = state.resources.filter(r => r.id != id);
    saveData();
    renderResources();
    showToast('Resource removed');
}

// ===================== TIMER LOGIC =====================
let timerInterval = null;

function toggleTimer() {
    if (state.timer.isRunning) {
        pauseTimer();
    } else {
        startTimer();
    }
}

function startTimer() {
    if (state.timer.isRunning) return;
    
    // Set subject if selected
    state.timer.subjectId = document.getElementById('timerSubject').value;
    
    state.timer.isRunning = true;
    updateTimerControls();
    
    timerInterval = setInterval(() => {
        if (state.timer.seconds === 0) {
            if (state.timer.minutes === 0) {
                timerComplete();
                return;
            }
            state.timer.minutes--;
            state.timer.seconds = 59;
        } else {
            state.timer.seconds--;
        }
        
        updateTimerDisplay();
        
        // Every minute, add focus time if in focus mode
        if (state.timer.mode === 'focus' && state.timer.seconds === 0) {
            state.timer.totalFocusMinutes++;
            updateStats();
        }
    }, 1000);
}

function pauseTimer() {
    state.timer.isRunning = false;
    clearInterval(timerInterval);
    updateTimerControls();
}

function resetTimer() {
    pauseTimer();
    const mode = state.timer.mode;
    if (mode === 'focus') state.timer.minutes = 25;
    else if (mode === 'short') state.timer.minutes = 5;
    else state.timer.minutes = 15;
    state.timer.seconds = 0;
    updateTimerDisplay();
}

function skipTimer() {
    resetTimer();
    // Simplified skip: just cycles through modes
}

function setTimerMode(mode) {
    pauseTimer();
    state.timer.mode = mode;
    if (mode === 'focus') state.timer.minutes = 25;
    else if (mode === 'short' || mode === 'shortbreak') {
        state.timer.mode = 'short';
        state.timer.minutes = 5;
    }
    else {
        state.timer.mode = 'long';
        state.timer.minutes = 15;
    }
    state.timer.seconds = 0;
    updateTimerDisplay();
}

function timerComplete() {
    pauseTimer();
    const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3');
    audio.play().catch(() => {}); // Fallback if blocked

    if (state.timer.mode === 'focus') {
        state.timer.sessionCount++;
        showToast('Session complete! Take a break.');
        
        // Log activity
        const subject = state.subjects.find(s => s.id == state.timer.subjectId);
        state.logs.unshift({
            id: Date.now(),
            type: 'focus',
            subjectName: subject ? subject.name : 'Unknown',
            subjectColor: subject ? subject.color : '#6c5ce7',
            duration: 25,
            timestamp: new Date().toISOString()
        });
        
        // Add streak
        updateStreak();
    } else {
        showToast('Break over! Ready to focus?');
    }
    
    saveData();
    updateDashboard();
    renderProgress();
    document.getElementById('sessionCount').textContent = state.timer.sessionCount;
}

// ===================== RENDERING & UPDATES =====================

function updateDashboard() {
    // Stats
    const totalSubjects = state.subjects.length;
    let completedTopics = 0;
    let totalTopics = 0;
    
    state.subjects.forEach(s => {
        totalTopics += s.topics.length;
        completedTopics += s.topics.filter(t => t.completed).length;
    });

    document.getElementById('totalSubjects').textContent = totalSubjects;
    document.getElementById('completedTopics').textContent = completedTopics;
    document.getElementById('totalStudyHours').textContent = Math.floor(state.timer.totalFocusMinutes / 60) + 'h';
    
    // Upcoming Deadlines
    const upcomingList = document.getElementById('upcomingList');
    const subjectsWithDeadlines = state.subjects
        .filter(s => s.deadline)
        .sort((a, b) => new Date(a.deadline) - new Date(b.deadline))
        .slice(0, 5);

    document.getElementById('upcomingDeadlines').textContent = subjectsWithDeadlines.length;

    if (subjectsWithDeadlines.length > 0) {
        upcomingList.innerHTML = subjectsWithDeadlines.map(s => {
            const deadline = new Date(s.deadline);
            const diffTime = deadline - new Date();
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            
            let statusClass = '';
            if (diffDays <= 2) statusClass = 'urgent';
            else if (diffDays <= 7) statusClass = 'soon';

            return `
                <div class="upcoming-item">
                    <div class="upcoming-color" style="background: ${s.color}"></div>
                    <div class="upcoming-info">
                        <div class="upcoming-subject">${s.name}</div>
                        <div class="upcoming-date">${deadline.toLocaleDateString()}</div>
                    </div>
                    <div class="upcoming-days ${statusClass}">${diffDays < 0 ? 'Overdue' : diffDays + 'd left'}</div>
                </div>
            `;
        }).join('');
    }

    // Overall Progress Ring
    const overallPercent = totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;
    document.getElementById('overallPercent').textContent = overallPercent + '%';
    const circle = document.getElementById('overallRing');
    const radius = 52;
    const circumference = 2 * Math.PI * radius;
    circle.style.strokeDasharray = circumference;
    circle.style.strokeDashoffset = circumference - (overallPercent / 100) * circumference;

    // Subject Progress Overview
    const subjectBars = document.getElementById('subjectBars');
    if (state.subjects.length > 0) {
        subjectBars.innerHTML = state.subjects.map(s => {
            const completed = s.topics.filter(t => t.completed).length;
            const percent = s.topics.length > 0 ? Math.round((completed / s.topics.length) * 100) : 0;
            return `
                <div class="subject-bar-item">
                    <div class="subject-bar-label">
                        <span class="subject-bar-dot" style="background: ${s.color}"></span>
                        <span>${s.name}</span>
                    </div>
                    <div class="subject-bar-track">
                        <div class="subject-bar-fill" style="width: ${percent}%; background: ${s.color}"></div>
                    </div>
                    <div class="subject-bar-percent">${percent}%</div>
                </div>
            `;
        }).join('');
    }
}

function renderSubjects() {
    const container = document.getElementById('subjectsContainer');
    if (state.subjects.length === 0) {
        container.innerHTML = `
            <div class="empty-state-large">
                <span class="empty-icon-lg">📚</span>
                <h3>No Subjects Yet</h3>
                <p>Click "Add Subject" to create your first study plan</p>
            </div>
        `;
        return;
    }

    container.innerHTML = state.subjects.map(s => {
        const completed = s.topics.filter(t => t.completed).length;
        const total = s.topics.length;
        const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
        
        const topicsHtml = s.topics.map(t => `
            <div class="topic-item">
                <input type="checkbox" class="topic-checkbox" ${t.completed ? 'checked' : ''} 
                    onchange="toggleTopic(${s.id}, ${t.id})">
                <span class="topic-name ${t.completed ? 'completed' : ''}">${t.name}</span>
            </div>
        `).join('');

        return `
            <div class="subject-card">
                <div class="subject-card-header">
                    <div class="subject-card-title">
                        <span class="subject-color-dot" style="background: ${s.color}"></span>
                        <h3>${s.name}</h3>
                    </div>
                    <div class="subject-card-actions">
                        <button class="btn-icon" onclick="openSubjectModalById(${s.id})">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                        </button>
                        <button class="btn-icon" onclick="deleteSubject(${s.id})">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                        </button>
                    </div>
                </div>
                <div class="subject-card-meta">
                    <div class="meta-item">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                        <span>${s.deadline || 'No deadline'}</span>
                    </div>
                    <div class="meta-item">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
                        <span>${completed}/${total} topics</span>
                    </div>
                </div>
                <div class="subject-card-progress">
                    <div class="progress-mini-text">
                        <span>Progress</span>
                        <span>${percent}%</span>
                    </div>
                    <div class="progress-mini-bar">
                        <div class="progress-mini-fill" style="width: ${percent}%; background: ${s.color}"></div>
                    </div>
                </div>
                <div class="subject-card-topics">
                    <div class="topic-list">${topicsHtml}</div>
                </div>
            </div>
        `;
    }).join('');
}

// Global hook for ID-based editing
window.openSubjectModalById = (id) => {
    const s = state.subjects.find(s => s.id == id);
    if (s) openSubjectModal(s);
};

function renderResources(filter = 'all') {
    const grid = document.getElementById('resourcesGrid');
    const filtered = filter === 'all' 
        ? state.resources 
        : state.resources.filter(r => r.type === filter);

    if (filtered.length === 0) {
        grid.innerHTML = `
            <div class="empty-state-large">
                <span class="empty-icon-lg">📂</span>
                <h3>No ${filter !== 'all' ? filter : ''} Resources</h3>
                <p>Manage all your learning materials here</p>
            </div>
        `;
        return;
    }

    grid.innerHTML = filtered.map(r => {
        const subject = state.subjects.find(s => s.id == r.subjectId);
        return `
            <div class="resource-card">
                <div class="resource-card-header">
                    <span class="resource-type-badge ${r.type}">${r.type}</span>
                    <div class="resource-card-actions">
                        <button class="btn-icon" onclick="openResourceModalById(${r.id})">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                        </button>
                        <button class="btn-icon" onclick="deleteResource(${r.id})">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                        </button>
                    </div>
                </div>
                <h3>${r.title}</h3>
                ${subject ? `
                    <div class="resource-subject-tag">
                        <span class="resource-subject-dot" style="background: ${subject.color}"></span>
                        <span>${subject.name}</span>
                    </div>
                ` : ''}
                ${r.notes ? `<p class="resource-notes">${r.notes}</p>` : ''}
                ${r.url ? `
                    <a href="${r.url}" target="_blank" class="resource-link">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
                        View Resource
                    </a>
                ` : ''}
            </div>
        `;
    }).join('');
}

window.openResourceModalById = (id) => {
    const r = state.resources.find(r => r.id == id);
    if (r) openResourceModal(r);
};

function renderProgress() {
    // Heatmap
    const heatmapGrid = document.getElementById('heatmapGrid');
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const now = new Date();
    
    let html = '';
    for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(now.getDate() - i);
        const dayStr = d.toISOString().split('T')[0];
        
        const logsToday = state.logs.filter(l => l.timestamp.startsWith(dayStr));
        const focusMins = logsToday.reduce((sum, l) => sum + l.duration, 0);
        
        let level = 0;
        if (focusMins > 0) level = 1;
        if (focusMins > 60) level = 2;
        if (focusMins > 120) level = 3;
        if (focusMins > 180) level = 4;

        html += `
            <div class="heatmap-cell heatmap-level-${level}">
                <span class="heatmap-day">${dayNames[d.getDay()]}</span>
                <span class="heatmap-value">${focusMins || 0}</span>
                <span class="heatmap-label">min</span>
            </div>
        `;
    }
    heatmapGrid.innerHTML = html;

    // Study Log
    const studyLog = document.getElementById('studyLog');
    if (state.logs.length === 0) {
        studyLog.innerHTML = '<div class="empty-state"><p>No study sessions recorded yet.</p></div>';
    } else {
        studyLog.innerHTML = state.logs.slice(0, 10).map(l => `
            <div class="log-entry">
                <div class="log-icon" style="background: rgba(108, 92, 231, 0.1); color: ${l.subjectColor}">🏆</div>
                <div class="log-info">
                    <div class="log-title">Focused on ${l.subjectName}</div>
                    <div class="log-meta">${new Date(l.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</div>
                </div>
                <div class="log-time">+${l.duration}m</div>
            </div>
        `).join('');
    }

    // Timer Stats
    const todayStr = new Date().toISOString().split('T')[0];
    const todayMinutes = state.logs
        .filter(l => l.timestamp.startsWith(todayStr))
        .reduce((sum, l) => sum + l.duration, 0);

    document.getElementById('todayFocus').textContent = todayMinutes + 'm';
    const goalPercent = Math.min(100, Math.round((todayMinutes / 120) * 100));
    document.getElementById('goalBarFill').style.width = goalPercent + '%';
    document.getElementById('goalText').textContent = `${todayMinutes} / 120 min`;
}

function updateTimerDisplay() {
    const mins = String(state.timer.minutes).padStart(2, '0');
    const secs = String(state.timer.seconds).padStart(2, '0');
    
    document.getElementById('timerMinutes').textContent = mins;
    document.getElementById('timerSeconds').textContent = secs;
    
    // Update Ring
    const total = state.timer.mode === 'focus' ? 25 : (state.timer.mode === 'short' ? 5 : 15);
    const remaining = state.timer.minutes + (state.timer.seconds / 60);
    const percent = remaining / total;
    
    const ring = document.getElementById('timerRingFill');
    const circumference = 659.7;
    ring.style.strokeDashoffset = circumference - (percent * circumference);
}

function updateTimerControls() {
    const play = document.getElementById('playIcon');
    const pause = document.getElementById('pauseIcon');
    
    if (state.timer.isRunning) {
        play.style.display = 'none';
        pause.style.display = 'block';
    } else {
        play.style.display = 'block';
        pause.style.display = 'none';
    }
}

function updateTimerSubjectOptions() {
    const select = document.getElementById('timerSubject');
    const currentVal = select.value;
    
    select.innerHTML = '<option value="">General Study</option>';
    state.subjects.forEach(s => {
        const opt = document.createElement('option');
        opt.value = s.id;
        opt.textContent = s.name;
        if (s.id == currentVal) opt.selected = true;
        select.appendChild(opt);
    });
}

function checkStreak() {
    const lastDate = state.streak.lastDate;
    const today = new Date().toISOString().split('T')[0];
    
    if (lastDate === today) return; // Already updated today
    
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];
    
    if (lastDate !== yesterdayStr) {
        state.streak.count = 0; // Missed a day
    }
    
    document.getElementById('streakCount').textContent = state.streak.count;
    saveData();
}

function updateStreak() {
    const today = new Date().toISOString().split('T')[0];
    if (state.streak.lastDate !== today) {
        state.streak.count++;
        state.streak.lastDate = today;
        document.getElementById('streakCount').textContent = state.streak.count;
    }
}

function showToast(message) {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `
        <span class="toast-icon">✨</span>
        <span>${message}</span>
    `;
    
    container.appendChild(toast);
    
    setTimeout(() => {
        toast.classList.add('removing');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// Start app
init();
window.toggleTopic = toggleTopic; // Export for inline onchange
window.deleteSubject = deleteSubject;
window.deleteResource = deleteResource;
window.handleSubjectSubmit = handleSubjectSubmit;
window.handleResourceSubmit = handleResourceSubmit;
