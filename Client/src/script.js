const studentForm = document.querySelector('#student-form');
const formMessage = document.querySelector('#form-message');
const submitButton = document.querySelector('#submit-button');
const studentList = document.querySelector('#student-list');
const studentCount = document.querySelector('#student-count');
const searchInput = document.querySelector('#student-search');
const directorySummary = document.querySelector('#directory-summary');
const pageNumber = document.querySelector('#page-number');
const previousPageButton = document.querySelector('#previous-page');
const nextPageButton = document.querySelector('#next-page');
const statusIndicator = document.querySelector('#status-indicator');
const systemStatus = document.querySelector('#system-status');

const pageSize = 10;
let currentPage = 1;
let totalPages = 1;
let searchTimer;

async function requestJson(url, options) {
  const response = await fetch(url, options);
  const payload = await response.json().catch(() => ({}));

  if (response.status === 401) {
    window.location.assign('/login');
    throw new Error('Authentication required.');
  }
  if (!response.ok) {
    throw new Error(payload.message || `Request failed (${response.status})`);
  }

  return payload;
}

function showFormMessage(message, type) {
  formMessage.textContent = message;
  formMessage.className = `form-message ${type}`;
  formMessage.hidden = false;
}

function renderStudents(students) {
  studentList.replaceChildren();

  if (students.length === 0) {
    const row = document.createElement('tr');
    const cell = document.createElement('td');
    cell.colSpan = 4;
    cell.className = 'table-message';
    cell.textContent = searchInput.value.trim()
      ? 'No students match your search.'
      : 'No student records yet. Register the first student to get started.';
    row.append(cell);
    studentList.append(row);
    return;
  }

  for (const student of students) {
    const row = document.createElement('tr');
    const studentCell = document.createElement('td');
    const identity = document.createElement('div');
    const name = document.createElement('strong');
    const admissionCell = document.createElement('td');
    const courseCell = document.createElement('td');
    const statusCell = document.createElement('td');
    const status = document.createElement('span');

    identity.className = 'student-identity';
    name.textContent = student.fullName;
    identity.append(name);
    studentCell.append(identity);
    admissionCell.textContent = student.admissionNumber;
    courseCell.textContent = student.course;
    status.className = 'student-status';
    status.textContent = student.enrollmentStatus || 'Active';
    statusCell.append(status);
    row.append(studentCell, admissionCell, courseCell, statusCell);
    studentList.append(row);
  }
}

async function loadStudents() {
  studentList.innerHTML = '<tr><td class="table-message" colspan="4">Loading student records…</td></tr>';
  const params = new URLSearchParams({
    page: String(currentPage),
    limit: String(pageSize),
    search: searchInput.value.trim(),
  });

  try {
    const result = await requestJson(`/api/students?${params}`);
    renderStudents(result.students);
    studentCount.textContent = String(result.total);
    totalPages = Math.max(result.pages, 1);
    pageNumber.textContent = `Page ${result.page} of ${totalPages}`;
    directorySummary.textContent = result.total === 1
      ? '1 student record'
      : `${result.total} student records`;
    previousPageButton.disabled = result.page <= 1;
    nextPageButton.disabled = result.page >= totalPages;
  } catch (error) {
    renderStudents([]);
    studentList.querySelector('.table-message').textContent = error.message;
    studentCount.textContent = '—';
    directorySummary.textContent = 'Unable to load student records.';
  }
}

async function checkSystemStatus() {
  try {
    const response = await fetch('/api/health');
    if (response.status === 401) {
      window.location.assign('/login');
      return;
    }
    if (response.status === 403) {
      systemStatus.textContent = 'Registrar access required';
      return;
    }
    const result = await response.json();
    statusIndicator.classList.toggle('is-online', result.database === 'connected');
    systemStatus.textContent = result.database === 'connected'
      ? 'Database connected'
      : 'Portal online · database unavailable';
  } catch {
    statusIndicator.classList.remove('is-online');
    systemStatus.textContent = 'Portal connection unavailable';
  }
}

studentForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  formMessage.hidden = true;
  submitButton.disabled = true;

  const formData = new FormData(studentForm);
  const student = Object.fromEntries(formData.entries());

  try {
    await requestJson('/api/students', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(student),
    });
    studentForm.reset();
    currentPage = 1;
    showFormMessage('Student registered successfully.', 'success');
    await loadStudents();
    await checkSystemStatus();
  } catch (error) {
    showFormMessage(error.message, 'error');
  } finally {
    submitButton.disabled = false;
  }
});

searchInput.addEventListener('input', () => {
  window.clearTimeout(searchTimer);
  searchTimer = window.setTimeout(() => {
    currentPage = 1;
    loadStudents();
  }, 250);
});

previousPageButton.addEventListener('click', () => {
  if (currentPage > 1) {
    currentPage -= 1;
    loadStudents();
  }
});

nextPageButton.addEventListener('click', () => {
  if (currentPage < totalPages) {
    currentPage += 1;
    loadStudents();
  }
});

loadStudents();
checkSystemStatus();