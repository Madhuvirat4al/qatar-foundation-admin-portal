const captchas = { login:'', signup:'', forgot:'' };
function generateCaptcha(type) {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
    let code = '';
    for (let i = 0; i < 5; i++) code += chars.charAt(Math.floor(Math.random() * chars.length));
    captchas[type] = code;
    document.getElementById(type + 'CaptchaText').textContent = code;
}
generateCaptcha('login');
generateCaptcha('signup');
generateCaptcha('forgot');

// ===== PAGE NAVIGATION =====
function showPage(pageId) {
    document.querySelectorAll('.form-page').forEach(p => p.classList.remove('active'));
    setTimeout(() => document.getElementById(pageId).classList.add('active'), 50);
    document.querySelectorAll('.error-msg').forEach(e => e.classList.remove('show'));
    document.querySelectorAll('input').forEach(i => i.classList.remove('error'));
    const box = document.getElementById('resetLinkBox');
    if (box) box.style.display = 'none';
}

function togglePass(inputId, btn) {
    const input = document.getElementById(inputId);
    const isPass = input.type === 'password';
    input.type = isPass ? 'text' : 'password';
    btn.innerHTML = isPass
        ? '<svg viewBox="0 0 24 24"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>'
        : '<svg viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
}

// ===== HELPERS =====
function showError(id, msg) {
    const el = document.getElementById(id);
    if (msg) el.querySelector('span').textContent = msg;
    el.classList.add('show');
}
function clearAllErrors(formId) {
    document.querySelectorAll('#' + formId + ' .error-msg').forEach(e => e.classList.remove('show'));
    document.querySelectorAll('#' + formId + ' input').forEach(i => i.classList.remove('error'));
}
function shakeForm(formId) {
    const form = document.getElementById(formId);
    form.classList.add('shake');
    setTimeout(() => form.classList.remove('shake'), 400);
}
function isValidEmail(email) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email); }
function showToast(msg) {
    document.getElementById('toastMsg').textContent = msg;
    document.getElementById('toast').classList.add('show');
    setTimeout(() => document.getElementById('toast').classList.remove('show'), 3000);
}

function checkStrength(val) {
    let score = 0;
    if (val.length >= 8) score++;
    if (/[A-Z]/.test(val)) score++;
    if (/[0-9]/.test(val)) score++;
    if (/[^A-Za-z0-9]/.test(val)) score++;
    const labels = ['','Weak','Medium','Strong','Very Strong'];
    const classes = ['','weak','medium','strong','very-strong'];
    for (let i = 1; i <= 4; i++) {
        const bar = document.getElementById('str' + i);
        bar.className = 'strength-bar';
        if (i <= score) bar.classList.add(classes[score]);
    }
    document.getElementById('strengthLabel').textContent = val.length > 0 ? labels[score] : '';
}

// ===== SHOW DASHBOARD =====
function showDashboard(email, fullName) {
    document.getElementById('authWrapper').style.display = 'none';
    document.getElementById('dashboardWrapper').classList.add('active');
    document.body.style.alignItems = 'stretch';

    const displayName = fullName
        ? fullName.trim()
        : (email.split('@')[0].charAt(0).toUpperCase() + email.split('@')[0].slice(1));
    document.getElementById('dashName').textContent = displayName;
    document.getElementById('dashAvatar').textContent = displayName.substring(0, 2).toUpperCase();

    if (window.innerWidth <= 768) {
        document.getElementById('menuToggle').style.display = 'flex';
    }
    updateDashboardOpportunityCount();
}

// ===== LOGOUT =====
function handleLogout() {
    fetch('/api/logout', { method: 'POST' }).finally(() => {
        document.getElementById('dashboardWrapper').classList.remove('active');
        document.getElementById('authWrapper').style.display = 'flex';
        document.body.style.alignItems = '';
        showToast('Signed out successfully');
        showPage('loginPage');
    });
}

