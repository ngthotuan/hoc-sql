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

/** Gắn class `is-done` cho mọi phần tử có data-lesson-id của bài đã học xong. */
export function markDone(root: ParentNode = document) {
  root.querySelectorAll<HTMLElement>('[data-lesson-id]').forEach((el) => {
    el.classList.toggle('is-done', isDone(el.dataset.lessonId!));
  });
}
