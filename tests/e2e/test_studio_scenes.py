"""The studio's "New scene" and "Remove scene" buttons: PUT /api/new-scene makes a starter scene
in the checkout, and DELETE /api/scene/ID removes a scene that is not yet committed.

Each test starts the studio server of a throwaway copy (the `repo` fixture) as a subprocess and
sends it requests, as the studio page does. The real checkout is never touched. The routes build
scenes.json with Node.js, so these tests need `node`.
"""

import json
import re
import shutil
import subprocess
import sys
import urllib.error
import urllib.request
from collections.abc import Iterator
from pathlib import Path

import pytest
from conftest import cli_environment, git, nursery_cli

pytestmark = pytest.mark.skipif(shutil.which("node") is None, reason="needs Node.js (`node`)")

SCENES_DIR = Path("src/nursery/assets/js/scenes")
NURSERY_JS = Path("src/nursery/assets/js/nursery.js")
SCENES_JSON = Path("src/nursery/assets/scenes.json")


@pytest.fixture
def studio(repo: Path) -> Iterator[str]:
    """The origin of the copy's studio server, served on a free port until the test ends."""
    process = subprocess.Popen(
        [sys.executable, "-u", "-m", "nursery", "studio", "--no-window", "--port", "0"],
        cwd=repo,
        env=cli_environment(repo),
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
    )
    try:
        line = process.stdout.readline()
        found = re.search(r"http://127\.0\.0\.1:\d+", line)
        assert found, line
        yield found.group(0)
    finally:
        process.terminate()
        process.wait(timeout=10)


def send(origin: str, method: str, path: str, body: dict | None = None) -> tuple[int, dict]:
    request = urllib.request.Request(
        f"{origin}{path}",
        data=json.dumps(body).encode() if body is not None else None,
        method=method,
        headers={"Content-Type": "application/json"} if body is not None else {},
    )
    try:
        with urllib.request.urlopen(request, timeout=120) as response:
            return response.status, json.loads(response.read())
    except urllib.error.HTTPError as error:
        return error.code, json.loads(error.read())


def get(origin: str, path: str) -> dict:
    with urllib.request.urlopen(f"{origin}{path}", timeout=30) as response:
        return json.loads(response.read())


def test_a_new_scene_is_written_registered_built_and_served_at_once(
    repo: Path, studio: str
) -> None:
    status, body = send(
        studio,
        "PUT",
        "/api/new-scene",
        {"id": "coralcoast", "label": "Coral Coast", "group": "coastal"},
    )
    assert (status, body) == (200, {"id": "coralcoast"})

    module = (repo / SCENES_DIR / "coralcoast.js").read_text(encoding="utf-8")
    assert 'id: "coralcoast"' in module
    assert 'label: "Coral Coast"' in module
    assert 'group: "coastal"' in module
    nursery_js = (repo / NURSERY_JS).read_text(encoding="utf-8")
    assert 'import coralcoast from "./scenes/coralcoast.js";' in nursery_js
    assert re.search(r"export const SCENES = \[[^\]]*\n  coralcoast,\n\];", nursery_js)
    scenes = json.loads((repo / SCENES_JSON).read_text(encoding="utf-8"))
    assert scenes[-1] == {"id": "coralcoast", "label": "Coral Coast", "group": "coastal"}

    # The running server knows the scene without a restart.
    assert "coralcoast" in [scene["id"] for scene in get(studio, "/api/meta")["scenes"]]
    assert get(studio, "/api/scene/coralcoast") is not None

    # The built files match the modules, as `nursery scenes --check` sees them.
    done = nursery_cli(repo, "scenes", "--check")
    assert done.returncode == 0, done.stdout + done.stderr


@pytest.mark.parametrize(
    ("body", "why"),
    [
        ({"id": "meadow", "label": "Meadow again", "group": "woods"}, "already exists"),
        ({"id": "Bad Id", "label": "Bad", "group": "woods"}, "lowercase letters and digits"),
        ({"id": "class", "label": "Class", "group": "woods"}, "already a name in nursery.js"),
        ({"id": "lagoon", "label": "", "group": "coastal"}, "The name must be"),
        ({"id": "lagoon", "label": "Lagoon", "group": "moon"}, "not a picker group"),
    ],
)
def test_a_refused_scene_says_why_and_changes_nothing(
    repo: Path, studio: str, body: dict, why: str
) -> None:
    before = git(repo, "status", "--porcelain")
    status, answer = send(studio, "PUT", "/api/new-scene", body)
    assert status == 400
    assert why in answer["error"]
    assert git(repo, "status", "--porcelain") == before


def test_a_new_scene_can_be_removed_and_the_checkout_is_as_before(repo: Path, studio: str) -> None:
    files = (NURSERY_JS, SCENES_JSON, Path("src/nursery/assets/css/scenes.css"))
    before = {path: (repo / path).read_bytes() for path in files}
    assert (
        send(studio, "PUT", "/api/new-scene", {"id": "lagoon", "label": "L", "group": "coastal"})[0]
        == 200
    )
    assert next(s for s in get(studio, "/api/meta")["scenes"] if s["id"] == "lagoon")["removable"]

    status, body = send(studio, "DELETE", "/api/scene/lagoon")
    assert (status, body) == (200, {"id": "lagoon"})
    assert not (repo / SCENES_DIR / "lagoon.js").exists()
    assert {path: (repo / path).read_bytes() for path in files} == before
    assert "lagoon" not in [scene["id"] for scene in get(studio, "/api/meta")["scenes"]]
    assert git(repo, "status", "--porcelain") == ""


@pytest.mark.parametrize(
    ("sid", "why"),
    [
        ("meadow", "is committed"),
        ("nosuchscene", "There is no scene"),
        ("Bad.Id", "There is no scene"),
    ],
)
def test_a_committed_or_unknown_scene_is_not_removed(
    repo: Path, studio: str, sid: str, why: str
) -> None:
    assert not next(s for s in get(studio, "/api/meta")["scenes"] if s["id"] == "meadow")[
        "removable"
    ]
    status, answer = send(studio, "DELETE", f"/api/scene/{sid}")
    assert status == 400
    assert why in answer["error"]
    assert git(repo, "status", "--porcelain") == ""
