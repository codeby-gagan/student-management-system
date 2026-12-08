
const API_URL = "/api/students/";
let currentPage = 1;
let editingStudentId = null;

// Get CSRF token from browser cookie
function getCookie(name) {
    let cookieValue = null;

    if (document.cookie) {
        const cookies = document.cookie.split(';');

        for (let cookie of cookies) {
            cookie = cookie.trim();

            if (cookie.startsWith(name + '=')) {
                cookieValue = decodeURIComponent(
                    cookie.substring(name.length + 1)
                );
                break;
            }
        }
    }

    return cookieValue;
}


// Get all students
async function loadStudents() {

    const searchTerm = document.getElementById("searchInput").value;
    const selectedCourse = document.getElementById("courseFilter").value;

    const response = await fetch(
        `${API_URL}?search=${encodeURIComponent(searchTerm)}&course=${encodeURIComponent(selectedCourse)}&page=${currentPage}`
    );

    if (!response.ok) {
        throw new Error("Unable to load students");
    }

    const data = await response.json();

    // Handle paginated API response
    const students = data.results || data;

    document.getElementById("pageInfo").textContent =
        `Page ${currentPage}`;

    document.getElementById("prevPage").disabled = !data.previous;
    document.getElementById("nextPage").disabled = !data.next;

    const table = document.getElementById("studentTable");

    // Display total student count
    document.getElementById("totalStudents").textContent =
        data.count ?? students.length;

    table.innerHTML = "";

    if (students.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="6">No students found.</td>
            </tr>
        `;
        return;
    }

    students.forEach(student => {

        const row = document.createElement("tr");

        const values = [
            student.id,
            student.name,
            student.email,
            student.age,
            student.course
        ];

        values.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        const actionCell = document.createElement("td");
        const editButton = document.createElement("button");

        editButton.textContent = "Edit";
        editButton.className = "edit-btn";

        editButton.addEventListener("click", () => {
            editStudent(student);
        });

        actionCell.appendChild(editButton);
        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";
        deleteButton.className = "delete-btn";

        const viewButton = document.createElement("button");

        viewButton.textContent = "View";
        viewButton.className = "view-btn";

        viewButton.addEventListener("click", () => {
            viewStudent(student);
        });

        actionCell.appendChild(viewButton);

        deleteButton.addEventListener("click", () => {
            deleteStudent(student.id);
        });

        actionCell.appendChild(deleteButton);
        row.appendChild(actionCell);

        table.appendChild(row);

    });
}


// Add or Update student
document.getElementById("studentForm")
    .addEventListener("submit", async function (event) {

        event.preventDefault();

        const student = {
            name: document.getElementById("name").value,
            email: document.getElementById("email").value,
            age: Number(document.getElementById("age").value),
            course: document.getElementById("course").value
        };

        const isEditing = editingStudentId !== null;

        const url = isEditing
            ? `${API_URL}${editingStudentId}/`
            : API_URL;

        try {

            const response = await fetch(url, {

                method: isEditing ? "PATCH" : "POST",

                headers: {
                    "Content-Type": "application/json",
                    "X-CSRFToken": getCookie("csrftoken")
                },

                body: JSON.stringify(student)
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(JSON.stringify(error));
            }

            showMessage(
                isEditing ? "Student updated successfully!" : "Student added successfully!",
                "success"
            );

            this.reset();

            editingStudentId = null;
            document.getElementById("cancelEdit").hidden = true;
            document.querySelector(
                '#studentForm button[type="submit"]'
            ).textContent = "Add Student";

            await loadStudents();

        } catch (error) {
            showMessage("Error: " + error.message, "error");
        }

    });

// Edit student
function editStudent(student) {

    editingStudentId = student.id;

    document.getElementById("name").value = student.name;
    document.getElementById("email").value = student.email;
    document.getElementById("age").value = student.age;
    document.getElementById("course").value = student.course;

    const submitButton = document.querySelector(
        '#studentForm button[type="submit"]'
    );

    submitButton.textContent = "Update Student";
    const cancelButton = document.getElementById("cancelEdit");
    cancelButton.hidden = false;
    document.getElementById("studentForm").scrollIntoView({
        behavior: "smooth"
    });
}

// Delete student
async function deleteStudent(id) {

    const confirmDelete = confirm(
        "Are you sure you want to delete this student?"
    );

    if (!confirmDelete) return;

    try {

        const response = await fetch(`${API_URL}${id}/`, {
            method: "DELETE",

            headers: {
                "X-CSRFToken": getCookie("csrftoken")
            }
        });

        if (!response.ok) {
            throw new Error("Unable to delete student");
        }

        showMessage("Student deleted successfully!", "success");
        await loadStudents();

    } catch (error) {
        alert(error.message);
    }
}


// Load students when page opens
loadStudents().catch(error => {

    document.getElementById("studentTable").innerHTML =
        `<tr><td colspan="6">${error.message}</td></tr>`;

    console.error(error);
});

document.getElementById("cancelEdit")
    .addEventListener("click", function () {

        document.getElementById("studentForm").reset();

        editingStudentId = null;

        document.querySelector(
            '#studentForm button[type="submit"]'
        ).textContent = "Add Student";

        this.hidden = true;
    });

document.getElementById("searchInput")
    .addEventListener("input", function () {
        currentPage = 1;
        loadStudents();
    });

document.getElementById("courseFilter")
    .addEventListener("change", function () {
        currentPage = 1;
        loadStudents();
    });

document.getElementById("nextPage")
    .addEventListener("click", function () {
        currentPage++;
        loadStudents();
    });

document.getElementById("prevPage")
    .addEventListener("click", function () {
        if (currentPage > 1) {
            currentPage--;
            loadStudents();
        }
    });

function showMessage(message, type) {

    const messageBox = document.getElementById("messageBox");

    messageBox.textContent = message;
    messageBox.className = `message-box ${type}`;
    messageBox.hidden = false;

    setTimeout(() => {
        messageBox.hidden = true;
    }, 3000);
}

function viewStudent(student) {

    const details = document.getElementById("studentDetails");

    details.innerHTML = `
        <p><strong>Student ID:</strong> ${student.id}</p>
        <p><strong>Name:</strong> ${student.name}</p>
        <p><strong>Email:</strong> ${student.email}</p>
        <p><strong>Age:</strong> ${student.age}</p>
        <p><strong>Course:</strong> ${student.course}</p>
    `;

    document.getElementById("studentModal").hidden = false;
}

document.getElementById("closeModal")
.addEventListener("click", function() {
    document.getElementById("studentModal").hidden = true;
});

document.getElementById("csvImportForm")
.addEventListener("submit", async function(event) {

    event.preventDefault();

    const fileInput = document.getElementById("csvFile");

    if (!fileInput.files.length) {
        showMessage("Please select a CSV file.", "error");
        return;
    }

    const formData = new FormData();
    formData.append("file", fileInput.files[0]);

    try {
        const response = await fetch("/api/import/", {
            method: "POST",
            headers: {
                "X-CSRFToken": getCookie("csrftoken")
            },
            body: formData
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Import failed");
        }

        showMessage(
            `${data.imported} students imported. ${data.failed} failed.`,
            data.failed ? "error" : "success"
        );

        console.log("Import report:", data);

        fileInput.value = "";
        currentPage = 1;

        await loadStudents();

    } catch (error) {
        showMessage(error.message, "error");
    }
});