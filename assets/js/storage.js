const DB_NAME = 'rabbyt-road';

export async function initStorage(){
  if (!window.localforage) throw new Error('localForage CDN не загружен');
  localforage.config({ name: DB_NAME, storeName: 'app' });
}

export async function loadAll(){
  return await localforage.getItem('state');
}

export async function saveAll(state){
  return await localforage.setItem('state', state);
}

export async function exportJson(){
  const data = await loadAll();
  const blob = new Blob([JSON.stringify(data||{}, null, 2)], { type: 'application/json' });
  return blob;
}

export async function importJson(text){
  const obj = JSON.parse(text);
  await saveAll(obj);
}

