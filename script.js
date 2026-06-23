// To-Do List App - Vanilla JS
// Features: add, edit, delete, complete, filters, search, localStorage, dark mode, progress, priorities

const TASKS_KEY = 'todoTasks_v1'
const THEME_KEY = 'todoTheme_v1'

// DOM
const taskInput = document.getElementById('taskInput')
const addBtn = document.getElementById('addBtn')
const prioritySelect = document.getElementById('prioritySelect')
const tasksContainer = document.getElementById('tasks')
const validation = document.getElementById('validation')
const totalCount = document.getElementById('totalCount')
const completedCount = document.getElementById('completedCount')
const pendingCount = document.getElementById('pendingCount')
const filters = document.querySelectorAll('.filter')
const searchInput = document.getElementById('searchInput')
const clearCompletedBtn = document.getElementById('clearCompleted')
const clearAllBtn = document.getElementById('clearAll')
const themeSwitch = document.getElementById('themeSwitch')
const quoteEl = document.getElementById('quote')
const sortBtn = document.getElementById('sortBtn')
const progressFill = document.getElementById('progressFill')
const demoBtn = document.getElementById('demoBtn')
const exportBtn = document.getElementById('exportBtn')
const importBtn = document.getElementById('importBtn')
const importFile = document.getElementById('importFile')

let tasks = []
let currentFilter = 'all'

// Utilities
function uid(){return Date.now().toString(36) + Math.random().toString(36).slice(2,7)}
function formatTime(ts){const d=new Date(ts);return d.toLocaleString()}

// Storage
function save(){localStorage.setItem(TASKS_KEY,JSON.stringify(tasks))}
function load(){const s = localStorage.getItem(TASKS_KEY);tasks = s?JSON.parse(s):[]}

// Theme
function applyTheme(theme){document.documentElement.setAttribute('data-theme', theme);themeSwitch.checked = theme==='dark';localStorage.setItem(THEME_KEY, theme)}
function loadTheme(){const t = localStorage.getItem(THEME_KEY) || 'light';applyTheme(t)}

// Rendering
function render(){
  tasksContainer.innerHTML = ''
  const q = searchInput.value.trim().toLowerCase()
  const filtered = tasks.filter(t=>{
    if(currentFilter==='active') if(t.completed) return false
    if(currentFilter==='completed') if(!t.completed) return false
    if(q && !t.text.toLowerCase().includes(q)) return false
    return true
  })

  filtered.forEach(t=>{
    const card = document.createElement('div')
    card.className = 'task-card'+(t.completed? ' completed':'')
    card.setAttribute('draggable', 'true')
    card.dataset.id = t.id

    const dragHandle = document.createElement('div')
    dragHandle.className = 'drag-handle'
    dragHandle.innerHTML = '☰'
    dragHandle.title = 'Drag to reorder'
    card.appendChild(dragHandle)

    const left = document.createElement('div'); left.className='task-left'
    const cb = document.createElement('div'); cb.className='checkbox'; cb.innerHTML = t.completed? '✓':''
    cb.addEventListener('click', ()=> toggleComplete(t.id))

    const text = document.createElement('div'); text.className='task-text'; text.textContent = t.text
    const meta = document.createElement('div'); meta.className='task-meta'; meta.textContent = `Created: ${formatTime(t.createdAt)}`

    const priority = document.createElement('div'); priority.className = 'priority '+t.priority; priority.textContent = t.priority

    left.appendChild(cb); left.appendChild(text); left.appendChild(priority); left.appendChild(meta)

    const actions = document.createElement('div'); actions.className='task-actions'
    const editBtn = document.createElement('button'); editBtn.className='btn'; editBtn.textContent='Edit'
    editBtn.addEventListener('click', ()=> startEdit(t.id, text))
    const delBtn = document.createElement('button'); delBtn.className='btn'; delBtn.textContent='Delete'
    delBtn.addEventListener('click', ()=> deleteTask(t.id))

    actions.appendChild(editBtn); actions.appendChild(delBtn)

    card.appendChild(left); card.appendChild(actions)
    tasksContainer.appendChild(card)
  })

  updateCounters()
}

// Drag & Drop reordering
let dragSrcId = null
function handleDragStart(e){ dragSrcId = this.dataset.id; this.style.opacity = '0.5' }
function handleDragEnd(e){ this.style.opacity = ''; dragSrcId = null }
function handleDragOver(e){ e.preventDefault(); this.classList.add('drag-over') }
function handleDragEnter(e){ this.classList.add('drag-over') }
function handleDragLeave(e){ this.classList.remove('drag-over') }
function handleDrop(e){ e.stopPropagation(); this.classList.remove('drag-over')
  const dstId = this.dataset.id
  if(!dragSrcId || dragSrcId === dstId) return
  const srcIdx = tasks.findIndex(t=>t.id===dragSrcId)
  const dstIdx = tasks.findIndex(t=>t.id===dstId)
  if(srcIdx<0 || dstIdx<0) return
  const [item] = tasks.splice(srcIdx,1)
  tasks.splice(dstIdx,0,item)
  save(); render()
}


// CRUD
function addTask(){
  const text = taskInput.value.trim()
  const priority = prioritySelect.value
  if(!text){validation.textContent = 'Please enter a task.'; return}
  validation.textContent = ''
  const t = {id: uid(), text, completed:false, priority, createdAt:Date.now()}
  tasks.unshift(t)
  save(); render(); taskInput.value='';
}

function deleteTask(id){
  tasks = tasks.filter(t=>t.id!==id)
  save(); render();
}

function toggleComplete(id){
  const t = tasks.find(x=>x.id===id); if(!t) return
  t.completed = !t.completed; save(); render();
}

