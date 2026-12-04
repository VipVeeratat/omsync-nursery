"""Add and remove scenes from the studio: the scene module, its place in nursery.js, and a build.

The studio's "New scene" button sends an id, a label and a picker group. `create` then:

1. writes scenes/<id>.js from starter_scene.txt: grass tufts on soil, no animals, and an icon,
2. imports it in nursery.js and adds it to the end of SCENES,
3. builds scenes.json and scenes.css again, as `nursery scenes` does (this needs Node.js).

The trash button beside the scene's name sends an id. `remove` then deletes scenes/<id>.js, its
two lines in nursery.js and its record in scripts/scene_records/, and builds the two files again.
It removes only a scene that git does not track (one not yet committed): a committed scene is in
the hosts' scene list, and its removal is a contract change, made on a branch, not here. The
owner's saved work in .nursery/<id>/ stays.

Each change is all or nothing: if a write or the build fails, every file goes back to how it was.
Nothing is committed.
"""

import json
import re
import subprocess
import threading
from pathlib import Path
from string import Template

from nursery import scenes_build
from nursery.assets import SCENES_CSS, SCENES_JSON
from nursery.paths import JS_DIR, ROOT, SCENES_DIR, scene_labels

NURSERY_JS = JS_DIR / "nursery.js"
SCENE_ID = re.compile(r"^[a-z][a-z0-9]{1,23}$")
LABEL_MAX = 40
LOCK = threading.Lock()

# Words that cannot be a JavaScript name, as the import in nursery.js uses the id as its name.
RESERVED_WORDS = """
await break case catch class const continue debugger default delete do else enum export extends
false finally for function if implements import in instanceof interface let new null package
private protected public return static super switch this throw true try typeof var void while
with yield
"""
RESERVED = frozenset(RESERVED_WORDS.split())

# The starter module. $comment and $label are the name, $sid the id and $group the picker group.
STARTER = Template((Path(__file__).with_name("starter_scene.txt")).read_text(encoding="utf-8"))


class SceneRefusedError(ValueError):
    """The studio cannot make or remove this scene. The message says why, for the studio to show."""


def _read(path: Path) -> str:
    return path.read_bytes().decode("utf-8")


def _write(path: Path, text: str) -> None:
    path.write_bytes(text.encode("utf-8"))


def groups(nursery_js: str) -> list[str]:
    """The picker group ids in SCENE_GROUPS."""
    block = re.search(r"export const SCENE_GROUPS = \[(.*?)\];", nursery_js, re.DOTALL)
    return re.findall(r'id: "([\w-]+)"', block.group(1)) if block else []


def _names(nursery_js: str) -> set[str]:
    """The names nursery.js already declares at the top level or imports."""
    names = set(re.findall(r"^import (\w+) from", nursery_js, re.MULTILINE))
    for inner in re.findall(r"^import \{([^}]*)\}", nursery_js, re.MULTILINE):
        names.update(n.split(" as ")[-1].strip() for n in inner.split(",") if n.strip())
    names.update(
        re.findall(r"^(?:export )?(?:const|let|function|class) (\w+)", nursery_js, re.MULTILINE)
    )
    return names


def check(sid: str, label: str, group: str, nursery_js: str) -> None:
    """Raise SceneRefusedError when the id, the label or the group cannot be used."""
    if not SCENE_ID.fullmatch(sid):
        raise SceneRefusedError(
            "The id must be 2 to 24 lowercase letters and digits, and start with a letter."
        )
    if sid in scene_labels() or (SCENES_DIR / f"{sid}.js").exists():
        raise SceneRefusedError(f"A scene with the id '{sid}' already exists.")
    if sid in RESERVED or sid in _names(nursery_js):
        raise SceneRefusedError(f"'{sid}' is already a name in nursery.js. Pick another id.")
    # isprintable() is False for control characters and for the Unicode line separators, which
    # would end the starter's header comment early.
    if not label or len(label) > LABEL_MAX or not label.isprintable():
        raise SceneRefusedError(f"The name must be 1 to {LABEL_MAX} characters on one line.")
    if group not in groups(nursery_js):
        raise SceneRefusedError(f"'{group}' is not a picker group.")


def register(nursery_js: str, sid: str) -> str:
    """nursery.js with the scene imported (in order) and added to the end of SCENES."""
    line = f'import {sid} from "./scenes/{sid}.js";'
    imports = list(
        re.finditer(r'^import (\w+) from "\./scenes/(\w+)\.js";$', nursery_js, re.MULTILINE)
    )
    if not imports:
        raise RuntimeError("new scene: nursery.js imports no scene")
    after = [m for m in imports if m.group(2) > sid]
    if after:
        at = after[0].start()
        nursery_js = nursery_js[:at] + line + "\n" + nursery_js[at:]
    else:
        at = imports[-1].end()
        nursery_js = nursery_js[:at] + "\n" + line + nursery_js[at:]
    block = re.search(r"^export const SCENES = \[\n(.*?)^\];", nursery_js, re.DOTALL | re.MULTILINE)
    if not block:
        raise RuntimeError("new scene: SCENES is not in nursery.js")
    return nursery_js[: block.end(1)] + f"  {sid},\n" + nursery_js[block.end(1) :]


