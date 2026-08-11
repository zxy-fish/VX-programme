function pad(value) {
  return String(value).padStart(2, "0");
}

function toDateKey(date) {
  const value = date instanceof Date ? date : new Date(date);

  if (Number.isNaN(value.getTime())) {
    return "";
  }

  return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`;
}

function todayKey() {
  return toDateKey(new Date());
}

function fromDateKey(dateKey) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey || "")) {
    return null;
  }

  const [year, month, day] = dateKey.split("-").map(Number);
  const value = new Date(year, month - 1, day);
  if (
    value.getFullYear() !== year ||
    value.getMonth() !== month - 1 ||
    value.getDate() !== day
  ) {
    return null;
  }
  return value;
}

function addDaysKey(days, date = new Date()) {
  const value = date instanceof Date ? new Date(date.getTime()) : new Date(date);
  if (Number.isNaN(value.getTime())) {
    return "";
  }
  value.setDate(value.getDate() + Number(days || 0));
  return toDateKey(value);
}

function weekendKey(date = new Date()) {
  const value = date instanceof Date ? new Date(date.getTime()) : new Date(date);
  if (Number.isNaN(value.getTime())) {
    return "";
  }

  const daysUntilSaturday = value.getDay() === 0 ? 6 : (6 - value.getDay() + 7) % 7;
  return addDaysKey(daysUntilSaturday, value);
}

function formatDisplayDate(dateKey) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey || "")) {
    return "未设置日期";
  }

  const [year, month, day] = dateKey.split("-");
  return `${Number(month)}月${Number(day)}日`;
}

function formatTodayHeading(date) {
  const value = date instanceof Date ? date : new Date(date || Date.now());
  const weekdays = ["星期日", "星期一", "星期二", "星期三", "星期四", "星期五", "星期六"];
  return `${value.getMonth() + 1}月${value.getDate()}日 · ${weekdays[value.getDay()]}`;
}

function formatEditorDate(dateKey, referenceDate = new Date()) {
  const value = fromDateKey(dateKey);
  if (!value) {
    return "不设日期";
  }

  const reference = referenceDate instanceof Date
    ? new Date(referenceDate.getTime())
    : new Date(referenceDate);
  const weekdays = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
  const display = `${value.getMonth() + 1}月${value.getDate()}日 · ${weekdays[value.getDay()]}`;

  if (!Number.isNaN(reference.getTime())) {
    const today = toDateKey(reference);
    if (dateKey === today) {
      return `今天 · ${display}`;
    }
    if (dateKey === addDaysKey(1, reference)) {
      return `明天 · ${display}`;
    }
  }

  return display;
}

module.exports = {
  addDaysKey,
  formatDisplayDate,
  formatEditorDate,
  formatTodayHeading,
  fromDateKey,
  toDateKey,
  todayKey,
  weekendKey
};
