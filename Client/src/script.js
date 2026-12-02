const API_URL = 'https://localhost:5000/api/students';

const studentForm = document.getElementById('studentForm');
const statusMessage = document.getElementById('statusMessage');
const studentsTableBody = document.getElementById('studentsTableBody');
const searchInput = document.getElementById('searchInput');

// 1. Fetch and display student from MongoDB
async function loadStudents(searchQuery = '') {
  try {
    const url = searchQuery
      ? '${API_URL}?search=${encodeURLComponent(searchQuery)}'
      : API_URL;

    const response = await fetch(url);
    const data = await response.json();

    studentsTableBody.innerHTML = '';

    if (!data.students || data.students.length === 0){
        studentsTableBody.innerHTML = '<tr><td> colspan="6">No student records found.</td></tr>';
        return;
    }

    data.students.forEach((student) => {
      const row = document.createElement('tr');
      row.innerHTML = '
        <td>${student.admissionNumber}</td>
        <td>${student.fullName}</td>
        <td>${student.course}</td>
        <td>${student.email}</td>
        <td>${student.phone || '-'}</td>
        <td>${student.enrollmentStatus}</td>
      ';
       studentsTableBody.appendChild(row); 
    });
  }
}

// 2. Handle new student application submission
studentForm.addEventListener('submit', async (e) =>{
  e.preventDefault();
  statusMessage.textContent = 'Submitting application...';

  const payload = {
    fullname:document.getElementById('');
  }
})
