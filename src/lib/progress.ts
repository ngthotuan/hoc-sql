// Tiến độ học, lưu trong localStorage của trình duyệt (chỉ chạy phía client).
//   done:<id bài>  = '1'                 bài đã đánh dấu học xong
//   last           = {"id","url","title"}  bài mở gần nhất (mọi lộ trình)
//   last:<lộ trình> = như trên, riêng từng lộ trình
// Mọi lệnh đọc/ghi bọc try/catch: trình duyệt chặn lưu trữ thì trang vẫn chạy, chỉ không nhớ.

export interface LastLesson {
  id: string;
  url: string;
  title: string;
}

const get = (k: string) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const set = (k: string, v: string | null) => {
  try {
    if (v === null) localStorage.removeItem(k);
    else localStorage.setItem(k, v);
  } catch {
    /* bỏ qua */
  }
};

export const isDone = (id: string) => get(`done:${id}`) === '1';
export const setDone = (id: string, done: boolean) => set(`done:${id}`, done ? '1' : null);

export function lastLesson(track?: string): LastLesson | null {
  const raw = get(track ? `last:${track}` : 'last');
  if (!raw) return null;
  try {
    const v = JSON.parse(raw);
    return v && typeof v.url === 'string' && typeof v.title === 'string' ? v : null;
  } catch {
    return null;
  }
}

export function setLast(lesson: LastLesson) {
  const v = JSON.stringify(lesson);
  set('last', v);
  set(`last:${lesson.id.split('/')[0]}`, v);
}

/** Số bài tập đã giải của một bài (khóa `ex:<đường dẫn bài>#…` do Exercise.tsx ghi). */
export function solvedCount(url: string) {
  let n = 0;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)!;
      if (k.startsWith(`ex:${url}#`) && localStorage.getItem(k) === '1') n++;
    }
  } catch {
    /* bỏ qua */
  }
  return n;
}

/** Mọi khóa tiến độ (bài đã học, bài tập đã giải, bài mở gần nhất), để xuất/nhập. */
const PROGRESS_KEY = /^(done:|ex:|last(:|$))/;
export function exportProgress(): Record<string, string> {
  const out: Record<string, string> = {};
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)!;
      if (PROGRESS_KEY.test(k)) out[k] = localStorage.getItem(k)!;
    }
  } catch {
    /* bỏ qua */
  }
  return out;
}
/** Gộp tiến độ từ file vào máy này (không xóa gì đang có). Trả về số khóa đã nạp. */
export function importProgress(data: unknown): number {
  if (!data || typeof data !== 'object') throw new Error('File không đúng định dạng');
  const entries = Object.entries((data as { progress?: unknown }).progress ?? data).filter(
    ([k, v]) => PROGRESS_KEY.test(k) && typeof v === 'string',
  ) as [string, string][];
  if (entries.length === 0) throw new Error('File không có dữ liệu tiến độ');
  for (const [k, v] of entries) {
    // Bài mở gần nhất: giữ của máy này nếu đã có
    if (k.startsWith('last') && get(k) !== null) continue;
    set(k, v);
  }
  return entries.length;
}
export function clearProgress() {
  for (const k of Object.keys(exportProgress())) set(k, null);
}

/** Gắn class `is-done` cho mọi phần tử có data-lesson-id của bài đã học xong. */
export function markDone(root: ParentNode = document) {
  root.querySelectorAll<HTMLElement>('[data-lesson-id]').forEach((el) => {
    el.classList.toggle('is-done', isDone(el.dataset.lessonId!));
  });
}
