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

// Lookups so the table can always show names, even if the API only sends ids
let departmentNames = {};      // { departmentId: "IT" }
let designationNames = {};     // { designationId: "Software Engineer" }
const designationsLoaded = {}; // { departmentId: true }


// ---------- Helpers ----------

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

// Some APIs return [ ... ], others { data: [ ... ] }. Always give back an array.
function toArray(data) {
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.data)) return data.data;
  if (data && Array.isArray(data.employees)) return data.employees;
  if (data && Array.isArray(data.result)) return data.result;
  return [];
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
  return value ? String(value).split("T")[0] : "";
}


// ---------- Departments & Designations ----------

async function loadDepartments() {
  try {
    const departments = toArray(await callApi(API_URL + "/GetDepartments"));

    let html = '<option value="">-- Select Department --</option>';
    for (const dept of departments) {
      departmentNames[dept.departmentId] = dept.departmentName;
      html += `<option value="${dept.departmentId}">${escapeHtml(dept.departmentName)}</option>`;
    }
    departmentSelect.innerHTML = html;
  } catch (error) {
    departmentSelect.innerHTML = '<option value="">-- Could not load --</option>';
    alert("Could not load departments. " + error.message);
  }
}

// Fetches the designations of one department and returns them (also remembers the names)
async function fetchDesignations(departmentId) {
  const designations = toArray(
    await callApi(API_URL + "/GetDesignationsByDeptId?deptId=" + departmentId)
  );
  for (const item of designations) {
    designationNames[item.designationId] = item.designationName;
  }
  designationsLoaded[departmentId] = true;
  return designations;
}

// selectedId is optional. We use it when editing an employee.
async function loadDesignations(departmentId, selectedId) {
  if (!departmentId) {
    designationSelect.innerHTML = '<option value="">-- Select Department First --</option>';
    return;
  }

  try {
    const designations = await fetchDesignations(departmentId);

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


// ---------- Employee table ----------

async function loadEmployees() {
  try {
    // "?t=..." stops the browser from giving us an old cached list
    const data = await callApi(API_URL + "/GetEmployees?t=" + Date.now(), { cache: "no-store" });
    const employees = toArray(data);

    // Make sure we know the designation names of every department used in the list
    const deptIds = [...new Set(employees.map(e => e.departmentId).filter(Boolean))];
    await Promise.all(
      deptIds
        .filter(id => !designationsLoaded[id])
        .map(id => fetchDesignations(id).catch(() => {}))
    );

    // Newest employee first, so a newly added employee is visible at the top
    employees.sort((a, b) => Number(b.employeeId) - Number(a.employeeId));

    let html = "";
    for (const emp of employees) {
      const deptName = emp.departmentName || departmentNames[emp.departmentId] || "";
      const desigName = emp.designationName || designationNames[emp.designationId] || "";

      html += `
        <tr>
          <td>${escapeHtml(emp.employeeId)}</td>
          <td class="font-medium">${escapeHtml(emp.fullName)}</td>
          <td>${escapeHtml(emp.email)}</td>
          <td>${escapeHtml(emp.phone)}</td>
          <td>${escapeHtml(deptName)}</td>
          <td>${escapeHtml(desigName)}</td>
          <td>${escapeHtml(emp.employeeType)}</td>
          <td>${escapeHtml(onlyDate(emp.dateOfJoining))}</td>
          <td>Rs. ${escapeHtml(emp.salary)}</td>
          <td class="text-center actions-cell">
            <button data-action="edit" data-id="${emp.employeeId}" class="btn-small btn-edit">Edit</button>
            <button data-action="delete" data-id="${emp.employeeId}" class="btn-small btn-delete">Delete</button>
          </td>
        </tr>
      `;
    }

    if (employees.length === 0) {
      html = '<tr><td colspan="10" class="empty-row">No employees found.</td></tr>';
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


// ---------- Add / Update ----------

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

  saveButton.disabled = true; // avoid double clicks

  try {
    if (isEditing) {
      await callApi(API_URL + "/UpdateEmployee?id=" + id, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(employee)
      });
    } else {
      await callApi(API_URL + "/CreateEmployee", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(employee)
      });
    }

    resetForm();
    await loadEmployees(); // refresh the table first, then tell the user
    alert(isEditing ? "Employee updated!" : "Employee added!");
  } catch (error) {
    alert("Could not save the employee. " + error.message);
  } finally {
    saveButton.disabled = false;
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
    await loadEmployees();
    alert("Employee deleted!");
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


// ---------- Start ----------
// Departments first (so we know their names), then the table
loadDepartments().then(loadEmployees);