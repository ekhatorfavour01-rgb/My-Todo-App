// ==============================
// 1. SELECT HTML ELEMENTS
// ==============================

const searchInput = document.getElementById('searchInput');

const dueDate = document.getElementById('dueDate');

const themeBtn = document.getElementById('themeBtn');

// Get the input box where the user types a task
const taskInput = document.getElementById('taskInput');

// Get the Add button
const addBtn = document.getElementById('addBtn');

// Get the list where tasks will be displayed
const taskList = document.getElementById('taskList');

// Get the "All" filter button
const allBtn = document.getElementById('allBtn');

// Get the "Completed" filter button
const completedBtn = document.getElementById('completedBtn');

// Get the "Pending" filter button
const pendingBtn = document.getElementById('pendingBtn');

// Get where the total number of tasks will be displayed
const totalTasks = document.getElementById('totalTasks');

// Get where the completed tasks count will be displayed
const completedTasks = document.getElementById('completedTasks');

// Get where the pending tasks count will be displayed
const pendingTasks = document.getElementById('pendingTasks');

// Get the "Clear All" button
const clearAllBtn = document.getElementById('clearAllBtn');

// ==============================
// 2. CREATE VARIABLES
// ==============================

// Load the last used ID from localStorage. If nothing, start at 0
let lastId = JSON.parse(localStorage.getItem('lastId')) || 0; 

// Load saved tasks from Local Storage.
// If there are no saved tasks, start with an empty array [].
let tasks = JSON.parse(localStorage.getItem('tasks')) || [];

// The app will first show all tasks.
let activeFilter = 'all';

// ================================
// 3. CREATE TASK
// ================================

// This function creates one task (one <li> element)
function createTaskElement(task) {

  // Create a new <li> element
  const li = document.createElement('li');
  // store the task ID INSIDE THE <li>
  li.setAttribute('data-id', task.id);

  // Check if the task has been completed
  if(task.completed) {

    // Draw a line through the completed task
    li.style.textDecoration = 'line-through';

    // Make the completed task slightly faded
    li.style.opacity = '0.6';
  }

  // Create a <span> to hold the task text
  const taskSpan = document.createElement('span');

  // Display the task text with a pin emoji
  const today = new Date().toISOString().split('T')[0];

  const isOverdue = task.dueDate && task.dueDate < today &&!task.completed;


  taskSpan.innerHTML = `${task.important ? '⭐️' : '📌'} #${task.id} - ${task.text}<br>
  <small class="${isOverdue? 'overdue' : ''}">📆 Due: ${task.dueDate || 'No due date'}</small>`; // add id

  // Create a container to hold the buttons
  const btnContainer = document.createElement('div');





  // Create the Complete button
  const completeButton = document.createElement('button');

  // Show ✔ on the button
  completeButton.innerText = task.completed ? '✔' : '✔';

  // Add the CSS class for styling
  completeButton.classList.add('complete-btn');

  // When clicked, mark/unmark the task as completed
  completeButton.addEventListener('click', () => completeTask(task.id));




  // Create the important button
  const importantButton = document.createElement('button');

  // Display "Star" on the button
  importantButton.innerText = task.important? '⭐️' : '☆';

  // Add the CSS class
  importantButton.classList.add('important-btn');

   // Star this task when clicked
  importantButton.addEventListener('click', () => toggleImportant(task.id));






  // Create the Edit button
  const editButton = document.createElement('button');

  // Display "Edit" on the button
  editButton.innerHTML = 'Edit';

  // Add the CSS class
  editButton.classList.add('edit-btn');

   // edit this task when clicked
  editButton.addEventListener('click', () => editTask(task.id));





  // Create the Delete button
  const deleteButton = document.createElement('button');

  // Display "Delete" on the button
  deleteButton.innerText = 'Delete';

  // Add the CSS class
  deleteButton.classList.add('delete-btn');

  // Delete this task when clicked
  deleteButton.addEventListener('click', () => deleteTask(task.id));

  // Put both buttons inside the button container
  btnContainer.appendChild(importantButton);
  btnContainer.appendChild(completeButton);
  btnContainer.appendChild(editButton);
  btnContainer.appendChild(deleteButton);

  // Put the task text inside the list item
  li.appendChild(taskSpan);

  // Put the buttons beside the task text
  li.appendChild(btnContainer);

  // Return the finished task element
  return li;
}