// ===== NAV ITEMS =====
document.querySelectorAll('.nav-item[data-page]').forEach(item => {
    item.addEventListener('click', function() {
        const page = this.getAttribute('data-page');
        document.querySelectorAll('.nav-item').forEach(i => i.classList.remove('active'));
        this.classList.add('active');

        document.querySelectorAll('.dash-section').forEach(s => s.classList.remove('active'));

        if (page === 'dashboard') {
            document.getElementById('dashboardSection').classList.add('active');
            document.getElementById('pageTitle').textContent = 'Dashboard';
        } else if (page === 'learner') {
            document.getElementById('learnerSection').classList.add('active');
            document.getElementById('pageTitle').textContent = 'Learner Management';
        } else if (page === 'verifier') {
            document.getElementById('verifierSection').classList.add('active');
            document.getElementById('pageTitle').textContent = 'Verifier Management';
        } else if (page === 'collaborator') {
            document.getElementById('collaboratorSection').classList.add('active');
            document.getElementById('pageTitle').textContent = 'Collaborator Management';
        } else if (page === 'opportunity') {
            document.getElementById('opportunitySection').classList.add('active');
            document.getElementById('pageTitle').textContent = 'Opportunity Management';
            loadOpportunities();
        } else if (page === 'reports') {
            document.getElementById('reportsSection').classList.add('active');
            document.getElementById('pageTitle').textContent = 'Reports and Analytics';
        }
    });
});

// ===== TABS =====
function changeChartPeriod(period) {
    document.querySelectorAll('.tabs .tab-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.textContent.toLowerCase() === period) btn.classList.add('active');
    });
    const chartData = {
        daily:     'M0,120 Q50,110 100,90 T200,70 T300,50 T400,40',
        weekly:    'M0,110 Q50,95 100,85 T200,65 T300,45 T400,35',
        monthly:   'M0,100 Q50,85 100,75 T200,55 T300,40 T400,30',
        quarterly: 'M0,90 Q50,75 100,65 T200,50 T300,35 T400,25',
        yearly:    'M0,80 Q50,65 100,55 T200,40 T300,30 T400,20'
    };
    const path = chartData[period];
    document.getElementById('linePath').setAttribute('d', path);
    document.getElementById('lineArea').setAttribute('d', path + ' L400,150 L0,150 Z');
}

// ===== NOTIFICATIONS =====
function toggleNotifications() {
    document.getElementById('notificationDropdown').classList.toggle('active');
}
function markAllRead() {
    document.querySelectorAll('.notif-item.unread').forEach(item => item.classList.remove('unread'));
    showToast('All notifications marked as read');
}
document.addEventListener('click', function(e) {
    const dropdown = document.getElementById('notificationDropdown');
    const btn = document.getElementById('notifBtn');
    if (!dropdown.contains(e.target) && !btn.contains(e.target)) {
        dropdown.classList.remove('active');
    }
});

// ===== THEME TOGGLE =====
function toggleTheme() {
    const html = document.documentElement;
    const newTheme = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    html.setAttribute('data-theme', newTheme);
    const icon = document.getElementById('themeIcon');
    if (newTheme === 'dark') {
        icon.innerHTML = '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>';
    } else {
        icon.innerHTML = '<circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/>';
    }
}

// ===== SEARCH =====
function openSearch() {
    document.getElementById('searchContainer').classList.add('active');
    document.getElementById('searchInput').focus();
}
function closeSearch() {
    document.getElementById('searchContainer').classList.remove('active');
}
document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
        closeSearch();
        closeCourseModal();
        closeOpportunityModal();
        closeOpportunityDetailsModal();
        closeCollaboratorCoursesModal();
        closeQuickAddModal();
        closeBulkUploadModal();
        closeQuickAddVerifierModal();
        closeBulkUploadVerifierModal();
        closeVerifierDetailsModal();
    }
});
document.getElementById('searchContainer').addEventListener('click', function(e) {
    if (e.target === this) closeSearch();
});

// ===== COURSE MODAL =====
function openCourseDetails(courseName, stats) {
    document.getElementById('modalCourseTitle').textContent = courseName;
    document.getElementById('modalEnrolled').textContent = stats.enrolled;
    document.getElementById('modalCompleted').textContent = stats.completed;
    document.getElementById('modalInProgress').textContent = stats.inProgress;
    document.getElementById('modalHalfDone').textContent = stats.halfDone;
    document.getElementById('courseModal').classList.add('active');
}
function closeCourseModal() {
    document.getElementById('courseModal').classList.remove('active');
}
document.getElementById('courseModal').addEventListener('click', function(e) {
    if (e.target === this) closeCourseModal();
});