def create(sid: str, label: str, group: str) -> None:
    """Make the scene. Raise SceneRefusedError (a bad request) or RuntimeError (a failed build).

    Every new text is made before anything is written. If a write or the build fails, each file
    goes back to how it was, so the checkout is never left half changed.
    """
    sid, label, group = str(sid).strip(), str(label).strip(), str(group).strip()
    with LOCK:
        before = _read(NURSERY_JS)
        check(sid, label, group, before)
        newline = "\r\n" if "\r\n" in before else "\n"
        module = SCENES_DIR / f"{sid}.js"
        text = STARTER.substitute(
            comment=label, sid=sid, label=json.dumps(label, ensure_ascii=False), group=group
        )
        registered = register(before.replace("\r\n", "\n"), sid).replace("\n", newline)
        kept = {path: path.read_bytes() for path in (SCENES_JSON, SCENES_CSS) if path.is_file()}
        try:
            _write(module, text.replace("\n", newline))
            _write(NURSERY_JS, registered)
            # The build runs Node.js on nursery.js, so it comes after nursery.js names the module.
            for path, content in scenes_build.built().items():
                _write(path, content)
        except Exception:
            module.unlink(missing_ok=True)
            _write(NURSERY_JS, before)
            for path, content in kept.items():
                path.write_bytes(content)
            raise


RECORDS_DIR = ROOT / "scripts" / "scene_records"


def tracked(path: Path) -> bool | None:
    """True when git tracks the file, False when it does not, None when git cannot tell."""
    try:
        # git from PATH, no shell, and the path is built from a checked id (S603, S607).
        done = subprocess.run(  # noqa: S603
            ["git", "-C", str(ROOT), "ls-files", "--error-unmatch", "--", str(path)],  # noqa: S607
            capture_output=True,
            check=False,
        )
    except OSError:
        return None
    if done.returncode == 0:
        return True
    # git answers 1 with "did not match any file(s) known to git" for an untracked file. Any other
    # answer (no repository, a bad path) is not a clear "untracked".
    return False if b"did not match" in done.stderr else None


def removable(sid: str) -> bool:
    """True for a scene whose module git does not track: one made here and not yet committed."""
    module = SCENES_DIR / f"{sid}.js"
    return bool(SCENE_ID.fullmatch(sid)) and module.is_file() and tracked(module) is False


def unregister(nursery_js: str, sid: str) -> str:
    """nursery.js without the scene's import line and its line in SCENES."""
    out, n_import = re.subn(
        rf'^import {sid} from "\./scenes/{sid}\.js";\n', "", nursery_js, flags=re.MULTILINE
    )
    block = re.search(r"^export const SCENES = \[\n(.*?)^\];", out, re.DOTALL | re.MULTILINE)
    if n_import != 1 or not block:
        raise RuntimeError(f"remove scene: nursery.js does not import '{sid}' as expected")
    lines = block.group(1).splitlines(keepends=True)
    kept = [line for line in lines if line.strip() != f"{sid},"]
    if len(kept) != len(lines) - 1:
        raise RuntimeError(f"remove scene: '{sid}' is not in SCENES once")
    if not kept:
        raise SceneRefusedError("This is the only scene. The studio needs at least one.")
    return out[: block.start(1)] + "".join(kept) + out[block.end(1) :]


def remove(sid: str) -> None:
    """Remove an uncommitted scene. Raise SceneRefusedError (refused) or RuntimeError (failed)."""
    sid = str(sid).strip()
    with LOCK:
        if not SCENE_ID.fullmatch(sid) or sid not in scene_labels():
            raise SceneRefusedError(f"There is no scene with the id '{sid}'.")
        if not removable(sid):
            raise SceneRefusedError(
                f"'{sid}' is committed, so the studio does not remove it. Removing a committed "
                "scene changes the scene list every host reads: do it on a branch instead."
            )
        before = _read(NURSERY_JS)
        newline = "\r\n" if "\r\n" in before else "\n"
        after = unregister(before.replace("\r\n", "\n"), sid).replace("\n", newline)
        module = SCENES_DIR / f"{sid}.js"
        record = RECORDS_DIR / f"{sid}.json"
        files = (module, NURSERY_JS, SCENES_JSON, SCENES_CSS, record)
        kept = {path: path.read_bytes() for path in files if path.is_file()}
        try:
            _write(NURSERY_JS, after)
            module.unlink()
            if record.is_file() and tracked(record) is False:
                record.unlink()
            # The build runs Node.js on nursery.js, which no longer names the module.
            for path, content in scenes_build.built().items():
                _write(path, content)
        except Exception:
            for path, content in kept.items():
                path.write_bytes(content)
            raise
