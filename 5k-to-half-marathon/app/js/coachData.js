/* The 5K to Half Marathon plan file is paid content: it is not shipped with this public app. main.js signs the person in,
 * checks their access, fetches the plan from the hm-plan function and puts it on globalThis.__ACTM_HM_PLAN__ BEFORE the
 * app modules are imported. These empty defaults only keep the modules loadable (for example in tests that stub the data). */
const empty = {
  disclaimer: "",
  effort_guide: {},
  phases: [],
  prerequisites: {},
  plans: [],
  notes: {},
  strength: { pushup_progression: [], phase_dosing: [], movements: [], sessions: {} },
};
const coach = (typeof globalThis !== "undefined" && globalThis.__ACTM_HM_PLAN__) || empty;
export default coach;
