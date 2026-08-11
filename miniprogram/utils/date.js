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

module.exports = {
  formatDisplayDate,
  formatTodayHeading,
  toDateKey,
  todayKey
};

