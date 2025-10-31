// ========== toast.js ==========
function showToast(message, type='success'){
  const container = document.getElementById('toast-container');
  if (!container) return;
  
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  
  const icon = document.createElement('div');
  icon.className = 'toast-icon';
  icon.textContent = type==='success'? '✓' : type==='error'? '!' : 'i';
  
  const msg = document.createElement('div');
  msg.className = 'toast-message';
  msg.textContent = message;
  
  toast.append(icon, msg);
  container.append(toast);
  
  setTimeout(()=>{
    toast.style.animation = 'toast-out 0.3s cubic-bezier(0.4, 0, 0.2, 1)';
    setTimeout(()=>toast.remove(), 300);
  }, 3000);
}

function showConfirm(title, message){
  return new Promise((resolve)=>{
    const modal = document.getElementById('confirm-modal');
    const modalTitle = document.getElementById('modal-title');
    const modalMessage = document.getElementById('modal-message');
    const cancelBtn = document.getElementById('modal-cancel');
    const confirmBtn = document.getElementById('modal-confirm');
    
    if (!modal) {
      resolve(false);
      return;
    }
    
    modalTitle.textContent = title;
    modalMessage.textContent = message;
    modal.classList.remove('hidden');
    
    const handleCancel = ()=>{
      modal.classList.add('hidden');
      cleanup();
      resolve(false);
    };
    
    const handleConfirm = ()=>{
      modal.classList.add('hidden');
      cleanup();
      resolve(true);
    };
    
    const cleanup = ()=>{
      cancelBtn.removeEventListener('click', handleCancel);
      confirmBtn.removeEventListener('click', handleConfirm);
    };
    
    cancelBtn.addEventListener('click', handleCancel);
    confirmBtn.addEventListener('click', handleConfirm);
    
    modal.querySelector('.modal-backdrop')?.addEventListener('click', handleCancel);
  });
}

// ========== router.js ==========
const KNOWN_ROUTES = ['dashboard','calendar','pets','add-pet','pet-details','statistics'];

function normalize(route){
  if (!route) return 'dashboard';
  return KNOWN_ROUTES.includes(route) ? route : 'dashboard';
}

function getCurrentRoute(){
  const hash = (location.hash || '').replace(/^#\/?/, '');
  const [route] = hash.split('?');
  return normalize(route);
}

function navigate(route){
  location.hash = `#/${normalize(route)}`;
}

function showPage(route){
  const r = normalize(route);
  document.querySelectorAll('.page').forEach(el=>{
    el.classList.toggle('active', el.id === `page-${r}`);
  });
  document.querySelectorAll('.tabbar .tab').forEach(a=>{
    a.classList.toggle('active', a.dataset.route === r);
  });
}

function initRouter(onRouteChange){
  const dispatch = ()=>{
    const route = getCurrentRoute();
    showPage(route);
    if (typeof onRouteChange === 'function') onRouteChange(route);
  };
  window.addEventListener('hashchange', dispatch);
  window.addEventListener('load', dispatch);
  dispatch();
}

// ========== state.js ==========
const subscribers = new Set();

const initialState = {
  rabbits: [{ id: 'default', name: 'Rabbyt' }],
  tasks: [
    { id: 'feed', code:'feed', title:'Feeding', weight: 3, mandatory:true },
    { id: 'water', code:'water', title:'Fresh water', weight: 3, mandatory:true },
    { id: 'clean', code:'clean', title:'Clean habitat', weight: 2, mandatory:true },
    { id: 'exercise', code:'exercise', title:'Exercise', weight: 1, mandatory:false },
    { id: 'groom', code:'groom', title:'Grooming', weight: 1, mandatory:false },
    { id: 'vaccine', code:'vaccine', title:'Vaccination', weight: 4, mandatory:false }
  ],
  careLogs: [],
  weights: [],
  settings: { hfToken: '', theme: 'light' },
  ui: { streak: 0, mood: 'happy', score: 0 }
};

let state = initialState;

function getState(){ return state; }

function setState(patch){
  state = { ...state, ...patch };
  subscribers.forEach(fn=>fn(state));
}

function subscribe(fn){
  subscribers.add(fn);
  return ()=>subscribers.delete(fn);
}

function reset(){ state = initialState; subscribers.forEach(fn=>fn(state)); }

// ========== storage.js ==========
const DB_NAME = 'rabbyt-road';

async function initStorage(){
  if (!window.localforage) throw new Error('localForage CDN not loaded');
  localforage.config({ name: DB_NAME, storeName: 'app' });
}

async function loadAll(){
  return await localforage.getItem('state');
}

async function saveAll(state){
  return await localforage.setItem('state', state);
}

async function exportJson(){
  const data = await loadAll();
  const blob = new Blob([JSON.stringify(data||{}, null, 2)], { type: 'application/json' });
  return blob;
}

async function importJson(text){
  const obj = JSON.parse(text);
  await saveAll(obj);
}

// ========== scoring.js ==========
function moodFromScore(score){
  if (score>=85) return 'happy';
  if (score>=70) return 'energetic';
  if (score>=50) return 'calm';
  if (score>=30) return 'tired';
  return 'sad';
}

function formatDate(d=new Date()){
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).toISOString().slice(0,10);
}

function dailyScore(state, dateStr){
  const date = dateStr || formatDate();
  const logs = state.careLogs.filter(l=>l.date===date && l.done);
  const mandatory = state.tasks.filter(t=>t.mandatory);
  const sumMand = mandatory.reduce((s,t)=>s+t.weight,0) || 1;
  const doneWeight = mandatory
    .filter(t=>logs.some(l=>l.taskId===t.id))
    .reduce((s,t)=>s+t.weight,0);
  return Math.round((doneWeight / sumMand) * 100);
}

