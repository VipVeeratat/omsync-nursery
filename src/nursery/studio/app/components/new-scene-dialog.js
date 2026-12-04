// <new-scene-dialog>: the form that makes a new scene. You give a name, an id (made from the name
// until you change it) and a picker group. "Create" sends "create-scene" up; the server writes a
// starter scene (grass tufts on soil, no animals) and builds the scene list again
// (nursery.studio.scene_files). <nursery-app> shows this form only while it is open, and gives it
// `busy` and the server's `error`.
import { SCENE_GROUPS } from "/js/nursery.js";
import { act } from "../ui/action.js";
import { css, html, LitElement, nothing } from "../ui/lit.js";
import { shared } from "../ui/shared.js";

const ID = /^[a-z][a-z0-9]{1,23}$/;
const idFrom = (name) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .replace(/^[0-9]+/, "")
    .slice(0, 24);

export class NewSceneDialog extends LitElement {
  static properties = {
    scenes: { attribute: false },
    busy: { type: Boolean },
    error: {},
    label: { state: true },
    sid: { state: true },
    group: { state: true },
    edited: { state: true }, // true once you type in the id field yourself
  };

  static styles = [
    shared,
    css`
      dialog {
        width: 340px;
        padding: var(--space-4);
        border: 1px solid var(--border);
        border-radius: var(--radius-lg);
        background: var(--surface);
        color: var(--text);
        box-shadow: var(--shadow);
      }
      dialog::backdrop {
        background: rgb(0 0 0 / 0.3);
      }
      h2 {
        margin: 0 0 var(--space-3);
        font-size: var(--text-lg);
      }
      form {
        display: grid;
        gap: var(--space-3);
      }
      label {
        display: grid;
        gap: var(--space-1);
        font-weight: 500;
      }
      input,
      select {
        height: 30px;
        padding: 0 var(--space-2);
        border: 1px solid var(--border-strong);
        border-radius: var(--radius-sm);
        background: var(--surface);
        color: var(--text);
        font: inherit;
      }
      input:focus-visible,
      select:focus-visible {
        outline: 2px solid var(--accent);
        outline-offset: 1px;
      }
      .hint {
        color: var(--muted);
        font-size: var(--text-sm);
        font-weight: 400;
      }
      .error {
        padding: var(--space-2);
        border-radius: var(--radius-sm);
        background: var(--danger-weak);
        color: var(--danger);
      }
      .buttons {
        display: flex;
        justify-content: flex-end;
        gap: var(--space-2);
      }
    `,
  ];

  constructor() {
    super();
    this.label = "";
    this.sid = "";
    this.group = SCENE_GROUPS[0].id;
    this.edited = false;
  }

  firstUpdated() {
    this.renderRoot.querySelector("dialog").showModal();
  }

  // What is wrong with the id before the server sees it, or null.
  problem() {
    if (!this.sid) return null;
    if (!ID.test(this.sid)) return "Use 2 to 24 lowercase letters and digits. Start with a letter.";
    const taken = (this.scenes ?? []).some((s) => s.id === this.sid);
    if (taken) return `A scene with the id "${this.sid}" already exists.`;
    return null;
  }

  submit(e) {
    e.preventDefault();
    if (this.busy || this.problem() || !this.label.trim() || !this.sid) return;
    act(this, "create-scene", { id: this.sid, label: this.label.trim(), group: this.group });
  }

  render() {
    const problem = this.problem();
    const ready = !this.busy && !problem && this.label.trim() && this.sid;
    return html`<dialog
      @cancel=${(e) => {
        e.preventDefault();
        if (!this.busy) act(this, "cancel-new-scene");
      }}
    >
      <h2>New scene</h2>
      <form @submit=${this.submit}>
        <label>
          Name
          <input
            autofocus
            maxlength="40"
            placeholder="Coral Coast"
            .value=${this.label}
            @input=${(e) => {
              this.label = e.target.value;
              if (!this.edited) this.sid = idFrom(this.label);
            }}
          />
        </label>
        <label>
          Id
          <input
            maxlength="24"
            placeholder="coralcoast"
            .value=${this.sid}
            @input=${(e) => {
              this.sid = e.target.value.trim();
              this.edited = true;
            }}
          />
          <span class="hint">${problem ?? "The scene's file name, scenes/<id>.js. You cannot change it later here."}</span>
        </label>
        <label>
          Group
          <select .value=${this.group} @change=${(e) => (this.group = e.target.value)}>
            ${SCENE_GROUPS.map((g) => html`<option value=${g.id} ?selected=${g.id === this.group}>${g.label}</option>`)}
          </select>
        </label>
        ${this.error ? html`<div class="error" role="alert">${this.error}</div>` : nothing}
        <div class="buttons">
          <button type="button" class="btn ghost" ?disabled=${this.busy} @click=${() => act(this, "cancel-new-scene")}>
            Cancel
          </button>
          <button type="submit" class="btn primary" ?disabled=${!ready}>${this.busy ? "Creating…" : "Create"}</button>
        </div>
      </form>
    </dialog>`;
  }
}

customElements.define("new-scene-dialog", NewSceneDialog);
