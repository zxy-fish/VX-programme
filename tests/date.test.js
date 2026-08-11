const test = require("node:test");
const assert = require("node:assert/strict");

const {
  formatDisplayDate,
  formatTodayHeading,
  toDateKey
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

