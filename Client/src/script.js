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
    fullName: document.getElementById('fullName'), value.trim();
    admissinonNumder: document.getElementById('admissionNumder'), value.trim();
    email: document.getElementById('email'), value.trim();
    course: document.getElementById('course'), value.trim();
    phone: document.getElementById('phone'), value.trim();
  };
                             try{
                               const response = await fetch(API_URL, {
                                 method: 'POST',
                                 headers: {'content-Type' : 'application/json'},
                                 body: JSON.stringify(payload),
                               });

                               const result = await response.json();

                               if (response.ok) {
                                 statusMessage.textContent = 'Appliction saved for ${result.fullName} (${result.admissionNumber})';
                                 studentForm.rest();
                                 loadStudents(); // Refresh the table immediately
                               }else {
                                 statusMessage.textContent = 'Error: ${result}'
                               } catch (error) {
                                  statusMessage.textContent = 'Network error: Could not reach the backend server.';
                                }
                              });

// 3. Live search filter
searchInput.addEventListener('input', (e) => {
  loadStudents(e.target.value.trim());
});

// Load students as soon as the page opens
loadStudents();
