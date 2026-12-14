import { api } from "./api";

export const getProfile = () => api.get("/profile/").then((r) => r.data);
export const saveProfile = (payload) => api.put("/profile/", payload).then((r) => r.data);
