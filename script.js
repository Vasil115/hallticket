/* ==========================================================================
   LOCALSTORAGE INITIALIZATION UTILITIES
   ========================================================================== */
function getStudentsFromStorage() {
    const rawData = localStorage.getItem('students');
    return rawData ? JSON.parse(rawData) : [];
}

function writeStudentsToStorage(arrayData) {
    localStorage.setItem('students', JSON.stringify(arrayData));
}

// Stores the base64 string of the uploaded hall ticket image
let globalTicketBase64 = "";

/* ==========================================================================
   ASYNCHRONOUS IMAGE READING (FILE -> BASE64)
   ========================================================================== */
function previewImage(fileInput, previewId) {
    const previewElement = document.getElementById(previewId);
    const placeholderElement = document.getElementById('ticket-placeholder');
    const file = fileInput.files[0];

    if (file) {
        const reader = new FileReader();
        reader.onload = function(e) {
            const base64Result = e.target.result;
            previewElement.src = base64Result;
            previewElement.style.display = 'block';
            if(placeholderElement) placeholderElement.style.display = 'none';

            // Store encoded image string locally
            globalTicketBase64 = base64Result;
        };
        reader.readAsDataURL(file);
    }
}

/* ==========================================================================
   PORTAL LOGINS & ACCESS SYSTEM
   ========================================================================== */
function adminLogin() {
    const userInput = document.getElementById('admin-user').value.trim();
    const passInput = document.getElementById('admin-pass').value;
    const errorBox = document.getElementById('admin-error');

    if (userInput === 'admin' && passInput === 'admin123') {
        errorBox.style.display = 'none';
        localStorage.setItem('adminSession', 'active');
        window.location.href = 'admin-dashboard.html';
    } else {
        errorBox.textContent = 'Invalid Username or Password';
        errorBox.style.display = 'block';
    }
}

function studentLogin() {
    const enrollmentInput = document.getElementById('enrollment-no').value.trim();
    const dobInput = document.getElementById('Password').value;
    const errorBox = document.getElementById('error-message');

    const dataset = getStudentsFromStorage();
    const matchedStudent = dataset.find(s => s.enrollment === enrollmentInput && s.dob === dobInput);

    if (matchedStudent) {
        errorBox.style.display = 'none';
        localStorage.setItem('studentSession', JSON.stringify(matchedStudent));
        window.location.href = 'hallticket.html';
    } else {
        errorBox.textContent = 'Invalid Enrollment Number or Password';
        errorBox.style.display = 'block';
    }
}

function logout(role) {
    if (role === 'admin') {
        localStorage.removeItem('adminSession');
        window.location.href = 'admin-login.html';
    } else {
        localStorage.removeItem('studentSession');
        window.location.href = 'index.html';
    }
}

/* ==========================================================================
   ADMIN MANAGEMENT OPERATIONS (CRUD)
   ========================================================================== */
