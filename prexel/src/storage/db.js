// IndexedDB: cotizaciones, clientes y archivos (logotipo). Sin librerías externas.
export const DB_NAME = 'prexel-cotizaciones';
export const DB_VERSION = 1;
export const STORES = ['quotes', 'clients', 'assets'];

let dbPromise;
export function openDB() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (e) => {
        const db = req.result;
        // Migraciones incrementales: nunca se borran stores existentes.
        if (e.oldVersion < 1) {
          db.createObjectStore('quotes', { keyPath: 'id' });
          db.createObjectStore('clients', { keyPath: 'id' });
          db.createObjectStore('assets', { keyPath: 'key' });
        }
        // if (e.oldVersion < 2) { ... futura migración ... }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
      req.onblocked = () => reject(new Error('La base de datos está bloqueada por otra pestaña.'));
    });
  }
  return dbPromise;
}

async function run(stores, mode, fn) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const t = db.transaction(stores, mode);
    let result;
    t.oncomplete = () => resolve(result);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error || new Error('Transacción cancelada'));
    const out = fn(t);
    if (out) out.onsuccess = () => { result = out.result; };
  });
}

export const getAll = (store) => run(store, 'readonly', (t) => t.objectStore(store).getAll());
export const getOne = (store, key) => run(store, 'readonly', (t) => t.objectStore(store).get(key));
export const putOne = (store, value) => run(store, 'readwrite', (t) => t.objectStore(store).put(value));
export const removeOne = (store, key) => run(store, 'readwrite', (t) => t.objectStore(store).delete(key));

export const putMany = (store, values) =>
  run(store, 'readwrite', (t) => {
    const s = t.objectStore(store);
    values.forEach((v) => s.put(v));
  });

// Reemplaza el contenido completo de varios stores en una sola transacción atómica.
export const replaceStores = (data) =>
  run(Object.keys(data), 'readwrite', (t) => {
    for (const [name, values] of Object.entries(data)) {
      const s = t.objectStore(name);
      s.clear();
      values.forEach((v) => s.put(v));
    }
  });