// ===== OPPORTUNITY DETAILS MODAL =====
function openOpportunityDetails(title, details) {
    document.getElementById('opportunityDetailTitle').textContent = title;
    document.getElementById('opportunityDetailDuration').textContent = details.duration;
    document.getElementById('opportunityDetailStartDate').textContent = details.startDate;
    document.getElementById('opportunityDetailApplicants').textContent = details.applicants;
    document.getElementById('opportunityDetailDescription').textContent = details.description;
    document.getElementById('opportunityDetailFuture').textContent = details.futureOpportunities;
    document.getElementById('opportunityDetailPrereqs').textContent = details.prerequisites || '';

    const skillsContainer = document.getElementById('opportunityDetailSkills');
    skillsContainer.innerHTML = '';
    details.skills.forEach(skill => {
        const tag = document.createElement('span');
        tag.className = 'skill-tag';
        tag.textContent = skill;
        skillsContainer.appendChild(tag);
    });
    document.getElementById('opportunityDetailsModal').classList.add('active');
}
function closeOpportunityDetailsModal() {
    document.getElementById('opportunityDetailsModal').classList.remove('active');
}
function applyToOpportunity() {
    showToast('Application submitted successfully!');
    closeOpportunityDetailsModal();
}
document.getElementById('opportunityDetailsModal').addEventListener('click', function(e) {
    if (e.target === this) closeOpportunityDetailsModal();
});

// ===== COLLABORATOR COURSES MODAL =====
function openCollaboratorCourses(name, role) {
    document.getElementById('collaboratorName').textContent = name + "'s Submitted Courses";
    document.getElementById('collaboratorRole').textContent = 'Role: ' + role;
    document.getElementById('collaboratorCoursesModal').classList.add('active');
}
function closeCollaboratorCoursesModal() {
    document.getElementById('collaboratorCoursesModal').classList.remove('active');
}
function approveCourse(courseName) { showToast(courseName + ' has been approved!'); }
function rejectCourse(courseName)  { showToast(courseName + ' has been rejected.'); }
function viewCourseDetails(courseName) { showToast('Viewing details for ' + courseName); }
document.getElementById('collaboratorCoursesModal').addEventListener('click', function(e) {
    if (e.target === this) closeCollaboratorCoursesModal();
});

// ===== OPPORTUNITY MODAL (Add / Edit) =====
let _editingOpportunityId = null;

function openOpportunityModal() {
    document.getElementById('opportunityModal').classList.add('active');
}
function closeOpportunityModal() {
    document.getElementById('opportunityModal').classList.remove('active');
    _editingOpportunityId = null;
    document.querySelector('#opportunityModal .modal-header h3').textContent = 'Add New Opportunity';
    document.querySelector('#opportunityForm button[type="submit"]').textContent = 'Create Opportunity';
    document.getElementById('opportunityForm').reset();
}
document.getElementById('opportunityModal').addEventListener('click', function(e) {
    if (e.target === this) closeOpportunityModal();
});

// ===== OPPORTUNITY FORM SUBMIT =====
document.getElementById('opportunityForm').addEventListener('submit', function(e) {
    e.preventDefault();

    const name          = document.getElementById('oppName').value.trim();
    const duration      = document.getElementById('oppDuration').value.trim();
    const startDate     = document.getElementById('oppStartDate').value;
    const description   = document.getElementById('oppDescription').value.trim();
    const skillsRaw     = document.getElementById('oppSkills').value.trim();
    const category      = document.getElementById('oppCategory').value;
    const futureOpps    = document.getElementById('oppFuture').value.trim();
    const prerequisites = document.getElementById('oppPrerequisites').value.trim();
    const maxRaw        = document.getElementById('oppMaxApplicants').value.trim();

    if (!name || !duration || !startDate || !description || !skillsRaw || !category || !futureOpps) {
        showToast('Please fill all required fields');
        return;
    }

    const skills        = skillsRaw.split(',').map(s => s.trim()).filter(Boolean);
    const maxApplicants = maxRaw ? parseInt(maxRaw, 10) : null;
    const payload       = { name, duration, startDate, description, skills, category, futureOpportunities: futureOpps, prerequisites, maxApplicants };
    const isEditing   = _editingOpportunityId !== null;
    const url         = isEditing ? `/api/opportunities/${_editingOpportunityId}` : '/api/opportunities';
    const method      = isEditing ? 'PUT' : 'POST';

    fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
        .then(res => res.json().then(data => ({ ok: res.ok, data })))
        .then(({ ok, data }) => {
            if (!ok) { showToast(data.error || 'Failed to save opportunity'); return; }

            const grid = document.querySelector('.opportunities-grid');
            if (grid) {
                if (isEditing) {
                    const existing = grid.querySelector(`[data-opp-id="${_editingOpportunityId}"]`);
                    if (existing) existing.replaceWith(renderOpportunityCard(data.data));
                } else {
                    const empty = grid.querySelector('.opp-empty-state');
                    if (empty) empty.remove();
                    grid.appendChild(renderOpportunityCard(data.data));
                }
            }
            showToast(isEditing ? 'Opportunity updated successfully!' : 'Opportunity created successfully!');
            updateDashboardOpportunityCount();
            closeOpportunityModal();
        })
        .catch(() => showToast('Connection error. Please try again.'));
});

