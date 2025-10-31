import { getState, setState } from '../state.js';
import { saveAll } from '../storage.js';
import { dailyScore, formatDate, moodFromScore, streakDays } from '../scoring.js';

let initialized = false;

export function mount(){
  render();
  if (!initialized) {
    initialized = true;
  }
}

function render(){
  const ul = document.getElementById('today-task-list');
  if (!ul) return;
  ul.innerHTML = '';
  const st = getState();
  const today = formatDate();
  st.tasks.forEach(t=>{
    const li = document.createElement('li');
    const label = document.createElement('span');
    label.textContent = t.title;
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = st.careLogs.some(l=>l.date===today && l.taskId===t.id && l.done);
    input.addEventListener('change', async ()=>{
      toggleTask(t.id, input.checked);
      await refreshKpis();
    });
    li.append(label, input);
    ul.append(li);
  });
  refreshKpis();
}

function toggleTask(taskId, done){
  const st = getState();
  const today = formatDate();
  const idx = st.careLogs.findIndex(l=>l.date===today && l.taskId===taskId);
  if (idx>=0){
    st.careLogs[idx] = { ...st.careLogs[idx], done };
  } else {
    st.careLogs.push({ id:String(Date.now()+Math.random()), rabbitId:'default', taskId, date:today, done });
  }
  setState({ careLogs: st.careLogs });
  saveAll(getState());
}

async function refreshKpis(){
  const st = getState();
  const score = dailyScore(st);
  const mood = moodFromScore(score);
  const streak = streakDays(st);
  setState({ ui: { ...st.ui, score, mood, streak } });
  // визуализация
  const ring = document.getElementById('score-ring');
  if (ring){
    const deg = Math.round(360 * (score/100));
    ring.style.background = `conic-gradient(var(--mint) 0deg, var(--mint) ${deg}deg, rgba(0,0,0,.08) ${deg}deg 360deg)`;
  }
  const moodLabel = document.getElementById('mood-label');
  if (moodLabel) moodLabel.textContent = mood;
  const streakLabel = document.getElementById('streak-label');
  if (streakLabel) streakLabel.textContent = `${streak}-day streak`;
}
