// ===== CONFIGURATION =====
const API_BASE_URL = "http://localhost:5000";
const TOKEN_KEY = "link_later_token";
const THEME_KEY = "link_later_theme";

// ===== STATE =====
let isLogin = true;
let linksData = [];
let filteredLinks = [];

// ===== DOM ELEMENTS =====
let emailInput, passwordInput, authBtn, switchBtn, authMsg;
let themeToggle, authThemeToggle, logoutBtn, searchInput;
let addBtn, urlInput, titleInput, tagsInput, noteInput;
let linksContainer, linkCountElement;

// ===== INITIALIZATION =====
document.addEventListener('DOMContentLoaded', initializeApp);

function initializeApp() {
  // Get all DOM elements
  cacheDomElements();
  
  // Setup event listeners
  setupEventListeners();
  
  // Initialize theme
  initializeTheme();
  
  // Check authentication
  checkAuthStatus();
  
  // Setup password toggle
  setupPasswordToggle();
}

function cacheDomElements() {
  // Auth page elements
  emailInput = document.getElementById('email');
  passwordInput = document.getElementById('password');
  authBtn = document.getElementById('authBtn');
  switchBtn = document.getElementById('switchBtn');
  authMsg = document.getElementById('authMsg');
  authThemeToggle = document.getElementById('authThemeToggle');
  
  // App page elements
  themeToggle = document.getElementById('themeToggle');
  logoutBtn = document.getElementById('logoutBtn');
  searchInput = document.getElementById('search');
  addBtn = document.getElementById('addBtn');
  urlInput = document.getElementById('url');
  titleInput = document.getElementById('title');
  tagsInput = document.getElementById('tags');
  noteInput = document.getElementById('note');
  linksContainer = document.getElementById('links');
  linkCountElement = document.getElementById('linkCount');
}

function setupEventListeners() {
  // Auth page listeners
  if (authBtn) authBtn.addEventListener('click', handleAuth);
  if (switchBtn) switchBtn.addEventListener('click', toggleAuthMode);
  if (emailInput) emailInput.addEventListener('keydown', handleAuthEnter);
  if (passwordInput) passwordInput.addEventListener('keydown', handleAuthEnter);
  
  // Theme toggles
  if (themeToggle) themeToggle.addEventListener('click', toggleTheme);
  if (authThemeToggle) authThemeToggle.addEventListener('click', toggleTheme);
  
  // App page listeners
  if (logoutBtn) logoutBtn.addEventListener('click', handleLogout);
  if (searchInput) searchInput.addEventListener('input', handleSearch);
  if (addBtn) addBtn.addEventListener('click', handleAddLink);
}

function initializeTheme() {
  const savedTheme = localStorage.getItem(THEME_KEY) || 'light';
  document.body.setAttribute('data-theme', savedTheme);
  updateThemeIcons(savedTheme);
}

function checkAuthStatus() {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token && token !== "undefined") {
    switchToAppPage();
    fetchLinks();
  } else {
    switchToAuthPage();
  }
}

// ===== PASSWORD TOGGLE =====
function setupPasswordToggle() {
  const toggleButton = document.getElementById('togglePassword');
  if (!toggleButton) return;
  
  toggleButton.addEventListener('click', function() {
    if (!passwordInput) return;
    
    const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
    passwordInput.setAttribute('type', type);
    
    const icon = document.getElementById('passwordIcon');
    if (icon) {
      icon.className = type === 'password' ? 'fas fa-eye' : 'fas fa-eye-slash';
    }
    
    toggleButton.setAttribute('aria-label', 
      type === 'password' ? 'Show password' : 'Hide password'
    );
  });
}

// ===== THEME FUNCTIONS =====
function toggleTheme() {
  const body = document.body;
  const currentTheme = body.getAttribute('data-theme');
  const newTheme = currentTheme === 'light' ? 'dark' : 'light';
  
  body.setAttribute('data-theme', newTheme);
  localStorage.setItem(THEME_KEY, newTheme);
  updateThemeIcons(newTheme);
}