function escapeHtml(str) {
    return String(str)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// ===== QUICK ADD STUDENT MODAL =====
function openQuickAddModal()  { document.getElementById('quickAddModal').classList.add('active'); }
function closeQuickAddModal() { document.getElementById('quickAddModal').classList.remove('active'); }
document.getElementById('quickAddModal').addEventListener('click', function(e) { if (e.target === this) closeQuickAddModal(); });
document.getElementById('quickAddForm').addEventListener('submit', function(e) {
    e.preventDefault();
    const firstName = document.getElementById('studentFirstName').value.trim();
    const lastName  = document.getElementById('studentLastName').value.trim();
    const email     = document.getElementById('studentEmail').value.trim();

    if (!firstName || !lastName || !email) { showToast('Please fill all fields'); return; }

    const btn = this.querySelector('button[type="submit"]');
    btn.disabled = true; btn.textContent = 'Sending…';

    fetch('/api/students/invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ firstName, lastName, email }),
    })
    .then(res => res.json().then(data => ({ ok: res.ok, data })))
    .then(({ ok, data }) => {
        showToast(ok ? (data.message || 'Invitation sent!') : (data.error || 'Failed to send invitation'));
        if (ok) { closeQuickAddModal(); this.reset(); }
    })
    .catch(() => showToast('Connection error. Please try again.'))
    .finally(() => { btn.disabled = false; btn.textContent = 'Add Student'; });
});

// ===== BULK UPLOAD MODAL =====
function openBulkUploadModal()  { document.getElementById('bulkUploadModal').classList.add('active'); }
function closeBulkUploadModal() { document.getElementById('bulkUploadModal').classList.remove('active'); }
document.getElementById('bulkUploadModal').addEventListener('click', function(e) { if (e.target === this) closeBulkUploadModal(); });
document.getElementById('bulkUploadForm').addEventListener('submit', function(e) {
    e.preventDefault();
    const fileInput = document.getElementById('csvFileInput');
    if (fileInput.files.length === 0) { showToast('Please select a CSV file'); return; }
    showToast('Students uploaded successfully! Email invitations sent.');
    closeBulkUploadModal(); this.reset();
    document.getElementById('fileName').textContent = '';
});
function handleFileSelect(event) {
    const file = event.target.files[0];
    if (file) document.getElementById('fileName').textContent = '✓ Selected: ' + file.name;
}
function downloadSampleCSV() {
    const csv = 'First Name,Last Name,Email\nJohn,Doe,john.doe@example.com\nJane,Smith,jane.smith@example.com';
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([csv], { type: 'text/csv' })), download: 'sample_students.csv' });
    a.click(); URL.revokeObjectURL(a.href);
}

// ===== QUICK ADD VERIFIER MODAL =====
function openQuickAddVerifierModal()  { document.getElementById('quickAddVerifierModal').classList.add('active'); }
function closeQuickAddVerifierModal() { document.getElementById('quickAddVerifierModal').classList.remove('active'); }
document.getElementById('quickAddVerifierModal').addEventListener('click', function(e) { if (e.target === this) closeQuickAddVerifierModal(); });
document.getElementById('quickAddVerifierForm').addEventListener('submit', function(e) {
    e.preventDefault();
    showToast('Verifier added successfully! Email invitation sent.');
    closeQuickAddVerifierModal(); this.reset();
});

