/* Half marathon plan data is not part of this public app.
 * 5K to Half Marathon is not on sale yet. Its plan file is stored privately (never served) and will be delivered like
 * the running plans when the product launches. These empty defaults keep the old goal picker code loadable;
 * that picker is not reachable in the live app (every old route goes to the running plans start screen). */
const coach = {
  disclaimer: "",
  effort_guide: {},
  phases: [],
  prerequisites: {},
  plans: [],
  strength: { pushup_progression: [], phase_dosing: [], movements: [], sessions: {} },
};
export default coach;
