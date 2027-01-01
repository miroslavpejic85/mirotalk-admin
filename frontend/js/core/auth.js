'use strict';

/**
 * Stores the current JWT token for API requests.
 * @type {string}
 */
let token = '';

/**
 * Set the JWT token to be used in subsequent API requests.
 * Also saves the token in sessionStorage.
 * @param {string} newToken - The JWT token string.
 */
function setToken(newToken) {
    token = newToken;
    sessionStorage.setItem('mirotalk_admin_token', token);
}

/**
 * Retrieve the JWT token from sessionStorage.
 * @returns {string} The JWT token string, or empty string if not set.
 */
function getToken() {
    return sessionStorage.getItem('mirotalk_admin_token') || '';
}

const LOGIN_ERRORS = {
    403: 'Incorrect username or password.',
    429: 'Too many login attempts. Please wait a few minutes and try again.',
};

/**
 * Show an error in the login form, or clear it when there is no message.
 * @param {string} [message=''] - The error to show.
 * @param {HTMLElement[]} [fields=[]] - The fields to mark as invalid, the first one gets the focus.
 */
function setLoginError(message = '', fields = []) {
    $('login-error-text').textContent = message;
    $('login-error').classList.toggle('hidden', !message);
    [$('user'), $('pass')].forEach((field) => {
        const isInvalid = fields.includes(field);
        field.classList.toggle('is-invalid', isInvalid);
        field.setAttribute('aria-invalid', String(isInvalid));
    });
    if (fields[0]) fields[0].focus();
}

/**
 * Handle user login: authenticate, store token, and load app.
 */
async function login() {
    const button = $('login-btn');
    if (button.disabled) return;
    const fields = [$('user'), $('pass')];
    const [username, password] = fields.map((field) => field.value);
    if (!username || !password) {
        setLoginError(
            'Please enter both username and password.',
            fields.filter((field) => !field.value)
        );
        return;
    }
    setLoginError();
    button.disabled = true;
    const buttonContent = button.innerHTML;
    button.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Signing in…';
    try {
        const data = await apiRequest('/admin/api/login', {
            method: 'POST',
            body: { username, password },
        });
        if (data.token) {
            setToken(data.token);
            $('login').classList.add('hidden');
            $('dashboard').classList.remove('hidden');
            await showDefaultSection();
            showToast('Login successful');
        } else {
            throw new Error('Invalid credentials');
        }
    } catch (error) {
        console.error(error);
        setLoginError(
            LOGIN_ERRORS[error.status] || 'Login failed. Please check your connection and try again.',
            error.status === 403 ? [$('pass'), $('user')] : []
        );
    } finally {
        button.disabled = false;
        button.innerHTML = buttonContent;
    }
}

/**
 * Restore session from sessionStorage and load app if token exists.
 */
async function restoreSession() {
    const savedToken = sessionStorage.getItem('mirotalk_admin_token');
    if (savedToken) {
        token = savedToken;
        $('login').classList.add('hidden');
        $('dashboard').classList.remove('hidden');
        await showDefaultSection();
    }
}

/**
 * Show the default section of the dashboard.
 */
async function showDefaultSection() {
    await window.Dashboard.loadAppNameSelect();
    const savedSection = sessionStorage.getItem('mirotalk_admin_section');
    const isValid = savedSection && $(`${savedSection}-section`);
    const section =
        isValid && !(savedSection === 'config' && window.Dashboard.hasConfig === false) ? savedSection : 'system';
    window.Dashboard.showSection(section);
}

/**
 * Logout the user, clear token, and reload the page.
 */
async function logout() {
    const hasUnsavedChanges = window.Dashboard.hasUnsavedChanges();
    const message = hasUnsavedChanges
        ? 'You have unsaved changes in this page. They will be lost if you log out.'
        : 'Are you sure you want to logout?';
    if (!(await showConfirmModal(message, { title: 'Log out', confirmText: 'Log out', danger: hasUnsavedChanges })))
        return;
    window.Dashboard.allowUnload();
    setToken('');
    location.reload();
}