// ===== BULK UPLOAD VERIFIER MODAL =====
function openBulkUploadVerifierModal()  { document.getElementById('bulkUploadVerifierModal').classList.add('active'); }
function closeBulkUploadVerifierModal() { document.getElementById('bulkUploadVerifierModal').classList.remove('active'); }
document.getElementById('bulkUploadVerifierModal').addEventListener('click', function(e) { if (e.target === this) closeBulkUploadVerifierModal(); });
document.getElementById('bulkUploadVerifierForm').addEventListener('submit', function(e) {
    e.preventDefault();
    const fileInput = document.getElementById('csvVerifierFileInput');
    if (fileInput.files.length === 0) { showToast('Please select a CSV file'); return; }
    showToast('Verifiers uploaded successfully! Email invitations sent.');
    closeBulkUploadVerifierModal(); this.reset();
    document.getElementById('verifierFileName').textContent = '';
});
function handleVerifierFileSelect(event) {
    const file = event.target.files[0];
    if (file) document.getElementById('verifierFileName').textContent = '✓ Selected: ' + file.name;
}
function downloadSampleVerifierCSV() {
    const csv = 'First Name,Last Name,Email,Subject\nDr. John,Doe,john.doe@qf.edu.qa,Mathematics\nProf. Jane,Smith,jane.smith@qf.edu.qa,Physics';
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([csv], { type: 'text/csv' })), download: 'sample_verifiers.csv' });
    a.click(); URL.revokeObjectURL(a.href);
}

// ===== VERIFIER DETAILS MODAL =====
function openVerifierDetails(name, stats) {
    document.getElementById('verifierName').textContent = name;
    document.getElementById('verifierTotalStudents').textContent = stats.totalStudents;
    document.getElementById('verifierCertified').textContent = stats.certified;
    document.getElementById('verifierInProgress').textContent = stats.inProgress;
    const container = document.getElementById('subjectsContainer');
    container.innerHTML = '';
    stats.subjects.forEach(subject => {
        const div = document.createElement('div');
        div.className = 'subject-item';
        div.innerHTML = `<span class="subject-name">${subject.name}</span><span class="subject-students">${subject.students} students</span>`;
        container.appendChild(div);
    });
    document.getElementById('verifierDetailsModal').classList.add('active');
}
function closeVerifierDetailsModal() { document.getElementById('verifierDetailsModal').classList.remove('active'); }
document.getElementById('verifierDetailsModal').addEventListener('click', function(e) { if (e.target === this) closeVerifierDetailsModal(); });

// ===== FILTERS =====
function filterStudents() {
    const val = document.getElementById('statusFilter').value;
    document.querySelectorAll('#studentsTableBody tr').forEach(row => {
        row.style.display = (val === 'all' || row.getAttribute('data-status') === val) ? '' : 'none';
    });
}
function filterVerifiers() {
    const val = document.getElementById('verifierStatusFilter').value;
    document.querySelectorAll('#verifiersTableBody tr').forEach(row => {
        row.style.display = (val === 'all' || row.getAttribute('data-status') === val) ? '' : 'none';
    });
}

// ===== LOGIN =====
document.getElementById('loginForm').addEventListener('submit', function(e) {
    e.preventDefault();
    clearAllErrors('loginForm');
    let valid = true;
    const email      = document.getElementById('loginEmail').value.trim();
    const password   = document.getElementById('loginPassword').value.trim();
    const captcha    = document.getElementById('loginCaptchaInput').value.trim();
    const rememberMe = document.querySelector('#loginForm input[type="checkbox"]').checked;

    if (!email || !isValidEmail(email)) { showError('loginEmailErr'); document.getElementById('loginEmail').classList.add('error'); valid = false; }
    if (!password) { showError('loginPasswordErr', 'Please enter your password'); document.getElementById('loginPassword').classList.add('error'); valid = false; }
    if (!captcha) { showError('loginCaptchaErr', 'Please enter the captcha code'); valid = false; }
    else if (captcha !== captchas.login) { showError('loginCaptchaErr', 'Captcha does not match. Please try again.'); valid = false; generateCaptcha('login'); }

    if (!valid) { shakeForm('loginForm'); return; }

    fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, rememberMe }),
    })
    .then(res => res.json().then(data => ({ ok: res.ok, data })))
    .then(({ ok, data }) => {
        if (ok) {
            showToast('Login successful! Redirecting...');
            generateCaptcha('login');
            setTimeout(() => { showDashboard(data.email || email, data.name); loadOpportunities(); }, 1200);
        } else {
            showError('loginPasswordErr', data.error || 'Invalid email or password');
            shakeForm('loginForm');
            generateCaptcha('login');
        }
    })
    .catch(() => { showError('loginPasswordErr', 'Connection error. Please try again.'); shakeForm('loginForm'); generateCaptcha('login'); });
});