// ===========================
// 4. ADD EVENT LISTENERS
// ===========================

// Run addTask() when the Add button is clicked
addBtn.addEventListener('click', addTask);

// Run addTask() when the Enter key is pressed
taskInput.addEventListener('keypress', (e) => {

  // Check if the pressed key is Enter
  if(e.key === 'Enter') addTask();
});

// Run clearAllTasks() when Clear All is clicked
clearAllBtn.addEventListener('click', clearAllTasks);

// Show all tasks
allBtn.addEventListener('click', () => hightlightTasks('all'));

// Show only completed tasks
completedBtn.addEventListener('click', () => hightlightTasks('completed'));

// Show only pending tasks
pendingBtn.addEventListener('click', () => hightlightTasks('pending'));

searchInput.addEventListener('keyup', displayTasks);









// =========================
// 5. CREATE FUNCTION
// =========================

// Function to generate the next unique ID
function getNextId() {

  // Increase the last ID by 1
  lastId = lastId + 1; // add 1

  // Save the updated ID in Local Storage
  // JSON.stringify() converts the number into a string before saving
  localStorage.setItem('lastId', JSON.stringify(lastId)); // save it

  // Send the new ID back to wherever this function was called
  // Example: first call returns 1, second returns 2, third returns 3...
  return lastId; // return 1, then 2, then 3...
}




// FUNCTION TO SAVE TASKS TO LOCALSTORAGE
function saveTasks() {

  // Convert the tasks array into text and save it
  localStorage.setItem('tasks', JSON.stringify(tasks));
}





// Function for adding a new task
function addTask() {

  // Get the user's input and remove extra spaces
  const taskText = taskInput.value.trim();

  // If the input is empty
  if (taskText === '') {

    // Show an alert
    alert('Please enter a task!');

    // Stop the function
    return;
  }

  // Check if the task already exists
  if (tasks.some(task => task.text.toLowerCase() === taskText.toLowerCase())) {

    // Show an alert
    alert('This task already exists!');

    // Stop the function
    return;
  }

  // Add the new task into the array
  tasks.push({

    // Generate a new unique ID for this task
    id: getNextId(),

    // Save the task text
    text: taskText,

    // New tasks are not completed yet
    completed: false,

    // Task is not mark as important
    important: false,

    dueDate: dueDate.value,

  });

  // Clear the input box
  taskInput.value = '';
  dueDate.value = '';

  // Put the cursor back into the input
  taskInput.focus();

  saveTasks(); // SAVE AFTER ADDING

  // Display the updated task list
  displayTasks();

  // Update the task statistics
  updateStats();
}




// Function to display all tasks
function displayTasks() {

  // Remove everything currently shown
  taskList.innerHTML = '';

  // Count how many tasks are visible
  let visibleTasks = 0;

  const searchText = searchInput.value.toLowerCase();

  // Go through every task
  tasks.forEach((task) => {

    // Skip tasks that are not completed when viewing completed tasks
    if (activeFilter === 'completed' && !task.completed) {
      return;
    }

    // Skip completed tasks when viewing pending tasks
    if (activeFilter === 'pending' && task.completed) {
      return;
    }

    if (!task.text.toLowerCase().includes(searchText)) {
      return;
    }

    // Create the task element
    const taskElement = createTaskElement(task);

    // Add it to the page
    taskList.appendChild(taskElement);

    // Increase the number of visible tasks
    visibleTasks++;
  });

  // If there are no tasks to display
  if (visibleTasks === 0) {

    // Show a message
    taskList.innerHTML = '<li>No tasks found.</li>';
  }
}