function updateThemeIcons(theme) {
  const icon = theme === 'light' ? 'fas fa-moon' : 'fas fa-sun';
  
  if (themeToggle) {
    const iconEl = themeToggle.querySelector('i');
    if (iconEl) iconEl.className = icon;
  }
  
  if (authThemeToggle) {
    const iconEl = authThemeToggle.querySelector('i');
    if (iconEl) iconEl.className = icon;
  }
}

// ===== AUTH FUNCTIONS =====
function toggleAuthMode() {
  isLogin = !isLogin;
  updateAuthUI();
}

function updateAuthUI() {
  if (!authBtn || !switchBtn) return;
  
  if (isLogin) {
    authBtn.innerHTML = '<i class="fas fa-sign-in-alt"></i> Login';
    authBtn.dataset.mode = 'login';
    
    const authTitle = document.querySelector('.auth-card h2');
    const authSubtitle = document.querySelector('.auth-subtitle');
    
    if (authTitle) authTitle.textContent = 'Welcome Back';
    if (authSubtitle) authSubtitle.textContent = 'Sign in to access your saved links';
    if (switchBtn) switchBtn.textContent = 'Create an account';
  } else {
    authBtn.innerHTML = '<i class="fas fa-user-plus"></i> Register';
    authBtn.dataset.mode = 'register';
    
    const authTitle = document.querySelector('.auth-card h2');
    const authSubtitle = document.querySelector('.auth-subtitle');
    
    if (authTitle) authTitle.textContent = 'Create Account';
    if (authSubtitle) authSubtitle.textContent = 'Join Link Later and save your first link';
    if (switchBtn) switchBtn.textContent = 'Sign in instead';
  }
  
  if (authMsg) {
    authMsg.textContent = '';
    authMsg.className = 'message';
  }
}

function handleAuthEnter(e) {
  if (e.key === 'Enter') {
    handleAuth();
  }
}

async function handleAuth() {
  if (!emailInput || !passwordInput) return;
  
  const email = emailInput.value.trim();
  const password = passwordInput.value.trim();
  
  // Validation
  if (!email || !password) {
    showAuthMessage('Please enter both email and password', 'error');
    return;
  }
  
  if (!isLogin && password.length < 6) {
    showAuthMessage('Password must be at least 6 characters', 'error');
    return;
  }
  
  // Set loading state
  if (authBtn) {
    authBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';
    authBtn.disabled = true;
  }
  
  try {
    if (isLogin) {
      await login(email, password);
    } else {
      await register(email, password);
    }
  } catch (error) {
    console.error('Auth error:', error);
    showAuthMessage('Something went wrong. Please try again.', 'error');
  } finally {
    if (authBtn) {
      authBtn.innerHTML = isLogin 
        ? '<i class="fas fa-sign-in-alt"></i> Login' 
        : '<i class="fas fa-user-plus"></i> Register';
      authBtn.disabled = false;
    }
  }
}

