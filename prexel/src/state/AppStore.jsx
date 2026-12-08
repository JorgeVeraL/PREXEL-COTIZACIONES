import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { getAll, getOne, putOne, putMany, removeOne, replaceStores } from '../storage/db.js';
import { loadLocal, saveSettingsLocal, savePrefsLocal, saveCountersLocal } from '../storage/local.js';
import { uid, formatFolio, parseFolio } from '../utils/format.js';
import { todayISO } from '../utils/dates.js';
import { dueDateFor } from '../modules/quotes/quoteModel.js';
import { buildBackup } from '../modules/backup/backup.js';
import { downloadBlob } from '../utils/download.js';

const Ctx = createContext(null);
export const useStore = () => useContext(Ctx);

// Último número usado por año: máximo entre el contador guardado y los folios existentes.
function highestSeq(counters, quotes, year) {
  const stored = counters.find((c) => c.year === year)?.last || 0;
  const fromQuotes = quotes.reduce((m, q) => {
    const p = parseFolio(q.folio);
    return p && p.year === year ? Math.max(m, p.seq) : m;
  }, 0);
  return Math.max(stored, fromQuotes);
}

export function AppStoreProvider({ children }) {
  const [state, setState] = useState({ ready: false, error: null, settings: null, prefs: null, quotes: [], clients: [], logo: null, counters: [] });
  const ref = useRef(state);
  ref.current = state;
  const patch = useCallback((p) => setState((s) => ({ ...s, ...p })), []);

  useEffect(() => {
    (async () => {
      try {
        const local = loadLocal();
        const [quotes, clients, logo] = await Promise.all([getAll('quotes'), getAll('clients'), getOne('assets', 'logo')]);
        // Reconcilia contadores con los folios realmente existentes (nunca baja un contador).
        const years = new Set([...local.counters.map((c) => c.year), ...quotes.map((q) => parseFolio(q.folio)?.year).filter(Boolean)]);
        const counters = [...years].map((year) => ({ year, last: highestSeq(local.counters, quotes, year) })).sort((a, b) => a.year - b.year);
        saveCountersLocal(counters);
        patch({ ready: true, ...local, counters, quotes, clients, logo: logo || null });
        navigator.storage?.persist?.().catch(() => {});
      } catch (err) {
        patch({ ready: true, error: err.message || 'No se pudo abrir el almacenamiento local.' });
      }
    })();
  }, [patch]);

  const actions = useMemo(() => {
    const saveSettings = (settings) => { saveSettingsLocal(settings); patch({ settings }); };
    const setPrefs = (p) => { const prefs = { ...ref.current.prefs, ...p }; savePrefsLocal(prefs); patch({ prefs }); };

    const setLogo = async (logo) => { await putOne('assets', { key: 'logo', ...logo }); patch({ logo: { key: 'logo', ...logo } }); };
    const removeLogo = async () => { await removeOne('assets', 'logo'); patch({ logo: null }); };

    const saveClient = async (data) => {
      const now = new Date().toISOString();
      const existing = data.id ? ref.current.clients.find((c) => c.id === data.id) : null;
      const client = { id: data.id || uid(), name: data.name.trim(), phone: (data.phone || '').trim(), email: (data.email || '').trim(),
        address: (data.address || '').trim(), notes: (data.notes || '').trim(), createdAt: existing?.createdAt || now, updatedAt: now };
      await putOne('clients', client);
      patch({ clients: existing ? ref.current.clients.map((c) => (c.id === client.id ? client : c)) : [...ref.current.clients, client] });
      return client;
    };
    const deleteClient = async (id) => {
      await removeOne('clients', id);
      const affected = ref.current.quotes.filter((q) => q.clientId === id).map((q) => ({ ...q, clientId: null }));
      if (affected.length) await putMany('quotes', affected);
      patch({
        clients: ref.current.clients.filter((c) => c.id !== id),
        quotes: ref.current.quotes.map((q) => (q.clientId === id ? { ...q, clientId: null } : q)),
      });
    };

    // Crea (con folio nuevo) o actualiza (conservando folio) una cotización.
    const saveQuote = async (fields, id) => {
      const now = new Date().toISOString();
      const { quotes, counters } = ref.current;
      const existing = id ? quotes.find((q) => q.id === id) : null;
      let quote;
      if (existing) {
        quote = { ...existing, ...fields, dueDate: dueDateFor(existing.issueDate, fields.validityDays), updatedAt: now };
      } else {
        const year = new Date().getFullYear();
        const seq = highestSeq(counters, quotes, year) + 1;
        const next = [...counters.filter((c) => c.year !== year), { year, last: seq }].sort((a, b) => a.year - b.year);
        saveCountersLocal(next); // se reserva antes de guardar: un folio nunca se reutiliza
        patch({ counters: next });
        const issueDate = todayISO();
        quote = { id: uid(), folio: formatFolio(year, seq), year, seq, ...fields, issueDate,
          dueDate: dueDateFor(issueDate, fields.validityDays), status: 'borrador', createdAt: now, updatedAt: now };
      }
      await putOne('quotes', quote);
      const list = ref.current.quotes;
      patch({ quotes: existing ? list.map((q) => (q.id === quote.id ? quote : q)) : [...list, quote] });
      return quote;
    };
    const duplicateQuote = async (id) => {
      const src = ref.current.quotes.find((q) => q.id === id);
      const { id: _i, folio: _f, year: _y, seq: _s, issueDate: _d, dueDate: _dd, status: _st, createdAt: _c, updatedAt: _u, ...fields } = src;
      return saveQuote(fields, null);
    };
    const setQuoteStatus = async (id, status) => {
      const q = ref.current.quotes.find((x) => x.id === id);
      const updated = { ...q, status, updatedAt: new Date().toISOString() };
      await putOne('quotes', updated);
      patch({ quotes: ref.current.quotes.map((x) => (x.id === id ? updated : x)) });
    };
    const deleteQuote = async (id) => {
      await removeOne('quotes', id); // el contador de folios no retrocede
      patch({ quotes: ref.current.quotes.filter((q) => q.id !== id) });
    };

    const exportBackup = () => {
      const { backup, filename } = buildBackup(ref.current);
      downloadBlob(new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' }), filename);
      setPrefs({ lastBackupAt: new Date().toISOString() });
    };

    // result: salida de mergeBackup/replaceBackup (datos ya validados).
    const applyImport = async (result) => {
      await replaceStores({
        quotes: result.quotes, clients: result.clients,
        assets: result.logo ? [{ key: 'logo', ...result.logo }] : [],
      });
      saveSettingsLocal(result.settings);
      saveCountersLocal(result.counters);
      patch({ quotes: result.quotes, clients: result.clients, logo: result.logo ? { key: 'logo', ...result.logo } : null, settings: result.settings, counters: result.counters });
    };

    return { saveSettings, setPrefs, setLogo, removeLogo, saveClient, deleteClient, saveQuote, duplicateQuote, setQuoteStatus, deleteQuote, exportBackup, applyImport };
  }, [patch]);

  return <Ctx.Provider value={{ ...state, ...actions }}>{children}</Ctx.Provider>;
}
