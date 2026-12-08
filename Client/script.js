const API_URL = 'http://localhost:5000/api/students';
const ADMIN_PASSCODE = 'rias2026';

document.addEventListener('DOMContentLoaded', () => {
  // Navigation & Views
  const showDashboardBtn = document.getElementById('showDashboardBtn');
  const showAdminBtn = document.getElementById('showAdminBtn');
  const dashboardView = document.getElementById('dashboardView');
  const adminView = document.getElementById('adminView');

  // Student Form Elements
  const studentForm = document.getElementById('studentForm');
  const statusMessage = document.getElementById('statusMessage');

  // Admin Elements
  const adminLoginCard = document.getElementById('adminLoginCard');
  const adminLoginForm = document.getElementById('adminLoginForm');
  const loginError = document.getElementById('loginError');
  const adminControls = document.getElementById('adminControls');
  const logoutAdminBtn = document.getElementById('logoutAdminBtn');
  const adminTableBody = document.getElementById('adminTableBody');
  const adminFilterInput = document.getElementById('adminFilterInput');

  // 1. Switch to Student Dashboard
  if (showDashboardBtn && dashboardView && adminView) {
    showDashboardBtn.addEventListener('click', () => {
      dashboardView.classList.remove('hidden');
      adminView.classList.add('hidden');
      showDashboardBtn.classList.add('active');
      if (showAdminBtn) showAdminBtn.classList.remove('active');
    });
  }

  // 2. Switch to Admin Panel
  if (showAdminBtn && dashboardView && adminView) {
    showAdminBtn.addEventListener('click', () => {
      dashboardView.classList.add('hidden');
      adminView.classList.remove('hidden');
      showAdminBtn.classList.add('active');
      if (showDashboardBtn) showDashboardBtn.classList.remove('active');

      if (sessionStorage.getItem('riasAdminAuth') === 'true') {
        unlockAdminPanel();
      }
    });
  }

  // 3. Admin Login
  if (adminLoginForm) {
    adminLoginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const entered = document.getElementById('adminPasscode').value;
      if (entered === ADMIN_PASSCODE) {
        sessionStorage.setItem('riasAdminAuth', 'true');
        if (loginError) loginError.textContent = '';
        adminLoginForm.reset();
        unlockAdminPanel();
      } else if (loginError) {
        loginError.textContent = 'Incorrect passcode. Try again.';
      }
    });
  }

  // 4. Lock Admin Panel
  if (logoutAdminBtn) {
    logoutAdminBtn.addEventListener('click', () => {
      sessionStorage.removeItem('riasAdminAuth');
      if (adminControls) adminControls.classList.add('hidden');
      if (adminLoginCard) adminLoginCard.classList.remove('hidden');
    });
  }

  function unlockAdminPanel() {
    if (adminLoginCard) adminLoginCard.classList.add('hidden');
    if (adminControls) adminControls.classList.remove('hidden');
    loadAdminRecords();
  }

  // 5. Student Dashboard Form Submission
  if (studentForm) {
    studentForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (statusMessage) statusMessage.textContent = 'Submitting application...';

      const payload = {
        fullName: document.getElementById('fullName').value.trim(),
        admissionNumber: document.getElementById('admissionNumber').value.trim(),
        email: document.getElementById('email').value.trim(),
        course: document.getElementById('course').value,
        phone: document.getElementById('phone').value.trim(),
      };

      try {
        const response = await fetch(API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });

        const result = await response.json();

        if (response.ok) {
          if (statusMessage) {
            statusMessage.textContent = `Application submitted! Reference: ${result.admissionNumber}`;
          }
          studentForm.reset();
        } else if (statusMessage) {
          statusMessage.textContent = `Error: ${result.message}`;
        }
      } catch (error) {
        if (statusMessage) {
          statusMessage.textContent = 'Could not reach server. Make sure node server.js is running.';
        }
      }
    });
  }

  // 6. Load Admin Records & Metrics
  async function loadAdminRecords(filter = '') {
    if (!adminTableBody) return;
    try {
      const url = filter ? `${API_URL}?search=${encodeURIComponent(filter)}` : API_URL;
      const response = await fetch(url);
      const data = await response.json();
      const students = data.students || [];

      const totalEl = document.getElementById('totalCount');
      const activeEl = document.getElementById('activeCount');
      const otherEl = document.getElementById('otherCount');

      if (totalEl) totalEl.textContent = data.total || 0;
      const active = students.filter((s) => s.enrollmentStatus === 'Active').length;
      if (activeEl) activeEl.textContent = active;
      if (otherEl) otherEl.textContent = students.length - active;

      adminTableBody.innerHTML = '';

      if (students.length === 0) {
        adminTableBody.innerHTML = '<tr><td colspan="6">No student applications found.</td></tr>';
        return;
      }

      students.forEach((student) => {
        const row = document.createElement('tr');
        row.innerHTML = `
          <td><strong>${student.admissionNumber}</strong></td>
          <td>${student.fullName}</td>
          <td>${student.course}</td>
          <td>${student.email}<br><small>${student.phone || ''}</small></td>
          <td>
            <select class="status-select" data-id="${student._id}">
              <option value="Active" ${student.enrollmentStatus === 'Active' ? 'selected' : ''}>Active</option>
              <option value="Deferred" ${student.enrollmentStatus === 'Deferred' ? 'selected' : ''}>Deferred</option>
              <option value="Graduated" ${student.enrollmentStatus === 'Graduated' ? 'selected' : ''}>Graduated</option>
              <option value="Suspended" ${student.enrollmentStatus === 'Suspended' ? 'selected' : ''}>Suspended</option>
            </select>
          </td>
          <td>
            <button type="button" class="btn-delete" data-id="${student._id}">Delete</button>
          </td>
        `;
        adminTableBody.appendChild(row);
      });

      // Status Update Handlers
      document.querySelectorAll('.status-select').forEach((select) => {
        select.addEventListener('change', async (e) => {
          const id = e.target.dataset.id;
          await fetch(`${API_URL}/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ enrollmentStatus: e.target.value }),
          });
          loadAdminRecords(adminFilterInput ? adminFilterInput.value.trim() : '');
        });
      });

      // Delete Handlers
      document.querySelectorAll('.btn-delete').forEach((btn) => {
        btn.addEventListener('click', async (e) => {
          const id = e.target.dataset.id;
          if (confirm('Remove this student record permanently?')) {
            await fetch(`${API_URL}/${id}`, { method: 'DELETE' });
            loadAdminRecords(adminFilterInput ? adminFilterInput.value.trim() : '');
          }
        });
      });
    } catch (error) {
      adminTableBody.innerHTML = '<tr><td colspan="6">Error loading admin records.</td></tr>';
    }
  }

  if (adminFilterInput) {
    adminFilterInput.addEventListener('input', (e) => {
      loadAdminRecords(e.target.value.trim());
    });
  }
});
