// ---------------------------------------------------------------------------
// Tipos de dominio
// ---------------------------------------------------------------------------

/** Ítem del inventario local (tabla Inventario). */
export type ItemInventario = {
  stock: number;
  activo: boolean;
};

/** Producto del catálogo del venue (tabla Product). */
export type ProductoVenue = {
  isAvailable: boolean;
};

export type StockResult =
  | { disponible: true }
  | { disponible: false; razon: "agotado" | "desactivado" };

// ---------------------------------------------------------------------------
// Funciones puras (sin dependencias de infraestructura)
// ---------------------------------------------------------------------------

/**
 * Evalúa si un ítem de inventario local está disponible.
 * Requiere: activo = true AND stock > 0.
 */
export function evaluarStock(item: ItemInventario): StockResult {
  if (!item.activo) return { disponible: false, razon: "desactivado" };
  if (item.stock <= 0) return { disponible: false, razon: "agotado" };
  return { disponible: true };
}

/**
 * Evalúa si un producto del catálogo del venue puede ofrecerse.
 * Requiere: isAvailable = true.
 */
export function evaluarProducto(producto: ProductoVenue): StockResult {
  if (!producto.isAvailable) return { disponible: false, razon: "agotado" };
  return { disponible: true };
}

/**
 * Combina ambas fuentes de verdad (Inventario + Product).
 * Un ítem está disponible para venta si:
 *   - `isAvailable` = true en el catálogo del venue
 *   - `activo` = true en el inventario local
 *   - `stock` > 0 en el inventario local
 */
export function estaDisponibleParaVenta(
  item: ItemInventario & { isAvailable: boolean },
): StockResult {
  if (!item.isAvailable || !item.activo) {
    return { disponible: false, razon: "desactivado" };
  }
  if (item.stock <= 0) return { disponible: false, razon: "agotado" };
  return { disponible: true };
}
