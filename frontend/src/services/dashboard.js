import { api } from "./api";

export const fetchToday = (date) => api.get("/dashboard/today/", { params: { date } }).then((r) => r.data);
export const fetchWeekly = (end) => api.get("/dashboard/weekly/", { params: { end } }).then((r) => r.data);
export const fetchMonthly = (month) => api.get("/dashboard/monthly/", { params: { month } }).then((r) => r.data);
export const fetchInsights = (start, end) => api.get("/dashboard/insights/", { params: { start, end } }).then((r) => r.data);