async function register(email, password) {
  try {
    const response = await fetch(`${API_BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    
    const data = await response.json();
    
    if (response.ok) {
      showAuthMessage('Account created successfully! Please login.', 'success');
      // Switch to login mode
      isLogin = true;
      updateAuthUI();
    } else {
      showAuthMessage(data.message || 'Registration failed', 'error');
    }
  } catch (error) {
    throw error;
  }
}

async function login(email, password) {
  try {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    
    const data = await response.json();
    
    if (response.ok && data.token) {
      localStorage.setItem(TOKEN_KEY, data.token);
      switchToAppPage();
      fetchLinks();
      
      // Clear form
      if (emailInput) emailInput.value = '';
      if (passwordInput) passwordInput.value = '';
    } else {
      showAuthMessage(data.message || 'Login failed. Check your credentials.', 'error');
    }
  } catch (error) {
    throw error;
  }
}

function showAuthMessage(message, type) {
  if (!authMsg) return;
  
  authMsg.textContent = message;
  authMsg.className = `message ${type}`;
}

// ===== PAGE NAVIGATION =====
function switchToAppPage() {
  const authPage = document.getElementById('authPage');
  const appPage = document.getElementById('appPage');
  
  if (authPage) authPage.classList.add('hidden');
  if (appPage) appPage.classList.remove('hidden');
}

function switchToAuthPage() {
  const authPage = document.getElementById('authPage');
  const appPage = document.getElementById('appPage');
  
  if (authPage) authPage.classList.remove('hidden');
  if (appPage) appPage.classList.add('hidden');
}

function handleLogout() {
  localStorage.removeItem(TOKEN_KEY);
  switchToAuthPage();
  showAuthMessage('Logged out successfully', 'success');
}

// ===== LINK MANAGEMENT =====
async function fetchLinks() {
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token) {
    console.error('No token found');
    return;
  }
  
  try {
    const response = await fetch(`${API_BASE_URL}/links`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (response.ok) {
      const data = await response.json();
      linksData = Array.isArray(data) ? data : [];
      filteredLinks = [...linksData];
      renderLinks();
      updateLinkCount();
    } else if (response.status === 401) {
      // Token expired
      localStorage.removeItem(TOKEN_KEY);
      switchToAuthPage();
      showAuthMessage('Session expired. Please login again.', 'error');
    }
  } catch (error) {
    console.error('Error fetching links:', error);
    showNotification('Failed to load links', 'error');
  }
}

function updateLinkCount() {
  if (linkCountElement) {
    linkCountElement.textContent = linksData.length;
  }
}

async function handleAddLink() {
  if (!urlInput || !addBtn) return;
  
  const url = urlInput.value.trim();
  const title = titleInput ? titleInput.value.trim() : '';
  const note = noteInput ? noteInput.value.trim() : '';
  const tags = tagsInput ? tagsInput.value.split(',').map(t => t.trim()).filter(t => t) : [];
  
  // Validation
  if (!url) {
    showNotification('Please enter a URL', 'error');
    return;
  }
  
  // Basic URL validation
  try {
    new URL(url);
  } catch {
    showNotification('Please enter a valid URL (include http:// or https://)', 'error');
    return;
  }
  
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token) {
    showNotification('Please login again', 'error');
    handleLogout();
    return;
  }
  
  // Set loading state
  const originalText = addBtn.innerHTML;
  addBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...';
  addBtn.disabled = true;
  
  try {
    const response = await fetch(`${API_BASE_URL}/links`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        url,
        title: title || 'Untitled Link',
        note,
        tags
      })
    });
    
    if (response.ok) {
      // Clear form
      if (urlInput) urlInput.value = '';
      if (titleInput) titleInput.value = '';
      if (tagsInput) tagsInput.value = '';
      if (noteInput) noteInput.value = '';
      
      // Hide form
      hideAddLinkForm();
      
      // Refresh links
      await fetchLinks();
      
      showNotification('Link saved successfully!', 'success');
    } else {
      const data = await response.json();
      showNotification(data.message || 'Failed to save link', 'error');
    }
  } catch (error) {
    console.error('Error saving link:', error);
    showNotification('Failed to save link. Check your connection.', 'error');
  } finally {
    addBtn.innerHTML = originalText;
    addBtn.disabled = false;
  }
}

function showAddLinkForm() {
  const form = document.getElementById('addLinkForm');
  if (form) {
    form.classList.remove('hidden');
    if (urlInput) urlInput.focus();
  }
}

function hideAddLinkForm() {
  const form = document.getElementById('addLinkForm');
  if (form) {
    form.classList.add('hidden');
  }
}

function handleSearch(e) {
  const query = e.target.value.toLowerCase().trim();
  
  if (!query) {
    filteredLinks = [...linksData];
  } else {
    filteredLinks = linksData.filter(link => {
      const searchIn = [
        link.title || '',
        link.url || '',
        link.note || '',
        ...(link.tags || [])
      ].join(' ').toLowerCase();
      
      return searchIn.includes(query);
    });
  }
  
  renderLinks();
}

function renderLinks() {
  if (!linksContainer) return;
  
  linksContainer.innerHTML = '';
  
  if (filteredLinks.length === 0) {
    const emptyMessage = linksData.length === 0
      ? 'No links yet. Add your first link!'
      : 'No links match your search';
    
    const emptyState = document.createElement('div');
    emptyState.className = 'empty-state';
    emptyState.innerHTML = `
      <i class="fas fa-${linksData.length === 0 ? 'link' : 'search'}"></i>
      <h3>${linksData.length === 0 ? 'No links yet' : 'No matching links'}</h3>
      <p>${emptyMessage}</p>
      ${linksData.length === 0 ? 
        '<button class="btn primary" onclick="showAddLinkForm()"><i class="fas fa-plus"></i> Add Your First Link</button>' : 
        ''
      }
    `;
    linksContainer.appendChild(emptyState);
    return;
  }
  
  filteredLinks.forEach(link => {
    const card = document.createElement('div');
    card.className = 'card link-card';
    
    const displayUrl = (link.url || '').replace(/^https?:\/\//, '').replace(/^www\./, '');
    
    card.innerHTML = `
      <button class="delete-btn" onclick="deleteLink('${link._id}')" aria-label="Delete link">
        <i class="fas fa-trash"></i>
      </button>
      <strong>${link.title || 'Untitled Link'}</strong>
      <a href="${link.url}" target="_blank" rel="noopener noreferrer" class="link-url">
        ${displayUrl.length > 50 ? displayUrl.substring(0, 50) + '...' : displayUrl}
      </a>
      <p class="link-note">${link.note || 'No note provided'}</p>
      <div class="link-tags">
        ${(link.tags || []).length > 0 
          ? link.tags.map(tag => `<span class="tag">${tag}</span>`).join('')
          : '<span class="tag">No tags</span>'
        }
      </div>
    `;
    
    linksContainer.appendChild(card);
  });
}

async function deleteLink(id) {
  if (!confirm('Are you sure you want to delete this link?')) {
    return;
  }
  
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token) {
    showNotification('Please login again', 'error');
    handleLogout();
    return;
  }
  
  try {
    const response = await fetch(`${API_BASE_URL}/links/${id}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (response.ok) {
      await fetchLinks();
      showNotification('Link deleted successfully', 'success');
    } else {
      showNotification('Failed to delete link', 'error');
    }
  } catch (error) {
    console.error('Error deleting link:', error);
    showNotification('Failed to delete link', 'error');
  }
}

// ===== NOTIFICATION SYSTEM =====
function showNotification(message, type) {
  // Remove existing notifications
  const existing = document.querySelector('.notification');
  if (existing) existing.remove();
  
  const notification = document.createElement('div');
  notification.className = `notification ${type}`;
  notification.innerHTML = `
    <i class="fas fa-${type === 'success' ? 'check-circle' : 'exclamation-circle'}"></i>
    <span>${message}</span>
  `;
  
  document.body.appendChild(notification);
  
  // Animate in
  setTimeout(() => notification.classList.add('show'), 10);
  
  // Remove after 3 seconds
  setTimeout(() => {
    notification.classList.remove('show');
    setTimeout(() => {
      if (notification.parentNode) {
        notification.parentNode.removeChild(notification);
      }
    }, 300);
  }, 3000);
}

// Add notification styles
const notificationStyles = document.createElement('style');
notificationStyles.textContent = `
  .notification {
    position: fixed;
    top: 20px;
    right: 20px;
    padding: 15px 20px;
    border-radius: 12px;
    display: flex;
    align-items: center;
    gap: 10px;
    z-index: 9999;
    transform: translateX(120%);
    transition: transform 0.3s ease;
    max-width: 400px;
    font-weight: 500;
  }
  
  .notification.show {
    transform: translateX(0);
  }
  
  .notification.success {
    background: linear-gradient(135deg, #10b981, #34d399);
    color: white;
    box-shadow: 0 5px 20px rgba(16, 185, 129, 0.3);
  }
  
  .notification.error {
    background: linear-gradient(135deg, #ef4444, #f87171);
    color: white;
    box-shadow: 0 5px 20px rgba(239, 68, 68, 0.3);
  }
  
  .notification i {
    font-size: 1.2rem;
  }
`;
document.head.appendChild(notificationStyles);