function streakDays(state, minScore=70){
  let days = 0;
  for (let i=0;i<30;i++){
    const d = new Date(); d.setDate(d.getDate()-i);
    const score = dailyScore(state, formatDate(d));
    if (score>=minScore) days++; else break;
  }
  return days;
}

// ========== pages/dashboard.js ==========
let dashboardInitialized = false;
let currentDate = formatDate();

function mountDashboard(){
  if (!dashboardInitialized) {
    const dateInput = document.getElementById('date-selector');
    if (dateInput) {
      dateInput.value = currentDate;
      dateInput.addEventListener('change', ()=>{
        currentDate = dateInput.value;
        renderDashboard();
      });
    }
    dashboardInitialized = true;
  }
  renderDashboard();
}

function renderDashboard(){
  const ul = document.getElementById('today-task-list');
  if (!ul) return;
  ul.innerHTML = '';
  const st = getState();
  st.tasks.forEach(t=>{
    const li = document.createElement('li');
    const label = document.createElement('span');
    label.textContent = t.title;
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = st.careLogs.some(l=>l.date===currentDate && l.taskId===t.id && l.done);
    input.dataset.taskId = t.id;
    
    // Instantly update avatar on checkbox change
    input.addEventListener('change', ()=>{
      updatePreviewKpis();
    });
    
    li.append(label, input);
    ul.append(li);
  });
  refreshKpisForDate(currentDate);
}

function updatePreviewKpis(){
  // Calculate score from CURRENT checkbox states (not saved yet)
  const st = getState();
  const checkboxes = document.querySelectorAll('#today-task-list input[type="checkbox"]');
  
  const mandatory = st.tasks.filter(t=>t.mandatory);
  const sumMand = mandatory.reduce((s,t)=>s+t.weight,0) || 1;
  
  let doneWeight = 0;
  checkboxes.forEach(cb=>{
    if (cb.checked){
      const task = st.tasks.find(t=>t.id === cb.dataset.taskId);
      if (task && task.mandatory) doneWeight += task.weight;
    }
  });
  
  const score = Math.round((doneWeight / sumMand) * 100);
  const mood = moodFromScore(score);
  
  // Update avatar instantly
  const avatar = document.getElementById('avatar-img');
  if (avatar){
    avatar.src = `./assets/avatars/${mood}.png`;
  }
  
  // Update ring
  const ring = document.getElementById('score-ring');
  if (ring){
    const deg = Math.round(360 * (score/100));
    ring.style.background = `conic-gradient(var(--mint) 0deg, var(--mint) ${deg}deg, rgba(0,0,0,.08) ${deg}deg 360deg)`;
  }
  
  // Update mood label
  const moodLabel = document.getElementById('mood-label');
  if (moodLabel) moodLabel.textContent = mood;
}

function saveDayTasks(){
  const st = getState();
  const checkboxes = document.querySelectorAll('#today-task-list input[type="checkbox"]');
  
  checkboxes.forEach(cb=>{
    const taskId = cb.dataset.taskId;
    const done = cb.checked;
    const idx = st.careLogs.findIndex(l=>l.date===currentDate && l.taskId===taskId);
    
    if (idx>=0){
      st.careLogs[idx] = { ...st.careLogs[idx], done };
    } else {
      st.careLogs.push({ 
        id:String(Date.now()+Math.random()), 
        rabbitId:'default', 
        taskId, 
        date:currentDate, 
        done 
      });
    }
  });
  
  setState({ careLogs: st.careLogs });
  saveAll(getState());
  refreshKpisForDate(currentDate);
  showToast('Progress saved for ' + currentDate + '!', 'success');
}

async function refreshKpisForDate(date){
  const st = getState();
  const score = dailyScore(st, date);
  const mood = moodFromScore(score);
  const streak = streakDays(st);
  
  // Update avatar for selected date
  const avatar = document.getElementById('avatar-img');
  if (avatar){
    avatar.src = `./assets/avatars/${mood}.png`;
  }
  
  // Update ring
  const ring = document.getElementById('score-ring');
  if (ring){
    const deg = Math.round(360 * (score/100));
    ring.style.background = `conic-gradient(var(--mint) 0deg, var(--mint) ${deg}deg, rgba(0,0,0,.08) ${deg}deg 360deg)`;
  }
  
  // Update labels
  const moodLabel = document.getElementById('mood-label');
  if (moodLabel) moodLabel.textContent = mood;
  const streakLabel = document.getElementById('streak-label');
  if (streakLabel) streakLabel.textContent = `${streak}-day streak`;
}

// ========== pages/calendar.js ==========
let calendarView = 'week';
let calendarOffset = 0;

function mountCalendar(){
  const viewBtns = document.querySelectorAll('.view-btn');
  const prevBtn = document.getElementById('btn-prev');
  const nextBtn = document.getElementById('btn-next');
  
  viewBtns.forEach(btn=>{
    btn.addEventListener('click', ()=>{
      viewBtns.forEach(b=>b.classList.remove('active'));
      btn.classList.add('active');
      calendarView = btn.dataset.view;
      calendarOffset = 0;
      renderCalendar();
    });
  });
  
  prevBtn?.addEventListener('click', ()=>{
    calendarOffset--;
    renderCalendar();
  });
  
  nextBtn?.addEventListener('click', ()=>{
    calendarOffset++;
    renderCalendar();
  });
  
  renderCalendar();
}

