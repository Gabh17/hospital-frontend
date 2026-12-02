// Utilidades para leer respuestas de Spring Data REST (formato HAL).

/**
 * Spring Data REST no incluye el id en el JSON: viene en `_links.self.href`
 * (ej. http://localhost:8080/api/doctores/3). Esto saca el 3.
 */
export function idDe(item: any): number {
  const href: string = item?._links?.self?.href ?? '';
  return Number(href.split('/').pop());
}

/** URL propia del recurso; es lo que se manda para relacionar (ej. la cita con su paciente). */
export function hrefDe(item: any): string {
  return item?._links?.self?.href ?? '';
}

/**
 * Lista dentro de `_embedded`. Se aceptan varios nombres porque Spring
 * pluraliza en inglés el nombre de la clase (Doctor -> "doctors").
 */
export function listaDe(res: any, ...nombres: string[]): any[] {
  const embedded = res?._embedded ?? {};
  for (const n of nombres) {
    if (Array.isArray(embedded[n])) return embedded[n];
  }
  return [];
}

/** Date -> 'yyyy-MM-dd' en hora local (para LocalDate / LocalDateTime de Java). */
export function fechaISO(fecha: Date): string {
  const y = fecha.getFullYear();
  const m = String(fecha.getMonth() + 1).padStart(2, '0');
  const d = String(fecha.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
