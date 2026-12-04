// <remove-scene-dialog>: asks before the studio removes a scene. It names what goes and what stays,
// and "Remove" works only after you type the scene's id. "Remove" sends "confirm-remove-scene" up;
// the server deletes the files and builds the scene list again (nursery.studio.scene_files). The
// trash button shows only for a scene that is not yet committed. <nursery-app> shows this dialog
// only while it is open, and gives it `busy` and the server's `error`.
import { act } from "../ui/action.js";
import { css, html, LitElement, nothing } from "../ui/lit.js";
import { shared } from "../ui/shared.js";

export class RemoveSceneDialog extends LitElement {
  static properties = {
    scene: { attribute: false }, // { id, label }
    busy: { type: Boolean },
    error: {},
    typed: { state: true },
  };

  static styles = [
    shared,
    css`
      dialog {
        width: 380px;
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
      p,
      ul {
        margin: 0;
      }
      ul {
        padding-left: var(--space-4);
      }
      code {
        font-family: var(--mono);
        font-size: var(--text-sm);
      }
      label {
        display: grid;
        gap: var(--space-1);
        font-weight: 500;
      }
      input {
        height: 30px;
        padding: 0 var(--space-2);
        border: 1px solid var(--border-strong);
        border-radius: var(--radius-sm);
        background: var(--surface);
        color: var(--text);
        font: inherit;
      }
      input:focus-visible {
        outline: 2px solid var(--accent);
        outline-offset: 1px;
      }
      .keep {
        color: var(--muted);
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
      .btn.danger {
        background: var(--danger);
        border-color: var(--danger);
        color: #ffffff;
      }
      .btn:disabled {
        opacity: 0.5;
        cursor: default;
      }
    `,
  ];

  constructor() {
    super();
    this.typed = "";
  }

  firstUpdated() {
    this.renderRoot.querySelector("dialog").showModal();
  }

  submit(e) {
    e.preventDefault();
    if (this.busy || this.typed.trim() !== this.scene.id) return;
    act(this, "confirm-remove-scene", { sid: this.scene.id });
  }

  render() {
    const { id, label } = this.scene;
    const ready = !this.busy && this.typed.trim() === id;
    return html`<dialog
      @cancel=${(e) => {
        e.preventDefault();
        if (!this.busy) act(this, "cancel-remove-scene");
      }}
    >
      <h2>Remove ${label}?</h2>
      <form @submit=${this.submit}>
        <p>This deletes:</p>
        <ul>
          <li><code>scenes/${id}.js</code>, the scene's code</li>
          <li>its two lines in <code>nursery.js</code></li>
          <li>its record <code>scripts/scene_records/${id}.json</code>, if it has one</li>
        </ul>
        <p class="keep">Your saved edits and proposals in <code>.nursery/${id}/</code> stay.</p>
        <label>
          Type <code>${id}</code> to confirm
          <input autofocus .value=${this.typed} @input=${(e) => (this.typed = e.target.value)} />
        </label>
        ${this.error ? html`<div class="error" role="alert">${this.error}</div>` : nothing}
        <div class="buttons">
          <button type="button" class="btn ghost" ?disabled=${this.busy} @click=${() => act(this, "cancel-remove-scene")}>
            Cancel
          </button>
          <button type="submit" class="btn danger" ?disabled=${!ready}>${this.busy ? "Removing…" : "Remove"}</button>
        </div>
      </form>
    </dialog>`;
  }
}

customElements.define("remove-scene-dialog", RemoveSceneDialog);