// ===== SIGNUP =====
document.getElementById('signupForm').addEventListener('submit', function(e) {
    e.preventDefault();
    clearAllErrors('signupForm');
    let valid = true;
    const name            = document.getElementById('signupName').value.trim();
    const email           = document.getElementById('signupEmail').value.trim();
    const password        = document.getElementById('signupPassword').value.trim();
    const confirmPassword = document.getElementById('signupConfirmPassword').value.trim();
    const captcha         = document.getElementById('signupCaptchaInput').value.trim();

    if (!name)  { showError('signupNameErr'); document.getElementById('signupName').classList.add('error'); valid = false; }
    if (!email || !isValidEmail(email)) { showError('signupEmailErr'); document.getElementById('signupEmail').classList.add('error'); valid = false; }
    if (!password || password.length < 8) { showError('signupPasswordErr'); document.getElementById('signupPassword').classList.add('error'); valid = false; }
    if (!confirmPassword || password !== confirmPassword) { showError('signupConfirmPasswordErr'); document.getElementById('signupConfirmPassword').classList.add('error'); valid = false; }
    if (!captcha) { showError('signupCaptchaErr', 'Please enter the captcha code'); valid = false; }
    else if (captcha !== captchas.signup) { showError('signupCaptchaErr', 'Captcha does not match.'); valid = false; generateCaptcha('signup'); }

    if (!valid) { shakeForm('signupForm'); return; }

    fetch('/api/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, confirmPassword }),
    })
    .then(res => res.json().then(data => ({ ok: res.ok, data })))
    .then(({ ok, data }) => {
        if (ok) {
            showToast('Account created successfully!');
            generateCaptcha('signup');
            this.reset(); checkStrength('');
            setTimeout(() => showPage('loginPage'), 1500);
        } else {
            if (data.error && data.error.toLowerCase().includes('email')) {
                showError('signupEmailErr', data.error);
                document.getElementById('signupEmail').classList.add('error');
            } else {
                showToast(data.error || 'Registration failed. Please try again.');
            }
            shakeForm('signupForm');
            generateCaptcha('signup');
        }
    })
    .catch(() => { showToast('Connection error. Please try again.'); shakeForm('signupForm'); generateCaptcha('signup'); });
});

// ===== FORGOT PASSWORD =====
document.getElementById('forgotForm').addEventListener('submit', function(e) {
    e.preventDefault();
    clearAllErrors('forgotForm');
    let valid = true;
    const email   = document.getElementById('forgotEmail').value.trim();
    const captcha = document.getElementById('forgotCaptchaInput').value.trim();

    if (!email || !isValidEmail(email)) { showError('forgotEmailErr'); document.getElementById('forgotEmail').classList.add('error'); valid = false; }
    if (!captcha) { showError('forgotCaptchaErr', 'Please enter the captcha code'); valid = false; }
    else if (captcha !== captchas.forgot) { showError('forgotCaptchaErr', 'Captcha does not match.'); valid = false; generateCaptcha('forgot'); }

    if (!valid) { shakeForm('forgotForm'); return; }

    fetch('/api/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
    })
    .then(res => res.json())
    .then(data => {
        generateCaptcha('forgot');
        this.reset();
        if (data.resetLink) {
            // Email not configured — show the link directly in the UI
            const box    = document.getElementById('resetLinkBox');
            const anchor = document.getElementById('resetLinkAnchor');
            anchor.href        = data.resetLink;
            anchor.textContent = data.resetLink;
            box.style.display  = 'block';
            showToast('Reset link generated — click it below to continue.');
        } else {
            document.getElementById('resetLinkBox').style.display = 'none';
            showToast('Reset link sent to your email!');
        }
    })
    .catch(() => {
        generateCaptcha('forgot');
        showToast('Connection error. Please try again.');
    });
});

// Clear errors on input
document.querySelectorAll('input').forEach(input => {
    input.addEventListener('input', function() {
        this.classList.remove('error');
        const err = this.closest('.form-group')?.querySelector('.error-msg');
        if (err) err.classList.remove('show');
    });
});

// Responsive sidebar
window.addEventListener('resize', () => {
    const toggle = document.getElementById('menuToggle');
    if (toggle) toggle.style.display = window.innerWidth <= 768 ? 'flex' : 'none';
});

// ===== RESET PASSWORD STRENGTH =====
function checkResetStrength(val) {
    let score = 0;
    if (val.length >= 8) score++;
    if (/[A-Z]/.test(val)) score++;
    if (/[0-9]/.test(val)) score++;
    if (/[^A-Za-z0-9]/.test(val)) score++;
    const labels  = ['','Weak','Medium','Strong','Very Strong'];
    const classes = ['','weak','medium','strong','very-strong'];
    for (let i = 1; i <= 4; i++) {
        const bar = document.getElementById('rstr' + i);
        if (!bar) continue;
        bar.className = 'strength-bar';
        if (i <= score) bar.classList.add(classes[score]);
    }
    const lbl = document.getElementById('resetStrengthLabel');
    if (lbl) lbl.textContent = val.length > 0 ? labels[score] : '';
}

