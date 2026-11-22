const name=document.getElementById('name');
const employeeCode=document.getElementById('employeeCode');
const country=document.getElementById('country');
const salary=document.getElementById('salary');
const empployeelist=document.getElementById('empployeelist').querySelector('tbody');
const form=document.querySelector('form');

let selectedRow=null;

form.addEventListener('submit',(event)=>{
    event.preventDefault();
    onFormSubmit();
});

const onFormSubmit=()=>{
    if(!name.value.trim() || !employeeCode.value.trim() || !country.value.trim() || !salary.value.trim()){
        alert('Please fill in all fields');
        return;
    }

    const formData=readFormData();

    if(selectedRow===null){
        insertNewRecord(formData);
    }else{
        updateRecord(formData);
    }
    resetForm();
}; 

const readFormData=()=>{
    return {
        name:name.value.trim(),
        employeeCode:employeeCode.value.trim(),
        country:country.value.trim(),
        salary:salary.value.trim(),
    };
};

const insertData = (data) => {
    const rowRow = empployeelist.insertRow();

    let cell1 = newRow.insertCell(0);
    cell1.innerHTML = data.name;

    let cell2 = newRow.insertCell(1);
    cell2.innerHTML = data.employeeCode; 

    let cell3 = newRow.insertCell(2);
    cell3.innerHTML = data.country;

    let cell4 = newRow.insertCell(3);
    cell4.innerHTML = data.salary;

    let cell5 = newRow.insertCell(4);

    const editBtn = document.createElement('span');
    editBtn.textContent = 'Edit';
    editBtn.classList.add('edit');
    editBtn.addEventListener('click', () => onEdit(rowRow));

    const deleteBtn = document.createElement('span');
    deleteBtn.textContent = 'Delete';
    deleteBtn.classList.add('delete');
    deleteBtn.addEventListener('click', () => onDelete(rowRow));

    cell5.appendChild(editBtn);
    cell5.appendChild(deleteBtn);
};


const resetForm=()=>{
    name.value='';
    employeeCode.value='';
    country.value='';
    salary.value='';
    selectedRow=null;  
};

const onEdit=(td)=>{
    selectedRow=td;
    name.value=selectedRow.cells[0].textContent;
    employeeCode.value=selectedRow.cells[1].textContent;
    country.value=selectedRow.cells[2].textContent;
    salary.value=selectedRow.cells[3].textContent;

};

const updateData=(formData)=>{
    selectedRow.cells[0].textContent=formData.name;
    selectedRow.cells[1].textContent=formData.employeeCode;
    selectedRow.cells[2].textContent=formData.country;
    selectedRow.cells[3].textContent=formData.salary;
    selectedRow=null;   
}

const onDelete=(row)=>{
    if(confirm('Are you sure you want to delete this record?')){
        row.remove();
        resetForm();
    }
};
