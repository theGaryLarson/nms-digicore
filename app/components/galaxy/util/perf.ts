export function nowPrecise() {
  return (typeof performance !== "undefined" ? performance.now() : Date.now());
}

