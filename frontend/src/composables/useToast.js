import { reactive } from 'vue';

export const toasts = reactive([]);
let id = 0;
export function toast(message, type = 'success') {
  id += 1;
  const entry = { id, message, type };
  toasts.push(entry);
  setTimeout(() => {
    const idx = toasts.findIndex((t) => t.id === entry.id);
    if (idx !== -1) toasts.splice(idx, 1);
  }, 4200);
}