// ===== RESET PASSWORD FORM =====
document.getElementById('resetPasswordForm').addEventListener('submit', function(e) {
    e.preventDefault();
    document.querySelectorAll('#resetPasswordForm .error-msg').forEach(el => el.classList.remove('show'));
    let valid = true;
    const token       = document.getElementById('resetToken').value;
    const newPassword = document.getElementById('resetNewPassword').value;
    const confirm     = document.getElementById('resetConfirmPassword').value;

    if (!newPassword || newPassword.length < 8) {
        document.getElementById('resetNewPasswordErr').classList.add('show');
        document.getElementById('resetNewPassword').classList.add('error');
        valid = false;
    }
    if (!confirm || newPassword !== confirm) {
        document.getElementById('resetConfirmPasswordErr').classList.add('show');
        document.getElementById('resetConfirmPassword').classList.add('error');
        valid = false;
    }
    if (!valid) { shakeForm('resetPasswordForm'); return; }

    fetch('/api/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, newPassword, confirmPassword: confirm }),
    })
    .then(res => res.json().then(data => ({ ok: res.ok, data })))
    .then(({ ok, data }) => {
        if (ok) {
            showToast('Password updated! Please sign in.');
            this.reset(); checkResetStrength('');
            history.replaceState(null, '', '/');
            setTimeout(() => showPage('loginPage'), 1500);
        } else {
            showToast(data.error || 'Failed to reset password');
            shakeForm('resetPasswordForm');
        }
    })
    .catch(() => { showToast('Connection error. Please try again.'); shakeForm('resetPasswordForm'); });
});

// ===== DASHBOARD OPPORTUNITY COUNT =====
function updateDashboardOpportunityCount() {
    fetch('/api/opportunities/count')
        .then(res => { if (!res.ok) return null; return res.json(); })
        .then(data => {
            if (!data) return;
            const el = document.getElementById('myOpportunityCount');
            if (el) el.textContent = data.count;
        })
        .catch(() => {});
}

// ===== OPPORTUNITY MANAGEMENT =====

function loadOpportunities() {
    updateDashboardOpportunityCount();
    fetch('/api/opportunities')
        .then(res => { if (res.status === 401) return null; return res.json(); })
        .then(data => {
            if (!data) return;
            const grid = document.querySelector('.opportunities-grid');
            if (!grid) return;
            grid.innerHTML = '';   // clear hardcoded demo cards
            if (data.data && data.data.length > 0) {
                data.data.forEach(opp => grid.appendChild(renderOpportunityCard(opp)));
            } else {
                grid.innerHTML = `
                    <div class="opp-empty-state" style="grid-column:1/-1;text-align:center;padding:56px 24px;color:var(--qf-text-light);">
                        <svg viewBox="0 0 24 24" style="width:52px;height:52px;display:block;margin:0 auto 16px;opacity:.35;stroke:currentColor;fill:none;stroke-width:1.5;">
                            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>
                        </svg>
                        <h4 style="margin-bottom:8px;font-size:18px;">No opportunities yet</h4>
                        <p style="font-size:14px;">Click <strong>Add New Opportunity</strong> to create your first one.</p>
                    </div>`;
            }
        })
        .catch(err => console.error('Failed to load opportunities:', err));
}

