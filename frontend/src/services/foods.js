
import { api } from "./api";

/** Search the authenticated BiteWise food catalog. */
export async function searchFoods({
  q = "",
  category = "",
  page = 1,
  pageSize = 20,
} = {}) {
  const { data } = await api.get("/foods/", {
    params: {
      q: q || undefined,
      category: category || undefined,
      page,
      page_size: pageSize,
    },
  });

  return data;
}

/** Search additional foods from USDA. */
export async function searchUSDAFoods({ q, pageSize = 10 } = {}) {
  const { data } = await api.get("/foods/external/search/", {
    params: {
      q,
      page_size: pageSize,
    },
  });

  return data;
}

/** Import a selected USDA food into the BiteWise catalog. */
export async function importUSDAFood(sourceId) {
  const { data } = await api.post("/foods/external/import/", {
    source_id: sourceId,
  });

  return data;
}

export async function getFoodCategories() {
  const { data } = await api.get("/foods/categories/");
  return data;
}

export async function getFood(foodId) {
  const { data } = await api.get(`/foods/${foodId}/`);
  return data;
}

export async function calculateFoodNutrition(foodId, quantityG) {
  const { data } = await api.post(`/foods/${foodId}/nutrition/`, {
    quantity_g: quantityG,
  });

  return data;
}
