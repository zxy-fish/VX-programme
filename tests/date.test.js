const test = require("node:test");
const assert = require("node:assert/strict");

const {
  addDaysKey,
  formatDisplayDate,
  formatEditorDate,
  formatTodayHeading,
  toDateKey,
  weekendKey
} = require("../miniprogram/utils/date");

test("日期键使用本地年月日格式", () => {
  const date = new Date(2026, 7, 11, 23, 30, 0);
  assert.equal(toDateKey(date), "2026-08-11");
});

test("日期显示文本不包含前导零", () => {
  assert.equal(formatDisplayDate("2026-08-01"), "8月1日");
  assert.equal(formatDisplayDate("invalid"), "未设置日期");
});

test("今天标题包含日期和星期", () => {
  const date = new Date(2026, 7, 11);
  assert.equal(formatTodayHeading(date), "8月11日 · 星期二");
});

test("快捷日期使用本地日期计算", () => {
  const date = new Date(2026, 7, 11);
  assert.equal(addDaysKey(1, date), "2026-08-12");
  assert.equal(weekendKey(date), "2026-08-15");
});

test("编辑页日期显示今天、明天和无日期", () => {
  const date = new Date(2026, 7, 11);
  assert.equal(formatEditorDate("2026-08-11", date), "今天 · 8月11日 · 周二");
  assert.equal(formatEditorDate("2026-08-12", date), "明天 · 8月12日 · 周三");
  assert.equal(formatEditorDate("", date), "不设日期");
});