function renderCalendar(){
  const grid = document.getElementById('calendar-grid');
  const label = document.getElementById('period-label');
  if (!grid) return;
  
  grid.innerHTML = '';
  grid.className = `calendar-grid ${calendarView}-view`;
  
  // Remove old weekday headers
  const oldWeekdays = grid.parentElement.querySelector('.calendar-weekdays');
  if (oldWeekdays) oldWeekdays.remove();
  
  const st = getState();
  const today = new Date();
  const days = [];
  
  // Add weekday headers for month view
  if (calendarView === 'month'){
    const weekdays = document.createElement('div');
    weekdays.className = 'calendar-weekdays';
    ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].forEach(day=>{
      const wd = document.createElement('div');
      wd.className = 'calendar-weekday';
      wd.textContent = day;
      weekdays.append(wd);
    });
    grid.before(weekdays);
  }
  
  if (calendarView === 'week'){
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - today.getDay() + (calendarOffset * 7));
    
    for (let i=0; i<7; i++){
      const d = new Date(startOfWeek);
      d.setDate(startOfWeek.getDate() + i);
      days.push(d);
    }
    
    if (label){
      const monthName = startOfWeek.toLocaleDateString('en', {month:'short'});
      label.textContent = `${monthName} ${startOfWeek.getDate()}-${days[6].getDate()}`;
    }
  } else {
    const year = today.getFullYear();
    const month = today.getMonth() + calendarOffset;
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    
    const startDay = firstDay.getDay();
    for (let i=0; i<startDay; i++){
      days.push(null);
    }
    
    for (let i=1; i<=lastDay.getDate(); i++){
      days.push(new Date(year, month, i));
    }
    
    if (label){
      label.textContent = firstDay.toLocaleDateString('en', {month:'long', year:'numeric'});
    }
  }
  
  days.forEach(date=>{
    const cell = document.createElement('div');
    cell.className = 'calendar-day';
    
    if (!date){
      cell.classList.add('empty');
      grid.append(cell);
      return;
    }
    
    const dateStr = formatDate(date);
    const isToday = dateStr === formatDate();
    const isFuture = date > new Date();
    const hasData = st.careLogs.some(l=>l.date===dateStr);
    
    if (isToday) cell.classList.add('today');
    if (isFuture) {
      cell.classList.add('future');
      cell.style.opacity = '0.4';
      cell.style.pointerEvents = 'none';
    }
    
    const score = dailyScore(st, dateStr);
    const mood = moodFromScore(score);
    
    if (calendarView === 'week'){
      // Week view: [avatar] [date] [tasks]
      const left = document.createElement('div');
      left.className = 'calendar-day-left';
      
      if (hasData && !isFuture){
        const avatar = document.createElement('img');
        avatar.className = 'calendar-day-avatar';
        avatar.src = `./assets/avatars/${mood}.png`;
        avatar.alt = mood;
        left.append(avatar);
      } else {
        const placeholder = document.createElement('div');
        placeholder.className = 'avatar-placeholder';
        placeholder.textContent = '?';
        left.append(placeholder);
      }
      
      const center = document.createElement('div');
      center.className = 'calendar-day-center';
      
      const dayName = document.createElement('div');
      dayName.className = 'calendar-day-name';
      dayName.textContent = date.toLocaleDateString('en', {weekday:'short'});
      
      const dayNum = document.createElement('div');
      dayNum.className = 'calendar-day-num';
      dayNum.textContent = date.getDate();
      
      center.append(dayName, dayNum);
      
      const right = document.createElement('div');
      right.className = 'calendar-day-tasks';
      
      const doneTasks = st.careLogs.filter(l=>l.date===dateStr && l.done);
      doneTasks.forEach(()=>{
        const carrot = document.createElement('span');
        carrot.className = 'calendar-task-dot';
        carrot.textContent = '🥕';
        right.append(carrot);
      });
      
      if (doneTasks.length === 0){
        const emptyText = document.createElement('span');
        emptyText.textContent = '—';
        right.append(emptyText);
      }
      
      cell.append(left, center, right);
    } else {
      // Month view: compact with avatar background
      const dayNum = document.createElement('div');
      dayNum.className = 'calendar-day-num';
      dayNum.textContent = date.getDate();
      
      cell.append(dayNum);
      
      if (hasData && !isFuture){
        const avatar = document.createElement('img');
        avatar.className = 'calendar-day-avatar';
        avatar.src = `./assets/avatars/${mood}.png`;
        avatar.alt = mood;
        cell.append(avatar);
      }
    }
    
    cell.addEventListener('click', ()=>{
      currentDate = dateStr;
      document.getElementById('date-selector').value = dateStr;
      location.hash = '#/dashboard';
      setTimeout(()=>renderDashboard(), 100);
    });
    
    grid.append(cell);
  });
}

// ========== pages/pets.js ==========
function mountPets(){
  const list = document.getElementById('pets-list');
  if (!list) return;
  
  const st = getState();
  list.innerHTML = '';
  
  if (st.rabbits.length === 0){
    const empty = document.createElement('div');
    empty.style.textAlign = 'center';
    empty.style.padding = '40px 20px';
    empty.style.color = '#999';
    empty.innerHTML = '🐰<br><br>No rabbits yet.<br>Add your first rabbit!';
    list.append(empty);
    return;
  }
  
  st.rabbits.forEach(rabbit=>{
    const card = document.createElement('div');
    card.className = 'pet-card';
    
    const photo = document.createElement('img');
    photo.className = 'pet-photo';
    photo.src = rabbit.photoUrl || './assets/avatars/happy.png';
    photo.alt = rabbit.name;
    
    const info = document.createElement('div');
    info.className = 'pet-info';
    
    const name = document.createElement('div');
    name.className = 'pet-name';
    name.textContent = rabbit.name;
    
    const meta = document.createElement('div');
    meta.className = 'pet-meta';
    
    let metaText = '';
    if (rabbit.breed) metaText += rabbit.breed + '\n';
    if (rabbit.birthDate){
      const age = Math.floor((new Date() - new Date(rabbit.birthDate)) / (365.25 * 24 * 60 * 60 * 1000));
      metaText += `Age: ${age} years\n`;
    }
    if (rabbit.weight) metaText += `Weight: ${rabbit.weight}g`;
    
    meta.textContent = metaText.trim() || 'No details yet';
    meta.style.whiteSpace = 'pre-line';
    
    info.append(name, meta);
    card.append(photo, info);
    
    card.addEventListener('click', ()=>{
      location.hash = `#/pet-details?id=${rabbit.id}`;
    });
    
    list.append(card);
  });
  
  document.getElementById('btn-add-pet')?.addEventListener('click', ()=>{
    location.hash = '#/add-pet';
  });
}