function renderTable(filterRecords = null) {
    const tbody = document.getElementById('student-table-body');
    if(!tbody) return; 

    tbody.innerHTML = '';
    const activeList = filterRecords ? filterRecords : getStudentsFromStorage();

    if(activeList.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; color:#999;">No student records found.</td></tr>`;
        return;
    }

    activeList.forEach(student => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td><strong>${student.enrollment}</strong></td>
            <td>${student.name}</td>
            <td>${student.dob}</td>
            <td>
                <button onclick="loadRecordForEdit('${student.enrollment}')" class="btn btn-primary" style="padding:4px 10px; font-size:0.8rem;">Edit</button>
            </td>
            <td>
                <button onclick="directDelete('${student.enrollment}')" class="btn btn-danger" style="padding:4px 10px; font-size:0.8rem;">Delete</button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

function saveStudent() {
    const enrollment = document.getElementById('student-enrollment').value.trim();
    const name = document.getElementById('student-name').value.trim();
    const dob = document.getElementById('student-dob').value;

    if(!enrollment || !name || !dob) {
        alert('Please complete all standard details.');
        return;
    }
    if(!globalTicketBase64) {
        alert('Please upload a Hall Ticket Image.');
        return;
    }

    let records = getStudentsFromStorage();
    
    if(records.some(s => s.enrollment === enrollment)) {
        alert('A student record with this Enrollment Number already exists!');
        return;
    }

    const newStudent = {
        enrollment,
        name,
        dob,
        hallticket: globalTicketBase64
    };

    records.push(newStudent);
    writeStudentsToStorage(records);
    
    alert('Student and Hall Ticket record saved successfully.');
    clearForm();
    renderTable();
}

function loadRecordForEdit(enrollmentKey) {
    const records = getStudentsFromStorage();
    const target = records.find(s => s.enrollment === enrollmentKey);

    if(!target) return;

    document.getElementById('student-enrollment').value = target.enrollment;
    document.getElementById('student-name').value = target.name;
    document.getElementById('student-dob').value = target.dob;

    if (target.hallticket) {
        document.getElementById('ticket-preview').src = target.hallticket;
        document.getElementById('ticket-preview').style.display = 'block';
        document.getElementById('ticket-placeholder').style.display = 'none';
        globalTicketBase64 = target.hallticket;
    } else {
        resetImagePlaceholder();
    }

    document.getElementById('form-title').textContent = "Modify Student Profile: " + target.enrollment;
    document.getElementById('is-editing').value = "true";
    document.getElementById('old-enrollment').value = target.enrollment;

    document.getElementById('btn-save').disabled = true;
    document.getElementById('btn-update').disabled = false;
    document.getElementById('btn-delete').disabled = false;
}

function updateStudent() {
    const oldKey = document.getElementById('old-enrollment').value;
    const enrollment = document.getElementById('student-enrollment').value.trim();
    const name = document.getElementById('student-name').value.trim();
    const dob = document.getElementById('student-dob').value;

    if(!enrollment || !name || !dob || !globalTicketBase64) {
        alert('All fields including the Hall Ticket Image are required.');
        return;
    }

    let records = getStudentsFromStorage();
    const index = records.findIndex(s => s.enrollment === oldKey);

    if(index === -1) return;

    if(enrollment !== oldKey && records.some(s => s.enrollment === enrollment)) {
        alert('The new enrollment number conflicts with an existing student record.');
        return;
    }

    records[index] = {
        enrollment,
        name,
        dob,
        hallticket: globalTicketBase64
    };

    writeStudentsToStorage(records);
    alert('Student record updated successfully.');
    clearForm();
    renderTable();
}

function deleteStudent() {
    const targetKey = document.getElementById('old-enrollment').value;
    if(!targetKey) return;
    executeDeleteOperation(targetKey);
}

function directDelete(enrollmentKey) {
    executeDeleteOperation(enrollmentKey);
}

function executeDeleteOperation(enrollmentKey) {
    if(confirm(`Are you sure you want to permanently delete student ${enrollmentKey}?`)) {
        let records = getStudentsFromStorage();
        records = records.filter(s => s.enrollment !== enrollmentKey);
        writeStudentsToStorage(records);
        
        alert('Record removed successfully.');
        clearForm();
        renderTable();
    }
}

function searchStudent() {
    const query = document.getElementById('search-input').value.toLowerCase().trim();
    const records = getStudentsFromStorage();
    
    const executionMatches = records.filter(student => 
        student.enrollment.toLowerCase().includes(query) || 
        student.name.toLowerCase().includes(query)
    );
    
    renderTable(executionMatches);
}

function clearForm() {
    document.getElementById('student-data-form').reset();
    resetImagePlaceholder();

    globalTicketBase64 = "";

    document.getElementById('form-title').textContent = "Add New Student Record";
    document.getElementById('is-editing').value = "false";
    document.getElementById('old-enrollment').value = "";

    document.getElementById('btn-save').disabled = false;
    document.getElementById('btn-update').disabled = true;
    document.getElementById('btn-delete').disabled = true;
}

function resetImagePlaceholder() {
    const img = document.getElementById('ticket-preview');
    const ph = document.getElementById('ticket-placeholder');
    if(img) { img.src = ""; img.style.display = 'none'; }
    if(ph) { ph.style.display = 'block'; }
}

/* ==========================================================================
   HALL TICKET HYDRATION & PDF GENERATION ENGINE
   ========================================================================== */
function hydrateHallTicketData() {
    const activeSessionData = localStorage.getItem('studentSession');
    if(!activeSessionData) return;

    const studentObj = JSON.parse(activeSessionData);
    const ticketTarget = document.getElementById('display-ticket-attachment');
    
    if(studentObj.hallticket) {
        ticketTarget.src = studentObj.hallticket;
    } else {
        ticketTarget.alt = "No image file attached by administration portal.";
    }
}

function downloadPDF() {
    const element = document.getElementById('hall-ticket-print-area');
    const activeSessionData = localStorage.getItem('studentSession');
    let filenameString = "HallTicket.pdf";

    if(activeSessionData) {
        const studentObj = JSON.parse(activeSessionData);
        filenameString = `HallTicket_${studentObj.enrollment}.pdf`;
    }

    const opt = {
        margin:       0,
        filename:     filenameString,
        image:        { type: 'jpeg', quality: 1.0 }, // Preserves full canvas image quality
        html2canvas:  { scale: 2, useCORS: true, logging: false },
        jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };

    html2pdf().set(opt).from(element).save();
}
