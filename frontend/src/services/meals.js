import { api } from "./api";

export const fetchMeals = (date) => api.get("/meals/", { params: { date } }).then((r) => r.data);
export const createMeal = (payload) => api.post("/meals/", payload).then((r) => r.data);
export const deleteMeal = (id) => api.delete(`/meals/${id}/`);
export const logReviewAsMeal = (payload) => api.post("/meals/from-review/", payload).then((r) => r.data);
