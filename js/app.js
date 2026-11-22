'use strict';

const STORAGE_KEY = 'employees';

// --- DOM references (IDs match index.html) ---
const form = document.getElementById('employeeForm');
const nameInput = document.getElementById('name');
const codeInput = document.getElementById('emp_code');
const countryInput = document.getElementById('country');
const salaryInput = document.getElementById('salary');
const tableBody = document.querySelector('#employeeList tbody');
const errorBox = document.getElementById('formError');
const submitBtn = document.getElementById('submitBtn');
const cancelBtn = document.getElementById('cancelBtn');
const formTitle = document.getElementById('formTitle');
const searchInput = document.getElementById('search');
const summary = document.getElementById('summary');
const emptyMsg = document.getElementById('emptyMsg');

// --- State ---
let employees = loadEmployees();
let editingId = null;
let sortKey = null;
let sortAsc = true;

// --- Storage ---
function loadEmployees() {
    try {
        const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
        return Array.isArray(data) ? data : [];
    } catch {
        return [];
    }
}

function saveEmployees() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(employees));
}

// --- Form ---
function readFormData() {
    return {
        name: nameInput.value.trim(),
        empCode: codeInput.value.trim(),
        country: countryInput.value.trim(),
        salary: salaryInput.value.trim(),
    };
}

function validate(data) {
    if (!data.name || !data.empCode || !data.country || !data.salary) {
        return 'Please fill in all fields.';
    }
    const salary = Number(data.salary);
    if (!Number.isFinite(salary) || salary < 0) {
        return 'Salary must be a valid positive number.';
    }
    const duplicate = employees.some(
        (e) => e.empCode.toLowerCase() === data.empCode.toLowerCase() && e.id !== editingId
    );
    if (duplicate) {
        return 'Employee code already exists.';
    }
    return '';
}

function showError(msg) {
    errorBox.textContent = msg;
}

function resetForm() {
    form.reset();
    editingId = null;
    submitBtn.value = 'Submit';
    formTitle.textContent = 'Add Employee';
    cancelBtn.hidden = true;
    showError('');
}

form.addEventListener('submit', (event) => {
    event.preventDefault();
    const data = readFormData();
    const error = validate(data);
    if (error) {
        showError(error);
        return;
    }
    const record = { ...data, salary: Number(data.salary) };

    if (editingId === null) {
        employees.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), ...record });
    } else {
        employees = employees.map((e) => (e.id === editingId ? { ...e, ...record } : e));
    }
    saveEmployees();
    resetForm();
    render();
});

cancelBtn.addEventListener('click', resetForm);

// --- Edit / Delete ---
function onEdit(id) {
    const emp = employees.find((e) => e.id === id);
    if (!emp) return;
    editingId = id;
    nameInput.value = emp.name;
    codeInput.value = emp.empCode;
    countryInput.value = emp.country;
    salaryInput.value = emp.salary;
    submitBtn.value = 'Update';
    formTitle.textContent = 'Edit Employee';
    cancelBtn.hidden = false;
    showError('');
    nameInput.focus();
}

function onDelete(id) {
    if (!confirm('Are you sure you want to delete this record?')) return;
    employees = employees.filter((e) => e.id !== id);
    saveEmployees();
    if (editingId === id) resetForm();
    render();
}

// --- Render ---
function makeCell(text) {
    const td = document.createElement('td');
    td.textContent = text; // textContent prevents XSS
    return td;
}

function getVisibleEmployees() {
    const q = searchInput.value.trim().toLowerCase();
    let list = employees.filter((e) =>
        [e.name, e.empCode, e.country].some((v) => v.toLowerCase().includes(q))
    );
    if (sortKey) {
        list = [...list].sort((a, b) => {
            const x = a[sortKey];
            const y = b[sortKey];
            const cmp = typeof x === 'number' ? x - y : String(x).localeCompare(String(y));
            return sortAsc ? cmp : -cmp;
        });
    }
    return list;
}

function render() {
    const list = getVisibleEmployees();
    tableBody.replaceChildren();

    list.forEach((emp) => {
        const tr = document.createElement('tr');
        tr.append(
            makeCell(emp.name),
            makeCell(emp.empCode),
            makeCell(emp.country),
            makeCell(emp.salary.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }))
        );

        const actions = document.createElement('td');
        const editBtn = document.createElement('span');
        editBtn.textContent = 'Edit';
        editBtn.className = 'edit';
        editBtn.addEventListener('click', () => onEdit(emp.id));

        const deleteBtn = document.createElement('span');
        deleteBtn.textContent = 'Delete';
        deleteBtn.className = 'delete';
        deleteBtn.addEventListener('click', () => onDelete(emp.id));

        actions.append(editBtn, deleteBtn);
        tr.append(actions);
        tableBody.append(tr);
    });

    const total = list.reduce((sum, e) => sum + e.salary, 0);
    summary.textContent = `${list.length} employee(s) | Total salary: ${total.toLocaleString()}`;
    emptyMsg.hidden = list.length > 0;
}

// --- Search & sort ---
searchInput.addEventListener('input', render);

document.querySelectorAll('th[data-sort]').forEach((th) => {
    th.addEventListener('click', () => {
        const key = th.dataset.sort;
        sortAsc = sortKey === key ? !sortAsc : true;
        sortKey = key;
        render();
    });
});

render();
