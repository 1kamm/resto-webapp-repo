export function formatTableName(name: string): string {
  return name.replace(/^Meja(\s+)/i, "Table$1");
}

export function formatMenuCategory(category: string): string {
  switch (category.trim().toLowerCase()) {
    case "makanan":
      return "Food";
    case "minuman":
      return "Beverage";
    default:
      return category;
  }
}
