// Định dạng đầu ra của mysql client (-vv --table) giống khi gõ tay, dùng chung cho scripts/sql.mjs
// (lấy kết quả mẫu khi viết bài) và scripts/check-mysql-lessons.mjs (CI kiểm lại kết quả mẫu).

// mysql client đo độ rộng cột theo byte nhưng chèn khoảng trắng theo ký tự, nên bảng có chữ tiếng Việt bị lệch.
// Vẽ lại mỗi bảng theo số ký tự; cột căn phải (số) giữ căn phải như mysql client.
export function realign(lines) {
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    if (!/^\+[-+]+\+$/.test(lines[i])) { out.push(lines[i]); continue; }
    const block = [];
    while (i < lines.length && /^[+|]/.test(lines[i])) block.push(lines[i++]);
    i--;
    // Bỏ "| " đầu và " |" cuối rồi tách theo " | ": giữ nguyên khoảng trắng đệm của từng ô để biết ô căn phải.
    const rows = block.filter((l) => l.startsWith('|')).map((l) => l.slice(2, -2).split(' | '));
    // Bảng có ô nhiều dòng (SHOW CREATE TABLE) hoặc không đủ khung: giữ nguyên như mysql client in.
    const wellFormed = rows.length > 0 && block.length === rows.length + 3 && /^\+[-+]+\+$/.test(block.at(-1)) && rows.every((r) => r.length === rows[0].length);
    if (!wellFormed) { out.push(...block); continue; }
    const n = rows[0].length;
    const right = [...Array(n)].map((_, j) => rows.slice(1).some((r) => /^ +\S/.test(r[j] ?? '')));
    const cells = rows.map((r) => r.map((c) => c.trim()));
    const w = [...Array(n)].map((_, j) => Math.max(...cells.map((r) => [...(r[j] ?? '')].length)));
    const pad = (v, j, head) => (right[j] && !head ? ' '.repeat(w[j] - [...v].length) + v : v + ' '.repeat(w[j] - [...v].length));
    const border = '+' + w.map((x) => '-'.repeat(x + 2)).join('+') + '+';
    out.push(border, '| ' + cells[0].map((v, j) => pad(v, j, true)).join(' | ') + ' |', border);
    for (const r of cells.slice(1)) out.push('| ' + r.map((v, j) => pad(v, j, false)).join(' | ') + ' |');
    out.push(border);
  }
  return out;
}

/** Bỏ dòng cảnh báo mật khẩu, "Bye", và "at line N" (chỉ có khi chạy từ file) để giống khi gõ trong mysql client. */
export function cleanMysqlOutput(text) {
  return realign(text.split('\n').filter((l) => !/Using a password on the command line|^Bye$/.test(l)))
    .map((l) => l.replace(/^(ERROR \d+ \(\w+\)) at line \d+:/, '$1:'))
    .join('\n');
}
