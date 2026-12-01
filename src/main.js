import { createApp } from "vue";
import "./app.css";
import App from "./App.vue";
import { tooltip } from "./lib/tooltip.js";

createApp(App).directive("tip", tooltip).mount("#app");
