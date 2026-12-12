console.log('script.js loaded');

const subdomain = 'rias-college-portal';
const domain = 'onrender.com';
const route = '/api/students';
const API_URL = 'https://' + subdomain + '.' + domain + route;


const ADMIN_PASSCODE = 'rias_admin_2024';

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

document.addEventListener('DOMContentLoaded', () => {
  const showDashboardBtn = document.getElementById('showDashboardBtn');
  const showAdminBtn = document.getElementById('showAdminBtn');
  const dashboardView = document.getElementById('dashboardView');
  const adminView = document.getElementById('adminView');

  const studentForm = document.getElementById('studentForm');
  const statusMessage = document.getElementById('statusMessage');
  const submitButton = document.getElementById('submitBtn');

  const adminLoginCard = document.getElementById('adminLoginCard');
  const adminLoginForm = document.getElementById('adminLoginForm');
  const loginError = document.getElementById('loginError');
  const adminControls = document.getElementById('adminControls');
  const logoutAdminBtn = document.getElementById('logoutAdminBtn');
  const adminTableBody = document.getElementById('adminTableBody');
  const adminFilterInput = document.getElementById('adminFilterInput');

  showDashboardBtn.addEventListener('click', () => {
    dashboardView.classList.remove('hidden');
    adminView.classList.add('hidden');
    showDashboardBtn.classList.add('active');
    showAdminBtn.classList.remove('active');
  });

  showAdminBtn.addEventListener('click', () => {
    dashboardView.classList.add('hidden');
    adminView.classList.remove('hidden');
    showAdminBtn.classList.add('active');
    showDashboardBtn.classList.remove('active');

    if (sessionStorage.getItem('riasAdminAuth') === 'true') {
      unlockAdminPanel();
    }
  });

  adminLoginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const entered = document.getElementById('adminPasscode').value;
    if (entered === ADMIN_PASSCODE) {
      sessionStorage.setItem('riasAdminAuth', 'true');
      loginError.textContent = '';
      adminLoginForm.reset();
      unlockAdminPanel();
    } else {
      loginError.textContent = 'Incorrect passcode. Try again.';
    }
  });

  logoutAdminBtn.addEventListener('click', () => {
    sessionStorage.removeItem('riasAdminAuth');
    adminControls.classList.add('hidden');
    adminLoginCard.classList.remove('hidden');
  });

  function unlockAdminPanel() {
    adminLoginCard.classList.add('hidden');
    adminControls.classList.remove('hidden');
    loadAdminRecords(adminFilterInput.value.trim());
  }

  studentForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    statusMessage.textContent = 'Submitting application...';
    submitButton.disabled = true;

    try {
      const payload = {
        fullName: document.getElementById('fullName').value.trim(),
        email: document.getElementById('email').value.trim(),
        course: document.getElementById('course').value,
        phone: document.getElementById('phone').value.trim(),
      };

      const response = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(result.message || `Application failed (server returned ${response.status}).`);
      }

      if (!result.admissionNumber) {
        throw new Error('The server did not return an admission number. Please contact admissions.');
      }

      statusMessage.textContent = `Application submitted! Your admission number is ${result.admissionNumber}.`;
      studentForm.reset();
    } catch (error) {
      statusMessage.textContent = `Error: ${error.message}`;
    } finally {
      submitButton.disabled = false;
    }
  });

  async function loadAdminRecords(filter = '') {
    try {
      const url = filter ? `${API_URL}?search=${encodeURIComponent(filter)}` : API_URL;
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Server returned ${response.status}`);
      }
      const data = await response.json();
      const students = data.students || [];

      document.getElementById('totalCount').textContent = data.total || 0;
      const active = students.filter((s) => s.enrollmentStatus === 'Active').length;
      document.getElementById('activeCount').textContent = active;
      const otherCount = document.getElementById('otherCount');
      if (otherCount) {
        otherCount.textContent = students.length - active;
      }

      adminTableBody.innerHTML = '';

      if (students.length === 0) {
        adminTableBody.innerHTML = '<tr><td colspan="6">No student applications found.</td></tr>';
        return;
      }

      students.forEach((student) => {
        const id = escapeHtml(student._id);
        const status = student.enrollmentStatus || 'Active';
        const row = document.createElement('tr');
        row.innerHTML = `
          <td>${escapeHtml(student.admissionNumber)}</td>
          <td>${escapeHtml(student.fullName)}</td>
          <td>${escapeHtml(student.course)}</td>
          <td>${escapeHtml(student.email)}<br><small>${escapeHtml(student.phone || '')}</small></td>
          <td>
            <select class="status-select" data-id="${id}">
              <option value="Active" ${status === 'Active' ? 'selected' : ''}>Active</option>
              <option value="Deferred" ${status === 'Deferred' ? 'selected' : ''}>Deferred</option>
              <option value="Graduated" ${status === 'Graduated' ? 'selected' : ''}>Graduated</option>
              <option value="Suspended" ${status === 'Suspended' ? 'selected' : ''}>Suspended</option>
            </select>
          </td>
          <td>
            <button type="button" class="btn-delete" data-id="${id}">Delete</button>
          </td>
        `;
        adminTableBody.appendChild(row);
      });

      document.querySelectorAll('.status-select').forEach((select) => {
        select.addEventListener('change', async (e) => {
          try {
            const response = await fetch(`${API_URL}/${encodeURIComponent(e.target.dataset.id)}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ enrollmentStatus: e.target.value }),
            });
            if (!response.ok) {
              const result = await response.json().catch(() => ({}));
              throw new Error(result.message || 'Could not update student status.');
            }
            loadAdminRecords(adminFilterInput.value.trim());
          } catch (error) {
            alert(error.message);
            loadAdminRecords(adminFilterInput.value.trim());
          }
        });
      });

      document.querySelectorAll('.btn-delete').forEach((btn) => {
        btn.addEventListener('click', async (e) => {
          if (confirm('Remove this student record permanently?')) {
            try {
              const response = await fetch(`${API_URL}/${encodeURIComponent(e.target.dataset.id)}`, {
                method: 'DELETE',
              });
              if (!response.ok) {
                const result = await response.json().catch(() => ({}));
                throw new Error(result.message || 'Could not delete student record.');
              }
              loadAdminRecords(adminFilterInput.value.trim());
            } catch (error) {
              alert(error.message);
            }
          }
        });
      });
    } catch {
      adminTableBody.innerHTML = '<tr><td colspan="6">Error loading admin records.</td></tr>';
    }
  }

  adminFilterInput.addEventListener('input', (e) => {
    loadAdminRecords(e.target.value.trim());
  });
});
