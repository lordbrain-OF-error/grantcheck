import { mountApp } from "./ui/app.ts";

const root = document.querySelector("#app");
if (!(root instanceof HTMLElement)) {
  throw new Error("Chybí kořen aplikace.");
}
mountApp(root);
