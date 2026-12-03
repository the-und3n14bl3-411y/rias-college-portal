const API_URL = 'https://localhost:5000/api/students';

const studentForm = document.getElementById('studentForm');
const statusMessage = document.getElementById('statusMessage');
const studentsTableBody = document.getElementById('studentsTableBody');
const searchInput = document.getElementById('searchInput');
let currentLoadController;

function setStatus(message) {
  if (statusMessage) statusMessage.textContent = message;
}

// 1. Fetch and display student from MongoDB
async function loadStudents(searchQuery = '') {
  if (!studentsTableBody) return;

  if (currentLoadController) currentLoadController.abort();
  const controller = new AbortController();
  currentLoadController = controller;

  try {
    const url = searchQuery
      ? `${API_URL}?search=${encodeURIComponent(searchQuery)}`
      : API_URL;

    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new Error(`Request failed (${response.status}).`);

    const data = await response.json();
    if (!data || !Array.isArray(data.students)) {
      throw new Error('Invalid student records response.');
    }

    studentsTableBody.innerHTML = '';

    if (!data.students || data.students.length === 0){
        studentsTableBody.innerHTML = '<tr><td> colspan="6">No student records found.</td></tr>';
        return;
    }

    data.students.forEach((student) => {
      const row = document.createElement('tr');
      row.innerHTML = `
        <td>${student.admissionNumber}</td>
        <td>${student.fullName}</td>
        <td>${student.course}</td>
        <td>${student.email}</td>
        <td>${student.phone || '-'}</td>
        <td>${student.enrollmentStatus}</td>
      `;
       studentsTableBody.appendChild(row); 
    });
  } catch (error) {
    if (error.name === 'AbortError') return;
    setStatus('Could not load student records. Please try again.');
  }
}

// 2. Handle new student application submission
studentForm.addEventListener('submit', async (e) =>{
  e.preventDefault();
  statusMessage.textContent = 'Submitting application...';

  const payload = {
    fullName: document.getElementById('fullName')?.value.trim() || '',
    admissionNumber: document.getElementById('admissionNumber')?.value.trim() || '',
    email: document.getElementById('email')?.value.trim() || '',
    course: document.getElementById('course')?.value.trim() || '',
    phone: document.getElementById('phone')?.value.trim() || '',
  };

  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    let result = {};
    try {
      result = await response.json();
    } catch (error) {
      if (response.ok) throw error;
    }

    if (response.ok) {
      setStatus(`Application saved for ${result.fullName || payload.fullName} (${result.admissionNumber || payload.admissionNumber})`);
      studentForm.reset();
      loadStudents(); // Refresh the table immediately
    } else {
      setStatus(`Error: ${result.message || 'Could not save application.'}`);
    }
  } catch (error) {
    setStatus('Could not submit application. Please try again.');
  }
});

// 3. Live search filter
if (searchInput) searchInput.addEventListener('input', (e) => {
  loadStudents(e.target.value.trim());
});

// Load students as soon as the page opens
loadStudents();
