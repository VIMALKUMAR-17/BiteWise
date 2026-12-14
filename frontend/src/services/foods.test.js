import { describe, expect, it, vi, beforeEach } from "vitest";
import { api } from "./api";
import { searchFoods, getFoodCategories, getFood, calculateFoodNutrition } from "./foods";

vi.mock("./api", () => ({ api: { get: vi.fn(), post: vi.fn() } }));

describe("food API service", () => {
  beforeEach(() => vi.clearAllMocks());
  it("searches with pagination and filters", async () => {
    api.get.mockResolvedValue({ data: { count: 1, results: [{ id: 1, name: "Apple" }] } });
    const result = await searchFoods({ q: "apple", category: "fruits", page: 2, pageSize: 10 });
    expect(api.get).toHaveBeenCalledWith("/foods/", { params: { q: "apple", category: "fruits", page: 2, page_size: 10 } });
    expect(result.count).toBe(1);
  });
  it("loads categories and food details", async () => {
    api.get.mockResolvedValueOnce({ data: [{ value: "fruits" }] }).mockResolvedValueOnce({ data: { id: 3 } });
    expect(await getFoodCategories()).toEqual([{ value: "fruits" }]);
    expect(await getFood(3)).toEqual({ id: 3 });
  });
  it("requests nutrition for a selected gram quantity", async () => {
    api.post.mockResolvedValue({ data: { calories_kcal: 78 } });
    expect(await calculateFoodNutrition(3, 150)).toEqual({ calories_kcal: 78 });
    expect(api.post).toHaveBeenCalledWith("/foods/3/nutrition/", { quantity_g: 150 });
  });
});
