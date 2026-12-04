S
const API_URL = "https://api.freeprojectapi.com/api/EmployeeApp";
 

const form = document.getElementById("employeeForm");
const formTitle = document.getElementById("formTitle");
const saveButton = document.getElementById("saveButton");
const cancelButton = document.getElementById("cancelButton");
const tableBody = document.getElementById("employeeTableBody");
const employeeCount = document.getElementById("employeeCount");
 
const employeeIdInput = document.getElementById("employeeId");
const fullNameInput = document.getElementById("fullName");
const emailInput = document.getElementById("email");
const phoneInput = document.getElementById("phone");
const genderInput = document.getElementById("gender");
const departmentSelect = document.getElementById("departmentId");
const designationSelect = document.getElementById("designationId");
const employeeTypeInput = document.getElementById("employeeType");
const dateInput = document.getElementById("dateOfJoining");
const salaryInput = document.getElementById("salary");
 

// Calls the API. Throws an error if the server says something went wrong.
async function callApi(url, options) {
  const response = await fetch(url, options);

  if (!response.ok) {
    throw new Error("Request failed (status " + response.status + ")");
  }

  const text = await response.text(); // some responses are empty
  if (text === "") {
    return null;
  }
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

// Makes text safe to put inside HTML
function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// "2024-05-10T00:00:00" -> "2024-05-10"
function onlyDate(value) {
  return value ? value.split("T")[0] : "";
}

// ---------- Departments & Designations ----------

async function loadDepartments() {
  try {
    const departments = await callApi(API_URL + "/GetDepartments");

    let html = '<option value="">-- Select Department --</option>';
    for (const dept of departments) {
      html += `<option value="${dept.departmentId}">${escapeHtml(dept.departmentName)}</option>`;
    }
    departmentSelect.innerHTML = html;
  } catch (error) {
    alert("Could not load departments. " + error.message);
  }
}

// selectedId is optional. We use it when editing an employee.
async function loadDesignations(departmentId, selectedId) {
  if (!departmentId) {
    designationSelect.innerHTML = '<option value="">-- Select Department First --</option>';
    return;
  }

  try {
    const designations = await callApi(API_URL + "/GetDesignationsByDeptId?deptId=" + departmentId);

    let html = '<option value="">-- Select Designation --</option>';
    for (const item of designations) {
      html += `<option value="${item.designationId}">${escapeHtml(item.designationName)}</option>`;
    }
    designationSelect.innerHTML = html;

    if (selectedId) {
      designationSelect.value = selectedId;
    }
  } catch (error) {
    alert("Could not load designations. " + error.message);
  }
}

// When the department changes, load its designations
departmentSelect.addEventListener("change", function () {
  loadDesignations(departmentSelect.value);
});


async function loadEmployees() {
  try {
    const employees = await callApi(API_URL + "/GetEmployees");

    let html = "";
    for (const emp of employees) {
      html += `
        <tr>
          <td class="p-3">${emp.employeeId}</td>
          <td class="p-3 font-medium">${escapeHtml(emp.fullName)}</td>
          <td class="p-3">${escapeHtml(emp.email)}</td>
          <td class="p-3">${escapeHtml(emp.phone)}</td>
          <td class="p-3">${escapeHtml(emp.departmentName)}</td>
          <td class="p-3">${escapeHtml(emp.designationName)}</td>
          <td class="p-3">${escapeHtml(emp.employeeType)}</td>
          <td class="p-3">${escapeHtml(onlyDate(emp.dateOfJoining))}</td>
          <td class="p-3">Rs. ${escapeHtml(emp.salary)}</td>
          <td class="p-3 text-center">
            <button data-action="edit" data-id="${emp.employeeId}"
              class="px-2 py-1 bg-amber-500 hover:bg-amber-600 text-white rounded text-xs">Edit</button>
            <button data-action="delete" data-id="${emp.employeeId}"
              class="px-2 py-1 bg-red-500 hover:bg-red-600 text-white rounded text-xs">Delete</button>
          </td>
        </tr>
      `;
    }

    if (employees.length === 0) {
      html = '<tr><td colspan="10" class="p-6 text-center text-gray-500">No employees found.</td></tr>';
    }

    tableBody.innerHTML = html;
    employeeCount.textContent = "Total: " + employees.length;
  } catch (error) {
    alert("Could not load employees. " + error.message);
  }
}

tableBody.addEventListener("click", function (event) {
  const button = event.target.closest("button");
  if (!button) return;

  const id = button.dataset.id;
  if (button.dataset.action === "edit") {
    editEmployee(id);
  } else if (button.dataset.action === "delete") {
    deleteEmployee(id);
  }
});


form.addEventListener("submit", async function (event) {
  event.preventDefault(); // stop the page from reloading

  const id = employeeIdInput.value;
  const isEditing = id !== "";

  const employee = {
    employeeId: isEditing ? Number(id) : 0,
    fullName: fullNameInput.value.trim(),
    email: emailInput.value.trim(),
    phone: phoneInput.value.trim(),
    gender: genderInput.value,
    departmentId: Number(departmentSelect.value),
    designationId: Number(designationSelect.value),
    employeeType: employeeTypeInput.value,
    dateOfJoining: dateInput.value + "T00:00:00",
    salary: Number(salaryInput.value)
  };

  try {
    if (isEditing) {
      await callApi(API_URL + "/UpdateEmployee?id=" + id, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(employee)
      });
      alert("Employee updated!");
    } else {
      await callApi(API_URL + "/CreateEmployee", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(employee)
      });
      alert("Employee added!");
    }

    resetForm();
    loadEmployees();
  } catch (error) {
    alert("Could not save the employee. " + error.message);
  }
});


async function editEmployee(id) {
  try {
    const emp = await callApi(API_URL + "/" + id);

    employeeIdInput.value = emp.employeeId;
    fullNameInput.value = emp.fullName;
    emailInput.value = emp.email;
    phoneInput.value = emp.phone;
    genderInput.value = emp.gender;
    departmentSelect.value = emp.departmentId;
    employeeTypeInput.value = emp.employeeType;
    dateInput.value = onlyDate(emp.dateOfJoining);
    salaryInput.value = emp.salary;

    // Load the designations of this department, then select the right one
    await loadDesignations(emp.departmentId, emp.designationId);

    formTitle.textContent = "Edit Employee";
    saveButton.textContent = "Update Employee";
    window.scrollTo({ top: 0, behavior: "smooth" });
  } catch (error) {
    alert("Could not load the employee. " + error.message);
  }
}


async function deleteEmployee(id) {
  if (!confirm("Are you sure you want to delete this employee?")) {
    return;
  }

  try {
    await callApi(API_URL + "/DeleteEmployee?id=" + id, { method: "DELETE" });
    alert("Employee deleted!");
    loadEmployees();
  } catch (error) {
    alert("Could not delete the employee. " + error.message);
  }
}


function resetForm() {
  form.reset();
  employeeIdInput.value = "";
  designationSelect.innerHTML = '<option value="">-- Select Department First --</option>';
  formTitle.textContent = "Add Employee";
  saveButton.textContent = "Add Employee";
}

cancelButton.addEventListener("click", resetForm);


loadDepartments();
loadEmployees();