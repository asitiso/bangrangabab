import { createState, validateState } from './state.mjs';
export function loadState(storage) {
  let raw;
  try {
    raw = storage.getItem('adventure.save.v2');
    if (!raw) return { status: 'new', state: createState(), raw: null };
    const state = JSON.parse(raw);
    if (!validateState(state).ok) throw Error();
    return { status: 'ready', state, raw };
  } catch {
    return { status: raw ? 'corrupt' : 'unavailable', state: null, raw };
  }
}
export function commitState(storage, state) {
  const v = validateState(state);
  if (!v.ok) return { ok: false, error: v.reason };
  try {
    storage.setItem('adventure.save.v2', JSON.stringify(state));
    return { ok: true, error: null };
  } catch {
    return { ok: false, error: '저장하지 못했어요. 저장 공간을 확인해 주세요.' };
  }
}
