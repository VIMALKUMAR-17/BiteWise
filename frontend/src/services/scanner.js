import { api } from "./api";

/** Send a meal photo to the authenticated server-side vision endpoint. */
export async function scanFoodImage(file) {
  const form = new FormData();
  form.append("image", file);
  const { data } = await api.post("/assistant/scan/", form, {
    headers: { "Content-Type": "multipart/form-data" },
    timeout: 90000,
  });
  return data;
}

/** Persist the user's reviewed, catalog-matched analysis without creating a diary meal. */
export async function confirmFoodAnalysis(payload) {
  const { data } = await api.post("/assistant/reviews/", payload);
  return data;
}
