export function moodFromScore(score){
  if (score>=85) return 'happy';
  if (score>=70) return 'energetic';
  if (score>=50) return 'calm';
  if (score>=30) return 'tired';
  return 'sad';
}

export function formatDate(d=new Date()){
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).toISOString().slice(0,10);
}

export function dailyScore(state, dateStr){
  const date = dateStr || formatDate();
  const logs = state.careLogs.filter(l=>l.date===date && l.done);
  const mandatory = state.tasks.filter(t=>t.mandatory);
  const sumMand = mandatory.reduce((s,t)=>s+t.weight,0) || 1;
  const doneWeight = mandatory
    .filter(t=>logs.some(l=>l.taskId===t.id))
    .reduce((s,t)=>s+t.weight,0);
  return Math.round((doneWeight / sumMand) * 100);
}

export function streakDays(state, minScore=70){
  let days = 0;
  for (let i=0;i<30;i++){
    const d = new Date(); d.setDate(d.getDate()-i);
    const score = dailyScore(state, formatDate(d));
    if (score>=minScore) days++; else break;
  }
  return days;
}
