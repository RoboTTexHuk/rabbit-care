import { getState, setState } from '../state.js';
import { saveAll } from '../storage.js';

let chart;
let initialized = false;

export function mount(){
  const form = document.getElementById('weight-form');
  const input = document.getElementById('weight-input');
  const canvas = document.getElementById('weight-chart');
  if (!form || !input || !canvas) return;

  if (!initialized) {
    form.addEventListener('submit', async (e)=>{
      e.preventDefault();
      const grams = Number(input.value);
      if (!grams) return;
      const st = getState();
      const entry = { id: String(Date.now()), rabbitId: 'default', date: new Date().toISOString().slice(0,10), grams };
      setState({ weights: [...st.weights, entry] });
      await saveAll(getState());
      input.value = '';
      draw();
    });
    initialized = true;
  }

  draw();
}

function draw(){
  const ctx = document.getElementById('weight-chart');
  if (!ctx) return;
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

