import { initRouter } from './router.js';
import { getState, setState, subscribe } from './state.js';
import { initStorage, loadAll, saveAll, exportJson, importJson } from './storage.js';
import { moodFromScore } from './scoring.js';

import { mount as mountDashboard } from './pages/dashboard.js';
import { mount as mountTasks } from './pages/tasks.js';
import { mount as mountWeights } from './pages/weights.js';
import { mount as mountTips } from './pages/tips.js';
import { mount as mountSettings } from './pages/settings.js';
import { mount as mountProfile } from './pages/profile.js';

function placeholderForMood(mood){
  // simple SVG data URL with gradient-like color per mood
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
    const token = document.getElementById('hf-token').value.trim();
    const s = getState();
    s.settings.hfToken = token;
    await saveAll(s);
    alert('HF token saved.');
  });

  subscribe((st)=>{
    const mood = st.ui?.mood || 'happy';
    const avatar = document.getElementById('avatar-img');
    if (avatar){
      avatar.onerror = ()=>{ avatar.src = placeholderForMood(mood); };
      avatar.src = `./assets/avatars/${mood}.svg`;
    }
    const label = document.getElementById('mood-label');
    if (label) label.textContent = mood;
  });

  // mount pages on route change
  const mountPage = (route) => {
    if (route === 'dashboard') mountDashboard();
    else if (route === 'tasks') mountTasks();
    else if (route === 'weights') mountWeights();
    else if (route === 'tips') mountTips();
    else if (route === 'settings') mountSettings();
    else if (route === 'profile') mountProfile();
  };

  initRouter((route)=>{
    mountPage(route);
  });
}

boot();