function renderOpportunityCard(opp) {
    const card = document.createElement('div');
    card.className = 'opportunity-card';
    card.setAttribute('data-opp-id', opp.id);

    const skills   = Array.isArray(opp.skills) ? opp.skills : [];
    const skillTags = skills.map(s => `<span class="skill-tag">${escapeHtml(s)}</span>`).join('');
    const appText  = opp.maxApplicants ? `${opp.maxApplicants} max applicants` : '0 applicants';

    card.innerHTML = `
        <div class="opportunity-card-header">
            <h5>${escapeHtml(opp.name)}</h5>
            <div class="opportunity-meta">
                <span><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>${escapeHtml(opp.duration)}</span>
                <span><svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>${escapeHtml(opp.startDate)}</span>
            </div>
        </div>
        <p class="opportunity-description">${escapeHtml(opp.description)}</p>
        <div class="opportunity-skills">
            <div class="opportunity-skills-label">Skills You'll Gain</div>
            <div class="skills-tags">${skillTags}</div>
        </div>
        <div class="opportunity-footer">
            <span class="applicants-count">${escapeHtml(appText)}</span>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button class="view-course-btn opp-view-btn"   style="width:auto;padding:8px 16px;">View Details</button>
                <button class="view-course-btn opp-edit-btn"   style="width:auto;padding:8px 16px;background:#1a5276;border-color:#1a5276;color:#fff;">Edit</button>
                <button class="view-course-btn opp-delete-btn" style="width:auto;padding:8px 16px;background:#c0392b;border-color:#c0392b;color:#fff;">Delete</button>
            </div>
        </div>`;

    card.querySelector('.opp-view-btn').addEventListener('click', () =>
        openOpportunityDetails(opp.name, { duration: opp.duration, startDate: opp.startDate, description: opp.description, skills, applicants: opp.maxApplicants || 0, futureOpportunities: opp.futureOpportunities, prerequisites: opp.prerequisites || '' })
    );
    card.querySelector('.opp-edit-btn').addEventListener('click',   () => openEditOpportunityModal(opp));
    card.querySelector('.opp-delete-btn').addEventListener('click', () => confirmDeleteOpportunity(opp.id, card));

    return card;
}

function openEditOpportunityModal(opp) {
    _editingOpportunityId = opp.id;
    document.getElementById('oppName').value           = opp.name;
    document.getElementById('oppDuration').value       = opp.duration;
    document.getElementById('oppStartDate').value      = opp.startDate;
    document.getElementById('oppDescription').value    = opp.description;
    document.getElementById('oppSkills').value         = Array.isArray(opp.skills) ? opp.skills.join(', ') : '';
    document.getElementById('oppCategory').value       = opp.category;
    document.getElementById('oppFuture').value         = opp.futureOpportunities;
    document.getElementById('oppPrerequisites').value  = opp.prerequisites || '';
    document.getElementById('oppMaxApplicants').value  = opp.maxApplicants || '';
    document.querySelector('#opportunityModal .modal-header h3').textContent   = 'Edit Opportunity';
    document.querySelector('#opportunityForm button[type="submit"]').textContent = 'Update Opportunity';
    openOpportunityModal();
}

function confirmDeleteOpportunity(id, cardElement) {
    if (!confirm('Are you sure you want to delete this opportunity? This cannot be undone.')) return;
    fetch(`/api/opportunities/${id}`, { method: 'DELETE' })
        .then(res => res.json().then(data => ({ ok: res.ok, data })))
        .then(({ ok, data }) => {
            if (ok) {
                cardElement.remove();
                updateDashboardOpportunityCount();
                showToast('Opportunity deleted successfully');
                const grid = document.querySelector('.opportunities-grid');
                if (grid && grid.querySelectorAll('.opportunity-card').length === 0) {
                    grid.innerHTML = `
                        <div class="opp-empty-state" style="grid-column:1/-1;text-align:center;padding:56px 24px;color:var(--qf-text-light);">
                            <svg viewBox="0 0 24 24" style="width:52px;height:52px;display:block;margin:0 auto 16px;opacity:.35;stroke:currentColor;fill:none;stroke-width:1.5;">
                                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>
                            </svg>
                            <h4 style="margin-bottom:8px;font-size:18px;">No opportunities yet</h4>
                            <p style="font-size:14px;">Click <strong>Add New Opportunity</strong> to create your first one.</p>
                        </div>`;
                }
            } else {
                showToast(data.error || 'Failed to delete opportunity');
            }
        })
        .catch(() => showToast('Connection error. Please try again.'));
}

// ===== SESSION RESTORE ON PAGE LOAD =====
(function initPage() {
    // Check if this is a password reset URL
    const resetMatch = window.location.pathname.match(/^\/reset-password\/(.+)$/);
    if (resetMatch) {
        const token = resetMatch[1];
        fetch(`/api/reset-password/validate/${token}`)
            .then(res => res.json())
            .then(data => {
                if (data.message === 'Token is valid') {
                    document.getElementById('resetToken').value = token;
                    showPage('resetPasswordPage');
                } else {
                    showToast(data.error || 'Invalid or expired reset link');
                    showPage('loginPage');
                }
            })
            .catch(() => showPage('loginPage'));
        return;
    }

    fetch('/api/me')
        .then(res => res.json())
        .then(data => { if (data.email) { showDashboard(data.email, data.name); loadOpportunities(); } })
        .catch(() => {});
}());