// Function to mark a task as completed or pending
function completeTask(id) { // change parameter from index to id

  // Find the task that has the same ID as the one passed into the function
  const task = tasks.find(task => task.id === id); // find by id

  // Check if the task was found
  if(task) {

    // Change completed from false to true or from true to false
    task.completed = !task.completed;

    saveTasks(); // SAVE AFTER COMPLETING

    // Refresh the task list on the page
    displayTasks();

    // Update the total, completed, and pending counters
    updateStats();
  }
}





// Function to important a task
function toggleImportant(id) {

   // Find the task that has the same ID as the one passed into the function
  const task = tasks.find(task => task.id === id);

  // Stop if task doesn't exist
  if(!task)return;

    task.important = !task.important;

    saveTasks();
    displayTasks();
    updateStats();

}







// Function to Edit a task
function editTask(id) {

   // Find the task that has the same ID as the one passed into the function
  const task = tasks.find(task => task.id === id);

  // Stop if task doesn't exist
  if(!task)return;

  // Ask for the new task text
  const newText = prompt("Edit your your task:", task.text);

  // Check that the input is valid
  if(newText !== null && newText.trim() !== '') {

    // Update the text
    task.text = newText.trim();

    saveTasks();
    displayTasks();
    updateStats();
}

}






// Function to delete a task
function deleteTask(id) { // change parameter from index to id

  // Keep only the tasks whose ID is NOT equal to the selected ID
  // This removes the task with the matching ID
  tasks = tasks.filter(task => task.id !== id); // remove by id

  saveTasks(); // SAVE AFTER DELETING

  // Refresh the task list
  displayTasks();

  // Update the task statistics
  updateStats();
}





// Function to update the task counters
function updateStats() {

  // Count all tasks
  const total = tasks.length;

  // Count completed tasks
  const completed = tasks.filter(task => task.completed).length;

  // Calculate pending tasks
  const pending = total - completed;

  // Display the total number
  totalTasks.innerText = total;

  // Display completed tasks
  completedTasks.innerText = completed;

  // Display pending tasks
  pendingTasks.innerText = pending;
}





// Function to delete every task
function clearAllTasks() {

  // Ask the user for confirmation
  if(confirm('Are you sure you want to clear all tasks?')) {

    // Empty the tasks array
    tasks = [];

    lastId = 0 ;
    localStorage.setItem('lastId', JSON.stringify(lastId));

    saveTasks(); // SAVE AFTER CLEARING

    // Refresh the task list
    displayTasks();

    // Refresh the statistics
    updateStats();
  }
}







// =========================
// HIGHTLIGHT FUNCTION
// =========================

function hightlightTasks(filter) {
  activeFilter= filter;
  displayTasks();
  document.querySelectorAll('.filter-buttons').forEach(buttons =>  buttons.classList.remove('active'));

  if(filter === 'all') 
    allBtn.classList.add('active');
  else if(filter === 'completed') 
    completedBtn.classList.add('active');
  else if(filter === 'pending') 
    pendingBtn.classList.add('active');
}



// =====================
// DARK MODE LOGIC
// =====================
if(localStorage.getItem('theme') === 'dark') {
  document.body.classList.add('dark');
  themeBtn.innerText = '☀️ Light Mode';
}

themeBtn.addEventListener('click', () => {
  document.body.classList.toggle('dark');


  if(document.body.classList.contains('dark')) {
    localStorage.setItem('theme', 'dark');
    themeBtn.innerText = '☀️ Light Mode';
  }
  else {
    localStorage.setItem('theme', 'light');
    themeBtn.innerText = '🌙 Dark Mode';
  }
});





// =========================
// 6. LOAD APP
// =========================

// Display all saved tasks when the page opens
displayTasks();

// Display the correct statistics when the page opens
updateStats();

hightlightTasks('all');
