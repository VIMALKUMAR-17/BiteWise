import { api } from "./api";

export const registerRequest = (payload) => api.post("/auth/register/", payload).then((r) => r.data);
export const loginRequest = (email, password) => api.post("/auth/login/", { email, password }).then((r) => r.data);
export const logoutRequest = (refresh) => api.post("/auth/logout/", { refresh });
