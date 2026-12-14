import { api } from "./api";

export const fetchGoals = () => api.get("/goals/").then((r) => r.data);
