/**
 * Theme constants shared by the server layout (inline init script) and the client toggle.
 * Lives outside the "use client" ThemeToggle module on purpose: a server component that
 * imports a value from a client module receives a client reference, not the string.
 */
export const THEME_STORAGE_KEY = "jaeiro-theme";

/** Runs in <head> before paint: saved choice, else the OS preference. Tiny and dependency-free. */
export const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("${THEME_STORAGE_KEY}");if(t!=="light"&&t!=="dark"){t=window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}var d=document.documentElement;d.setAttribute("data-theme",t);d.style.colorScheme=t}catch(e){}})();`;
