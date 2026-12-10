/* Follow-Up Engine kit: entry point, loaded by each app with <script type="module" src="./js/fe/main.js">. Never throws into the app. */
import adapter from "./adapter.js";
import { start } from "./boot.js";
start(adapter).catch(() => { /* the engine is optional: the app keeps working */ });
