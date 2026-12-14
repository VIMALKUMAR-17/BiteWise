import { api } from "./api";

export const fetchWater = (date) => api.get("/tracking/water/", { params: { date } }).then((r) => r.data);
export const addWater = (payload) => api.post("/tracking/water/", payload).then((r) => r.data);
export const deleteWater = (id) => api.delete(`/tracking/water/${id}/`);
export const fetchWeightHistory = (start, end) => api.get("/tracking/weight/", { params: { start, end } }).then((r) => r.data);
export const saveWeight = (payload) => api.post("/tracking/weight/", payload).then((r) => r.data);