// ========== pages/add-pet.js ==========
let petPhotoData = null;

function mountAddPet(){
  const form = document.getElementById('add-pet-form');
  const photoInput = document.getElementById('pet-photo');
  const preview = document.getElementById('photo-preview');
  
  if (!form) return;
  
  photoInput?.addEventListener('change', (e)=>{
    const file = e.target.files?.[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (ev)=>{
      petPhotoData = ev.target.result;
      preview.innerHTML = `<img src="${petPhotoData}" alt="Preview" />`;
    };
    reader.readAsDataURL(file);
  });
  
  form.addEventListener('submit', async (e)=>{
    e.preventDefault();
    
    const name = document.getElementById('pet-name').value.trim();
    if (!name) {
      showToast('Name is required!', 'error');
      return;
    }
    
    const st = getState();
    const newWeight = Number(document.getElementById('pet-weight').value) || null;
    const newRabbit = {
      id: String(Date.now()),
      name,
      breed: document.getElementById('pet-breed').value.trim(),
      birthDate: document.getElementById('pet-birth').value,
      weight: newWeight,
      photoUrl: petPhotoData
    };
    
    // Сохраняем историю веса, если вес указан
    let updatedWeights = st.weights;
    if (newWeight !== null) {
      const today = new Date().toISOString().slice(0, 10);
      const weightEntry = {
        id: String(Date.now() + 1),
        rabbitId: newRabbit.id,
        date: today,
        grams: newWeight
      };
      updatedWeights = [...st.weights, weightEntry];
    }
    
    setState({ 
      rabbits: [...st.rabbits, newRabbit],
      weights: updatedWeights
    });
    await saveAll(getState());
    
    showToast(`${name} added successfully!`, 'success');
    petPhotoData = null;
    form.reset();
    preview.innerHTML = '<span class="photo-placeholder">📷<br>Tap to add photo</span>';
    
    setTimeout(()=>{
      location.hash = '#/pets';
    }, 1000);
  });
  
  document.getElementById('btn-cancel-pet')?.addEventListener('click', ()=>{
    location.hash = '#/pets';
  });
}

// ========== pages/pet-details.js ==========
let editPetPhotoData = null;
let currentPetId = null;
let petDetailsInitialized = false;

function mountPetDetails(){
  const hash = location.hash;
  const params = new URLSearchParams(hash.split('?')[1] || '');
  currentPetId = params.get('id');
  
  if (!currentPetId) {
    location.hash = '#/pets';
    return;
  }
  
  const st = getState();
  const rabbit = st.rabbits.find(r=>r.id === currentPetId);
  
  if (!rabbit) {
    showToast('Rabbit not found!', 'error');
    location.hash = '#/pets';
    return;
  }
  
  // Populate form
  document.getElementById('edit-pet-name').value = rabbit.name || '';
  document.getElementById('edit-pet-breed').value = rabbit.breed || '';
  document.getElementById('edit-pet-birth').value = rabbit.birthDate || '';
  document.getElementById('edit-pet-weight').value = rabbit.weight || '';
  
  const preview = document.getElementById('edit-photo-preview');
  if (rabbit.photoUrl){
    preview.innerHTML = `<img src="${rabbit.photoUrl}" alt="Preview" />`;
    editPetPhotoData = rabbit.photoUrl;
  } else {
    preview.innerHTML = '<span class="photo-placeholder">📷<br>Tap to change photo</span>';
  }
  
  if (!petDetailsInitialized){
    // Photo upload
    const photoInput = document.getElementById('edit-pet-photo');
    photoInput?.addEventListener('change', (e)=>{
      const file = e.target.files?.[0];
      if (!file) return;
      
      const reader = new FileReader();
      reader.onload = (ev)=>{
        editPetPhotoData = ev.target.result;
        preview.innerHTML = `<img src="${editPetPhotoData}" alt="Preview" />`;
      };
      reader.readAsDataURL(file);
    });
    
    // Save changes
    const form = document.getElementById('edit-pet-form');
    form?.addEventListener('submit', async (e)=>{
      e.preventDefault();
      
      const name = document.getElementById('edit-pet-name').value.trim();
      if (!name) {
        showToast('Name is required!', 'error');
        return;
      }
      
      const st = getState();
      const idx = st.rabbits.findIndex(r=>r.id === currentPetId);
      if (idx >= 0){
        const oldWeight = st.rabbits[idx].weight;
        const newWeight = Number(document.getElementById('edit-pet-weight').value) || null;
        
        st.rabbits[idx] = {
          ...st.rabbits[idx],
          name,
          breed: document.getElementById('edit-pet-breed').value.trim(),
          birthDate: document.getElementById('edit-pet-birth').value,
          weight: newWeight,
          photoUrl: editPetPhotoData
        };
        
        // Сохраняем историю веса, если вес изменился
        if (newWeight !== null && newWeight !== oldWeight) {
          const today = new Date().toISOString().slice(0, 10);
          const weightEntry = {
            id: String(Date.now()),
            rabbitId: currentPetId,
            date: today,
            grams: newWeight
          };
          setState({ 
            rabbits: st.rabbits,
            weights: [...st.weights, weightEntry]
          });
        } else {
          setState({ rabbits: st.rabbits });
        }
        
        await saveAll(getState());
        
        showToast(`${name} updated!`, 'success');
        setTimeout(()=>{
          location.hash = '#/pets';
        }, 1000);
      }
    });
    
    // Delete
    const deleteBtn = document.getElementById('btn-delete-pet');
    deleteBtn?.addEventListener('click', async (e)=>{
      e.preventDefault();
      
      const st = getState();
      const rabbit = st.rabbits.find(r=>r.id === currentPetId);
      if (!rabbit) {
        showToast('Rabbit not found!', 'error');
        return;
      }
      
      const confirmed = await showConfirm(
        'Delete Rabbit', 
        `Delete ${rabbit.name}? This cannot be undone!`
      );
      if (!confirmed) return;
      
      const newSt = getState();
      const filtered = newSt.rabbits.filter(r=>r.id !== currentPetId);
      setState({ rabbits: filtered });
      await saveAll(getState());
      
      showToast(`${rabbit.name} deleted`, 'info');
      setTimeout(()=>{
        location.hash = '#/pets';
      }, 800);
    });
    
    // Back button
    document.getElementById('btn-back-pets')?.addEventListener('click', ()=>{
      location.hash = '#/pets';
    });
    
    petDetailsInitialized = true;
  }
}

// ========== pages/tasks.js ==========
function mountTasks(){
  const ul = document.getElementById('tasks-list');
  if (!ul) return;
  const st = getState();
  const today = formatDate();
  ul.innerHTML = '';
  st.tasks.forEach(t=>{
    const li = document.createElement('li');
    const left = document.createElement('span');
    left.textContent = `${t.title}`;
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = st.careLogs.some(l=>l.date===today && l.taskId===t.id && l.done);
    li.append(left, input);
    ul.append(li);
  });
}

// ========== pages/weights.js ==========
let chart;
let weightsInitialized = false;

function mountWeights(){
  const form = document.getElementById('weight-form');
  const input = document.getElementById('weight-input');
  const canvas = document.getElementById('weight-chart');
  if (!form || !input || !canvas) return;

  if (!weightsInitialized) {
    form.addEventListener('submit', async (e)=>{
      e.preventDefault();
      const grams = Number(input.value);
      if (!grams) return;
      const st = getState();
      const entry = { id: String(Date.now()), rabbitId: 'default', date: new Date().toISOString().slice(0,10), grams };
      setState({ weights: [...st.weights, entry] });
      await saveAll(getState());
      input.value = '';
      drawWeightChart();
    });
    weightsInitialized = true;
  }

  drawWeightChart();
}

function drawWeightChart(){
  const ctx = document.getElementById('weight-chart');
  if (!ctx || !window.Chart) return;
  const list = getState().weights.slice(-30);
  const labels = list.map(e=>e.date);
  const data = list.map(e=>e.grams);
  if (chart) chart.destroy();
  chart = new Chart(ctx, {
    type:'line',
    data:{ labels, datasets:[{ label:'Weight (g)', data, borderColor:'#5BC8FF', backgroundColor:'rgba(91,200,255,.2)', tension:.25, fill:true }] },
    options:{ responsive:true, maintainAspectRatio:false, scales:{ y:{ beginAtZero:false } } }
  });
}

// ========== pages/tips.js ==========
const FAQ = [
  { id:1, q:'What vegetables can rabbits eat?', a:'Base diet is hay. Vegetables: carrot as a treat, greens in moderation. Avoid onions/potatoes.' },
  { id:2, q:'How often to clean the habitat?', a:'Replace bedding and water daily; deep clean at least once a week.' },
  { id:3, q:'Dwarf rabbit normal weight?', a:'Typically 900–1600 g. Check breed/age specifics and body condition, not only weight.' },
  { id:4, q:'Signs of stress in rabbits', a:'Hiding, loss of appetite, teeth grinding, aggression. Provide shelter and calm environment.' }
];

let mini;
let tipsInitialized = false;

function mountTips(){
  const form = document.getElementById('chat-form');
  const input = document.getElementById('chat-text');
  const log = document.getElementById('chat-log');
  if (!form || !input || !log) return;

  if (!tipsInitialized && window.MiniSearch) {
    mini = new MiniSearch({ fields:['q','a'], storeFields:['q','a'] });
    mini.addAll(FAQ);

    form.addEventListener('submit', async (e)=>{
      e.preventDefault();
      const text = input.value.trim();
      if (!text) return;
      pushMsg('user', text);
      input.value='';

      const s = mini.search(text, { prefix:true, fuzzy:0.2 });
      if (s.length){
        pushMsg('bot', s[0].a);
      } else if (getState().settings.hfToken){
        pushMsg('bot', 'Thinking… Meanwhile: base diet is hay, fresh water, and cleanliness.');
      } else {
        pushMsg('bot', 'Not in local tips yet. Try: "how to clean habitat?"');
      }
    });
    tipsInitialized = true;
  }
}

function pushMsg(role, text){
  const log = document.getElementById('chat-log');
  const div = document.createElement('div');
  div.className = `chat-msg ${role}`;
  div.textContent = text;
  log.append(div);
  log.scrollTop = log.scrollHeight;
}

// ========== pages/statistics.js ==========
let statisticsCharts = {};
let statisticsInitialized = false;

function destroyAllCharts(){
  Object.values(statisticsCharts).forEach(chart => {
    if (chart) chart.destroy();
  });
  statisticsCharts = {};
}

function mountStatistics(){
  destroyAllCharts();
  
  const st = getState();
  
  // Helper: форматирование даты для отображения
  const formatDateDisplay = (dateStr) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };
  
  // Helper: получение последних N дней
  const getLastNDays = (n) => {
    const days = [];
    for (let i = n - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      days.push(formatDate(d));
    }
    return days;
  };
  
  // ========== Block 1: Total Weight Over Time ==========
  const totalWeightCanvas = document.getElementById('weight-chart-total');
  if (totalWeightCanvas) {
    const weightsByDate = {};
    st.weights.forEach(entry => {
      if (!weightsByDate[entry.date]) weightsByDate[entry.date] = [];
      weightsByDate[entry.date].push(entry.grams);
    });
    
    const dates = Object.keys(weightsByDate).sort();
    const totalWeights = dates.map(date => weightsByDate[date].reduce((sum, w) => sum + w, 0));
    const formattedDates = dates.map(formatDateDisplay);
    
    statisticsCharts.totalWeight = new Chart(totalWeightCanvas.getContext('2d'), {
      type: 'line',
      data: {
        labels: formattedDates,
        datasets: [{
          label: 'Total Weight (grams)',
          data: totalWeights,
          borderColor: '#FF7A1A',
          backgroundColor: 'rgba(255, 122, 26, 0.1)',
          borderWidth: 3,
          pointRadius: 4,
          tension: 0.4,
          fill: true
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: {
          legend: { display: true, position: 'top' },
          tooltip: {
            callbacks: {
              label: (ctx) => `Total: ${ctx.parsed.y.toLocaleString()}g`
            }
          }
        },
        scales: {
          y: { beginAtZero: false, title: { display: true, text: 'Weight (grams)' } },
          x: { title: { display: true, text: 'Date' } }
        }
      }
    });
  }
  
  // ========== Block 2: Individual Rabbit Weight ==========
  const individualWeightCanvas = document.getElementById('weight-chart-individual');
  if (individualWeightCanvas && st.rabbits.length > 0) {
    const rabbitWeights = {};
    st.rabbits.forEach(rabbit => {
      rabbitWeights[rabbit.id] = {};
    });
    
    st.weights.forEach(entry => {
      if (rabbitWeights[entry.rabbitId]) {
        if (!rabbitWeights[entry.rabbitId][entry.date]) {
          rabbitWeights[entry.rabbitId][entry.date] = entry.grams;
        }
      }
    });
    
    const allDates = new Set();
    Object.values(rabbitWeights).forEach(weights => {
      Object.keys(weights).forEach(date => allDates.add(date));
    });
    const sortedDates = Array.from(allDates).sort();
    const formattedDates = sortedDates.map(formatDateDisplay);
    
    const colors = ['#FF7A1A', '#5BC8FF', '#38E1AE', '#5E3AFF', '#FF9D57'];
    const datasets = st.rabbits.map((rabbit, idx) => {
      const data = sortedDates.map(date => rabbitWeights[rabbit.id][date] || null);
      return {
        label: rabbit.name,
        data,
        borderColor: colors[idx % colors.length],
        backgroundColor: colors[idx % colors.length] + '20',
        borderWidth: 2,
        pointRadius: 3,
        tension: 0.4
      };
    });
    
    statisticsCharts.individualWeight = new Chart(individualWeightCanvas.getContext('2d'), {
      type: 'line',
      data: { labels: formattedDates, datasets },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: {
          legend: { display: true, position: 'top' },
          tooltip: {
            callbacks: {
              label: (ctx) => `${ctx.dataset.label}: ${ctx.parsed.y ? ctx.parsed.y.toLocaleString() + 'g' : 'N/A'}`
            }
          }
        },
        scales: {
          y: { beginAtZero: false, title: { display: true, text: 'Weight (grams)' } },
          x: { title: { display: true, text: 'Date' } }
        }
      }
    });
  }
  
  // ========== Block 3: Task Completion Statistics ==========
  const taskCompletionCanvas = document.getElementById('task-completion-chart');
  if (taskCompletionCanvas) {
    const last30Days = getLastNDays(30);
    const taskStats = {};
    
    st.tasks.forEach(task => {
      const completed = st.careLogs.filter(log => 
        last30Days.includes(log.date) && log.taskId === task.id && log.done
      ).length;
      const total = last30Days.length;
      taskStats[task.title] = { completed, total, percent: total > 0 ? (completed / total * 100) : 0 };
    });
    
    const labels = Object.keys(taskStats);
    const percentages = labels.map(task => taskStats[task].percent);
    const colors = ['#FF7A1A', '#5BC8FF', '#38E1AE', '#5E3AFF', '#FF9D57', '#B0B0B0'];
    
    statisticsCharts.taskCompletion = new Chart(taskCompletionCanvas.getContext('2d'), {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'Completion %',
          data: percentages,
          backgroundColor: labels.map((_, i) => colors[i % colors.length]),
          borderColor: labels.map((_, i) => colors[i % colors.length]),
          borderWidth: 2
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => `${ctx.parsed.y.toFixed(1)}% (${taskStats[labels[ctx.dataIndex]].completed}/${taskStats[labels[ctx.dataIndex]].total} days)`
            }
          }
        },
        scales: {
          y: { beginAtZero: true, max: 100, title: { display: true, text: 'Completion %' } },
          x: { title: { display: true, text: 'Task' } }
        }
      }
    });
  }
  
  // ========== Block 4: Care Score Trend ==========
  const careScoreCanvas = document.getElementById('care-score-chart');
  if (careScoreCanvas) {
    const last30Days = getLastNDays(30);
    const scores = last30Days.map(date => dailyScore(st, date));
    const formattedDates = last30Days.map(formatDateDisplay);
    
    statisticsCharts.careScore = new Chart(careScoreCanvas.getContext('2d'), {
      type: 'line',
      data: {
        labels: formattedDates,
        datasets: [{
          label: 'Care Score',
          data: scores,
          borderColor: '#38E1AE',
          backgroundColor: 'rgba(56, 225, 174, 0.1)',
          borderWidth: 3,
          pointRadius: 4,
          pointBackgroundColor: scores.map(s => s >= 100 ? '#38E1AE' : s >= 70 ? '#5BC8FF' : s >= 50 ? '#FF7A1A' : '#B0B0B0'),
          tension: 0.4,
          fill: true
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: {
          legend: { display: true, position: 'top' },
          tooltip: {
            callbacks: {
              label: (ctx) => `Score: ${ctx.parsed.y}%`
            }
          }
        },
        scales: {
          y: { beginAtZero: true, max: 100, title: { display: true, text: 'Score %' } },
          x: { title: { display: true, text: 'Date' } }
        }
      }
    });
  }
  
  // ========== Block 5: Activity Calendar ==========
  const activityCalendar = document.getElementById('activity-calendar');
  if (activityCalendar) {
    activityCalendar.innerHTML = '';
    const last30Days = getLastNDays(30);
    
    last30Days.forEach((date, idx) => {
      const dayEl = document.createElement('div');
      dayEl.className = 'activity-day';
      const score = dailyScore(st, date);
      const completedTasks = st.careLogs.filter(l => l.date === date && l.done).length;
      const totalTasks = st.tasks.length;
      
      let heatLevel = 0;
      if (completedTasks === totalTasks && score >= 100) {
        heatLevel = 'high';
      } else if (completedTasks >= totalTasks * 0.7) {
        heatLevel = 5;
      } else if (completedTasks >= totalTasks * 0.5) {
        heatLevel = 4;
      } else if (completedTasks >= totalTasks * 0.3) {
        heatLevel = 3;
      } else if (completedTasks > 0) {
        heatLevel = 2;
      } else {
        heatLevel = 1;
      }
      
      dayEl.className = `activity-day heat-${heatLevel}`;
      dayEl.title = `${formatDateDisplay(date)}: ${score}% (${completedTasks}/${totalTasks} tasks)`;
      dayEl.textContent = new Date(date).getDate();
      activityCalendar.appendChild(dayEl);
    });
  }
  
  // ========== Block 6: Streak Statistics ==========
  const currentStreakEl = document.getElementById('current-streak');
  const maxStreakEl = document.getElementById('max-streak');
  const streakChartCanvas = document.getElementById('streak-chart');
  
  if (currentStreakEl) {
    const current = streakDays(st);
    currentStreakEl.textContent = current;
  }
  
  if (maxStreakEl) {
    let maxStreak = 0;
    let currentStreak = 0;
    const last60Days = getLastNDays(60);
    
    last60Days.forEach(date => {
      const score = dailyScore(st, date);
      if (score >= 70) {
        currentStreak++;
        maxStreak = Math.max(maxStreak, currentStreak);
      } else {
        currentStreak = 0;
      }
    });
    
    maxStreakEl.textContent = maxStreak;
  }
  
  if (streakChartCanvas) {
    const last30Days = getLastNDays(30);
    const streakData = [];
    let currentStreak = 0;
    
    last30Days.forEach(date => {
      const score = dailyScore(st, date);
      if (score >= 70) {
        currentStreak++;
      } else {
        currentStreak = 0;
      }
      streakData.push(currentStreak);
    });
    
    statisticsCharts.streak = new Chart(streakChartCanvas.getContext('2d'), {
      type: 'line',
      data: {
        labels: last30Days.map(formatDateDisplay),
        datasets: [{
          label: 'Streak',
          data: streakData,
          borderColor: '#5BC8FF',
          backgroundColor: 'rgba(91, 200, 255, 0.1)',
          borderWidth: 2,
          pointRadius: 3,
          tension: 0.4,
          fill: true
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: {
          legend: { display: true, position: 'top' },
          tooltip: {
            callbacks: {
              label: (ctx) => `Streak: ${ctx.parsed.y} days`
            }
          }
        },
        scales: {
          y: { beginAtZero: true, title: { display: true, text: 'Days' } },
          x: { title: { display: true, text: 'Date' } }
        }
      }
    });
  }
  
  // ========== Block 7: Mood Distribution ==========
  const moodDistCanvas = document.getElementById('mood-distribution-chart');
  if (moodDistCanvas) {
    const last30Days = getLastNDays(30);
    const moodCounts = { happy: 0, energetic: 0, calm: 0, tired: 0, sad: 0 };
    
    last30Days.forEach(date => {
      const score = dailyScore(st, date);
      const mood = moodFromScore(score);
      moodCounts[mood] = (moodCounts[mood] || 0) + 1;
    });
    
    const labels = Object.keys(moodCounts).filter(m => moodCounts[m] > 0);
    const data = labels.map(m => moodCounts[m]);
    const colors = {
      happy: '#38E1AE',
      energetic: '#FF7A1A',
      calm: '#5BC8FF',
      tired: '#B0B0B0',
      sad: '#8884FF'
    };
    
    statisticsCharts.moodDist = new Chart(moodDistCanvas.getContext('2d'), {
      type: 'doughnut',
      data: {
        labels: labels.map(l => l.charAt(0).toUpperCase() + l.slice(1)),
        datasets: [{
          data,
          backgroundColor: labels.map(l => colors[l]),
          borderWidth: 2,
          borderColor: '#fff'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: {
          legend: { display: true, position: 'bottom' },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const total = data.reduce((a, b) => a + b, 0);
                const percent = ((ctx.parsed / total) * 100).toFixed(1);
                return `${ctx.label}: ${ctx.parsed} days (${percent}%)`;
              }
            }
          }
        }
      }
    });
  }
  
  // ========== Block 8: Task Completion Rate Over Time ==========
  const taskRateCanvas = document.getElementById('task-rate-chart');
  if (taskRateCanvas) {
    const last30Days = getLastNDays(30);
    const formattedDates = last30Days.map(formatDateDisplay);
    
    const datasets = st.tasks.map((task, idx) => {
      const data = last30Days.map(date => {
        const log = st.careLogs.find(l => l.date === date && l.taskId === task.id);
        return log && log.done ? 1 : 0;
      });
      
      const colors = ['#FF7A1A', '#5BC8FF', '#38E1AE', '#5E3AFF', '#FF9D57', '#B0B0B0'];
      return {
        label: task.title,
        data,
        borderColor: colors[idx % colors.length],
        backgroundColor: colors[idx % colors.length] + '40',
        borderWidth: 2,
        pointRadius: 2,
        tension: 0.4
      };
    });
    
    statisticsCharts.taskRate = new Chart(taskRateCanvas.getContext('2d'), {
      type: 'line',
      data: { labels: formattedDates, datasets },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: {
          legend: { display: true, position: 'top' },
          tooltip: {
            callbacks: {
              label: (ctx) => `${ctx.dataset.label}: ${ctx.parsed.y === 1 ? 'Done' : 'Not done'}`
            }
          }
        },
        scales: {
          y: { 
            beginAtZero: true, 
            max: 1,
            ticks: {
              stepSize: 1,
              callback: (value) => value === 1 ? 'Done' : ''
            },
            title: { display: true, text: 'Status' }
          },
          x: { title: { display: true, text: 'Date' } }
        }
      }
    });
  }
  
  statisticsInitialized = true;
}

// ========== pages/settings.js ==========
function mountSettings(){}

// ========== pages/profile.js ==========
function mountProfile(){}

// ========== app.js ==========
function placeholderForMood(mood){
  const color = mood==='happy'? '#38E1AE' : mood==='energetic'? '#FF7A1A' : mood==='calm'? '#5BC8FF' : mood==='tired'? '#B0B0B0' : '#8884FF';
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='96' height='96'><defs><radialGradient id='g' cx='30%' cy='30%'><stop offset='0%' stop-color='${color}' stop-opacity='1'/><stop offset='100%' stop-color='${color}' stop-opacity='0.15'/></radialGradient></defs><rect rx='16' ry='16' width='96' height='96' fill='url(#g)'/></svg>`;
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
}

async function boot(){
  await initStorage();
  const data = await loadAll();
  if (data) setState(data);

  const score = 0;
  setState({ ui: { ...getState().ui, score, mood: moodFromScore(score) }});

  document.getElementById('btn-export')?.addEventListener('click', async ()=>{
    const blob = await exportJson();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'rabbyt-road-data.json'; a.click();
    URL.revokeObjectURL(url);
  });

  const inputImport = document.getElementById('input-import');
  inputImport?.addEventListener('change', async (e)=>{
    const file = e.target.files?.[0]; if(!file) return;
    const text = await file.text();
    await importJson(text);
    location.reload();
  });

  document.getElementById('save-hf')?.addEventListener('click', async ()=>{
    const token = document.getElementById('hf-token')?.value.trim();
    const s = getState();
    s.settings.hfToken = token;
    await saveAll(s);
    showToast('HF token saved!', 'success');
  });

  document.getElementById('btn-reset')?.addEventListener('click', async ()=>{
    showToast('Clearing all data...', 'info');
    setTimeout(async ()=>{
      await localforage.clear();
      location.reload();
    }, 1000);
  });

  subscribe((st)=>{
    const mood = st.ui?.mood || 'happy';
    const avatar = document.getElementById('avatar-img');
    if (avatar){
      avatar.onerror = ()=>{ avatar.src = placeholderForMood(mood); };
      avatar.src = `./assets/avatars/${mood}.png`;
    }
    const label = document.getElementById('mood-label');
    if (label) label.textContent = mood;
  });

  // Save button
  document.getElementById('btn-save')?.addEventListener('click', saveDayTasks);

  // Mount pages based on route
  const mountPage = (route) => {
    if (route === 'dashboard') mountDashboard();
    else if (route === 'calendar') mountCalendar();
    else if (route === 'pets') mountPets();
    else if (route === 'statistics') mountStatistics();
    else if (route === 'add-pet') mountAddPet();
    else if (route === 'pet-details') mountPetDetails();
  };

  initRouter((route)=>{
    // Show/hide bottom bar based on route
    const bottomBar = document.querySelector('.bottom-bar');
    if (bottomBar) {
      bottomBar.style.display = route === 'dashboard' ? 'flex' : 'none';
    }
    
    // Hide tabbar on add-pet and pet-details pages
    const tabbar = document.querySelector('.tabbar');
    if (tabbar) {
      tabbar.style.display = (route === 'add-pet' || route === 'pet-details') ? 'none' : 'grid';
    }
    
    mountPage(route);
  });
}

// Start app when DOM ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}

