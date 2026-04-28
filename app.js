

// ── CLASS: Task ─────────────────────────────────────────────
class Task {
  constructor(data) {
    this.id          = data.id          || (Date.now().toString(36) + Math.random().toString(36).slice(2));
    this.title       = data.title       || '';
    this.description = data.description || '';
    this.dueDate     = data.dueDate     || '';
    this.dueTime     = data.dueTime     || '';
    this.completed   = data.completed   || false;
    this.createdAt   = data.createdAt   || new Date().toISOString();
  }

  // Returns true if the task deadline has passed and task is not done
  isOverdue() {
    if (!this.dueDate || this.completed) return false;
    const dateTimeStr = this.dueDate + 'T' + (this.dueTime || '23:59:59');
    return new Date(dateTimeStr) < new Date();
  }

  // Returns true if the task is due today
  isDueToday() {
    return this.dueDate === new Date().toISOString().slice(0, 10);
  }
}


// ── CLASS: TaskManager ───────────────────────────────────────
class TaskManager {
  constructor(taskKey) {
    this.taskKey = taskKey; // user-specific storage key
    this.tasks   = this.load();
  }

  // Load tasks from localStorage
  load() {
    try {
      const raw = localStorage.getItem(this.taskKey);
      if (!raw) return [];
      return JSON.parse(raw).map(t => new Task(t));
    } catch(e) {
      return [];
    }
  }

  // Save tasks to localStorage
  save() {
    localStorage.setItem(this.taskKey, JSON.stringify(this.tasks));
  }

  // Add a new task
  add(data) {
    const task = new Task(data);
    this.tasks.unshift(task);
    this.save();
    return task;
  }

  // Update an existing task by id
  update(id, data) {
    const i = this.tasks.findIndex(t => t.id === id);
    if (i === -1) return null;
    this.tasks[i] = new Task({ ...this.tasks[i], ...data });
    this.save();
    return this.tasks[i];
  }

  // Delete a task by id
  remove(id) {
    this.tasks = this.tasks.filter(t => t.id !== id);
    this.save();
  }

  // Toggle completed status
  toggle(id) {
    const task = this.tasks.find(t => t.id === id);
    if (task) { task.completed = !task.completed; this.save(); }
    return task;
  }

  // Get a single task by id
  getById(id) {
    return this.tasks.find(t => t.id === id);
  }

  // Get all tasks for a specific date
  getByDate(dateStr) {
    return this.tasks.filter(t => t.dueDate === dateStr);
  }

  // Filter tasks by search term and status
  filter(search, status) {
    return this.tasks.filter(t => {
      if (search && !t.title.toLowerCase().includes(search.toLowerCase()) &&
          !t.description.toLowerCase().includes(search.toLowerCase())) return false;
      if (status === 'completed') return t.completed;
      if (status === 'pending')   return !t.completed;
      if (status === 'overdue')   return t.isOverdue();
      return true;
    });
  }

  // Return summary stats
  stats() {
    const tasks = this.tasks;
    return {
      total:    tasks.length,
      completed: tasks.filter(t => t.completed).length,
      today:    tasks.filter(t => t.isDueToday() && !t.completed).length,
      overdue:  tasks.filter(t => t.isOverdue()).length
    };
  }
}


// ── AUTH HELPERS 

// Get the current logged-in user object
function getUser() {
  const raw = localStorage.getItem('ct_user');
  return raw ? JSON.parse(raw) : null;
}

// Redirect to login if not authenticated
function requireAuth() {
  const user = getUser();
  if (!user) location.href = 'login.html';
  return user;
}

// Sign out and redirect to login
function logout() {
  localStorage.removeItem('ct_user');
  location.href = 'login.html';
}

// Get the user-specific localStorage key for tasks
function getTaskKey(user) {
  return 'ct_tasks_' + user.email;
}


// ── NAVBAR BUILDER 
function buildNavbar(activePage) {
  const user = getUser();
  if (!user) return;
  const nav = document.getElementById('navbar');
  if (!nav) return;

  const links = [
    { href: 'dashboard.html', label: 'Dashboard' },
    { href: 'scheduler.html', label: 'Scheduler'  },
    { href: 'calendar.html',  label: 'Calendar'   },
    { href: 'profile.html',   label: 'Profile'    },
    { href: 'faq.html',       label: 'FAQ'        },
  ];

  nav.innerHTML = `
    <a class="navbar-brand" href="dashboard.html">CampusTrack</a>
    ${links.map(l => `
      <a href="${l.href}" class="nav-link ${activePage === l.href ? 'active' : ''}">${l.label}</a>
    `).join('')}
    <span class="nav-username">${user.name ? user.name.split(' ')[0] : ''}</span>
    <button class="btn-nav-logout" onclick="logout()">Sign Out</button>
  `;
}


// ── FOOTER BUILDER 
function buildFooter() {
  const el = document.getElementById('footer');
  if (!el) return;
  el.innerHTML = `
    <div class="footer-links">
      <a href="dashboard.html">Dashboard</a>
      <a href="scheduler.html">Scheduler</a>
      <a href="calendar.html">Calendar</a>
      <a href="faq.html">FAQ</a>
    </div>
  `;
}


// ── UTILITY FUNCTIONS 

// Format a date string like "2024-04-28" to "Apr 28, 2024"
function formatDate(str) {
  if (!str) return '';
  return new Date(str + 'T12:00').toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric'
  });
}

// Return today's date as "YYYY-MM-DD"
function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

// Show or hide a form error message
function showError(id, show) {
  const el = document.getElementById(id);
  if (el) el.classList.toggle('visible', show);
}

// Show an alert box with a message and type (success / error)
function showAlert(id, text, type) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = text;
  el.className   = 'alert show alert-' + type;
}

// Show an alert that auto-hides after 3 seconds
function showAlertTemp(id, text, type) {
  showAlert(id, text, type);
  setTimeout(() => {
    const el = document.getElementById(id);
    if (el) el.classList.remove('show');
  }, 3000);
}
