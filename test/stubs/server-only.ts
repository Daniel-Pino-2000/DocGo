// Vitest runs outside React Server Components, where the real `server-only` package throws on
// import. Tests may import server modules, so they get this empty stand-in (#6).
export {};