function startEdit(id, textEl){
  const t = tasks.find(x=>x.id===id); if(!t) return
  const input = document.createElement('input'); input.type='text'; input.value = t.text; input.className='edit-input'
  textEl.replaceWith(input); input.focus();
  let original = t.text
  function finish(){
    const v = input.value.trim(); if(!v){validation.textContent='Task cannot be empty'; input.focus(); return}
    t.text = v; validation.textContent=''; save(); render(); showToast('Task updated')
  }
  input.addEventListener('blur', finish)
  input.addEventListener('keydown', (e)=>{
    if(e.key==='Enter'){finish()}
    if(e.key==='Escape'){input.value = original; render()}
  })
}

function clearCompleted(){
  tasks = tasks.filter(t=>!t.completed); save(); render();
}

function clearAll(){
  if(!confirm('Delete all tasks? This cannot be undone.')) return
  tasks = []; save(); render();
}

// Export / Import
function exportTasks(){
  const data = JSON.stringify(tasks, null, 2)
  const blob = new Blob([data], {type:'application/json'})
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a'); a.href = url; a.download = 'tasks.json'; a.click(); URL.revokeObjectURL(url)
}

function importTasksFromFile(file){
  const fr = new FileReader()
  fr.onload = ()=>{
    try{
      const arr = JSON.parse(fr.result)
      if(!Array.isArray(arr)) throw new Error('Invalid format')
      // basic validation
      arr.forEach(it=>{ if(!it.id) it.id = uid(); if(!it.createdAt) it.createdAt = Date.now() })
      tasks = arr.concat(tasks)
      save(); render(); showToast('Imported tasks')
    }catch(err){ alert('Failed to import: '+err.message) }
  }
  fr.readAsText(file)
}

// Toasts
function showToast(msg, timeout=2200){
  let t = document.createElement('div'); t.className='toast'; t.textContent = msg; document.body.appendChild(t)
  requestAnimationFrame(()=> t.classList.add('show'))
  setTimeout(()=>{ t.classList.remove('show'); setTimeout(()=>t.remove(),300) }, timeout)
}

// Counters & progress
function updateCounters(){
  const total = tasks.length
  const completed = tasks.filter(t=>t.completed).length
  const pending = total - completed
  totalCount.textContent = total
  completedCount.textContent = completed
  pendingCount.textContent = pending
  const pct = total? Math.round((completed/total)*100):0
  progressFill.style.width = pct+'%'

  // motivational quote when all done
  if(total && completed===total){quoteEl.classList.remove('hidden');quoteEl.textContent = 'All done — great work! Take a short break or add new goals.'}
  else quoteEl.classList.add('hidden')
}

// Sorting
function sortAZ(){
  tasks.sort((a,b)=>a.text.localeCompare(b.text))
  save(); render();
}

// Demo data
function addDemo(){
  const sample = [
    {text:'Design portfolio landing page', priority:'high', completed:false},
    {text:'Fix bug in auth flow', priority:'high', completed:true},
    {text:'Write blog post about CSS tips', priority:'medium', completed:false},
    {text:'Refactor utils module', priority:'low', completed:false},
    {text:'Prepare presentation slides', priority:'medium', completed:true}
  ]
  const now = Date.now()
  sample.forEach((s,i)=>{
    tasks.unshift({id:uid(), text:s.text, priority:s.priority, completed:!!s.completed, createdAt: now - i*60000})
  })
  save(); render();
}

// Init
function init(){
  load(); loadTheme(); renderDate(); render();
  // listeners
  addBtn.addEventListener('click', addTask)
  taskInput.addEventListener('keydown', (e)=>{if(e.key==='Enter') addTask()})
  demoBtn && demoBtn.addEventListener('click', addDemo)
  exportBtn && exportBtn.addEventListener('click', exportTasks)
  importBtn && importBtn.addEventListener('click', ()=> importFile.click())
  importFile && importFile.addEventListener('change', (e)=>{ if(e.target.files.length) importTasksFromFile(e.target.files[0]); e.target.value = '' })
  filters.forEach(f=>f.addEventListener('click',(e)=>{filters.forEach(x=>x.classList.remove('active'));e.target.classList.add('active');currentFilter = e.target.dataset.filter; render()}))
  searchInput.addEventListener('input', ()=> render())
  clearCompletedBtn.addEventListener('click', ()=>{if(confirm('Clear completed tasks?')) clearCompleted()})
  clearAllBtn.addEventListener('click', clearAll)
  themeSwitch.addEventListener('change', ()=> applyTheme(themeSwitch.checked? 'dark':'light'))
  sortBtn.addEventListener('click', sortAZ)
  // attach drag listeners via event delegation since elements re-render
  tasksContainer.addEventListener('dragstart', function(e){ const el = e.target.closest('.task-card'); if(el) handleDragStart.call(el,e) })
  tasksContainer.addEventListener('dragend', function(e){ const el = e.target.closest('.task-card'); if(el) handleDragEnd.call(el,e) })
  tasksContainer.addEventListener('dragover', function(e){ e.preventDefault(); const el = e.target.closest('.task-card'); if(el) handleDragOver.call(el,e) })
  tasksContainer.addEventListener('dragenter', function(e){ const el = e.target.closest('.task-card'); if(el) handleDragEnter.call(el,e) })
  tasksContainer.addEventListener('dragleave', function(e){ const el = e.target.closest('.task-card'); if(el) handleDragLeave.call(el,e) })
  tasksContainer.addEventListener('drop', function(e){ const el = e.target.closest('.task-card'); if(el) handleDrop.call(el,e) })
}

function renderDate(){
  const el = document.getElementById('currentDate')
  const d = new Date(); const opts = {weekday:'long', year:'numeric', month:'short', day:'numeric'}
  el.textContent = d.toLocaleDateString(undefined, opts)
}

init()
