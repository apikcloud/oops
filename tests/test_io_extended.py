"""Tests for oops/io/manifest.py, oops/io/tools.py, and additional oops/io/file.py coverage."""

import os
import subprocess

import pytest
from oops.io.file import (
    check_prefix,
    collect_symlink_paths,
    ensure_parent,
    is_dir_empty,
    parse_text_file,
    relpath,
    symlinks_into,
    write_text_file,
)
from oops_engine.manifest import (
    find_addons_extended,
    find_manifests,
    get_manifest_path,
    load_manifest,
    parse_manifest,
    parse_manifest_cst,
    read_manifest,
)
from oops_engine.utils import run

# ---------------------------------------------------------------------------
# oops/io/tools.py
# ---------------------------------------------------------------------------


class TestRun:
    def test_run_without_capture(self):
        # Should run echo without capturing — returns None
        result = run(["echo", "hello"], capture=False)
        assert result is None

    def test_run_with_capture(self):
        result = run(["echo", "hello"], capture=True)
        assert "hello" in result

    def test_run_with_cwd(self, tmp_path):
        result = run(["pwd"], capture=True, cwd=str(tmp_path))
        assert str(tmp_path) in result

    def test_run_raises_on_error_with_check(self):
        with pytest.raises(subprocess.CalledProcessError):
            run(["false"], check=True)

    def test_run_no_raise_with_check_false(self):
        # Should not raise even if command fails
        run(["false"], check=False)


# ---------------------------------------------------------------------------
# oops/io/manifest.py
# ---------------------------------------------------------------------------


MANIFEST_SRC = """\
{
    "name": "Test Addon",
    "version": "16.0.1.0.0",
    "summary": "A test addon.",
    "author": "Acme",
    "installable": True,
}
"""


class TestParseManifest:
    def test_parses_manifest_from_file(self, tmp_path):
        f = tmp_path / "__manifest__.py"
        f.write_text(MANIFEST_SRC)
        result = parse_manifest(f)
        assert result["name"] == "Test Addon"
        assert result["version"] == "16.0.1.0.0"

    def test_returns_empty_dict_for_non_dict(self, tmp_path):
        f = tmp_path / "bad.py"
        f.write_text('"just a string"')
        result = parse_manifest(f)
        assert result == {}


class TestLoadManifest:
    def test_loads_from_addon_dir(self, tmp_path):
        addon = tmp_path / "my_addon"
        addon.mkdir()
        (addon / "__manifest__.py").write_text(MANIFEST_SRC)
        result = load_manifest(addon)
        assert result["name"] == "Test Addon"

    def test_returns_empty_dict_when_no_manifest(self, tmp_path):
        addon = tmp_path / "empty"
        addon.mkdir()
        result = load_manifest(addon)
        assert result == {}


class TestParseManifestCst:
    def test_parses_to_module(self):
        import libcst as cst

        node = parse_manifest_cst(MANIFEST_SRC)
        assert isinstance(node, cst.Module)


class TestReadManifest:
    def test_reads_manifest_from_addon_dir(self, tmp_path):
        import libcst as cst

        (tmp_path / "__manifest__.py").write_text(MANIFEST_SRC)
        node = read_manifest(str(tmp_path))
        assert isinstance(node, cst.Module)

    def test_raises_no_manifest_found(self, tmp_path):
        from oops_engine.exceptions import NoManifestFound

        with pytest.raises(NoManifestFound):
            read_manifest(str(tmp_path))


class TestGetManifestPath:
    def test_returns_path_when_manifest_exists(self, tmp_path):
        (tmp_path / "__manifest__.py").write_text(MANIFEST_SRC)
        result = get_manifest_path(str(tmp_path))
        assert result is not None
        assert "__manifest__.py" in result

    def test_returns_none_when_no_manifest(self, tmp_path):
        result = get_manifest_path(str(tmp_path))
        assert result is None


class TestFindAddonsExtended:
    def _create_addon(self, base, name, installable=True):
        addon = base / name
        addon.mkdir()
        src = f'{{"name": "{name}", "installable": {str(installable)}}}'
        (addon / "__manifest__.py").write_text(src)
        return addon

    def test_yields_addon_name_path_manifest(self, tmp_path):
        self._create_addon(tmp_path, "addon_a")
        results = list(find_addons_extended(tmp_path))
        assert len(results) == 1
        name, path, manifest = results[0]
        assert name == "addon_a"
        assert manifest["name"] == "addon_a"

    def test_skips_dirs_without_manifest(self, tmp_path):
        (tmp_path / "not_an_addon").mkdir()
        self._create_addon(tmp_path, "real_addon")
        results = list(find_addons_extended(tmp_path))
        assert len(results) == 1

    def test_installable_only_filter(self, tmp_path):
        self._create_addon(tmp_path, "active", installable=True)
        self._create_addon(tmp_path, "inactive", installable=False)
        results = list(find_addons_extended(tmp_path, installable_only=True))
        names = [r[0] for r in results]
        assert "active" in names
        assert "inactive" not in names

    def test_names_filter(self, tmp_path):
        self._create_addon(tmp_path, "wanted")
        self._create_addon(tmp_path, "unwanted")
        results = list(find_addons_extended(tmp_path, names=["wanted"]))
        assert len(results) == 1
        assert results[0][0] == "wanted"

    def test_accepts_string_path(self, tmp_path):
        self._create_addon(tmp_path, "addon_x")
        results = list(find_addons_extended(str(tmp_path)))
        assert len(results) == 1


class TestFindManifests:
    def test_yields_manifest_paths(self, tmp_path):
        addon = tmp_path / "my_addon"
        addon.mkdir()
        (addon / "__manifest__.py").write_text(MANIFEST_SRC)
        results = list(find_manifests(str(tmp_path)))
        assert any(r and "__manifest__.py" in r for r in results)

    def test_names_filter(self, tmp_path):
        for name in ["addon_a", "addon_b"]:
            d = tmp_path / name
            d.mkdir()
            (d / "__manifest__.py").write_text(MANIFEST_SRC)
        results = list(find_manifests(str(tmp_path), names=["addon_a"]))
        assert len(results) == 1


# ---------------------------------------------------------------------------
# oops/io/file.py — simple utility functions
# ---------------------------------------------------------------------------


class TestEnsureParent:
    def test_creates_parent_directory(self, tmp_path):
        target = tmp_path / "subdir" / "file.txt"
        ensure_parent(target)
        assert target.parent.exists()

    def test_idempotent_when_parent_exists(self, tmp_path):
        target = tmp_path / "file.txt"
        ensure_parent(target)  # parent already exists
        assert target.parent.exists()


class TestIsDirEmpty:
    def test_returns_true_for_empty_dir(self, tmp_path):
        d = tmp_path / "empty"
        d.mkdir()
        assert is_dir_empty(d) is True

    def test_returns_false_for_non_empty_dir(self, tmp_path):
        d = tmp_path / "full"
        d.mkdir()
        (d / "file.txt").write_text("x")
        assert is_dir_empty(d) is False

    def test_returns_false_for_non_existent_path(self, tmp_path):
        assert is_dir_empty(tmp_path / "nonexistent") is False

    def test_returns_false_for_file(self, tmp_path):
        f = tmp_path / "afile.txt"
        f.write_text("data")
        assert is_dir_empty(f) is False


class TestRelpath:
    def test_same_directory(self, tmp_path):
        result = relpath(tmp_path, tmp_path)
        assert result == "."

    def test_child_path(self, tmp_path):
        child = tmp_path / "sub" / "file.txt"
        result = relpath(tmp_path, child)
        assert result == "sub/file.txt"


class TestCheckPrefix:
    def test_exact_match(self, tmp_path):
        assert check_prefix(str(tmp_path), str(tmp_path)) is True

    def test_child_path(self, tmp_path):
        child = str(tmp_path / "subdir")
        assert check_prefix(child, str(tmp_path)) is True

    def test_unrelated_path(self, tmp_path):
        other = tmp_path.parent / "other"
        assert check_prefix(str(other), str(tmp_path)) is False


class TestCollectSymlinkPaths:
    def test_skips_setup_directories(self, tmp_path):
        """`setup/` holds OCA's setup.py egg-info convention symlinks
        (e.g. `setup/<addon>/odoo/addons/<addon>`), internal to a
        submodule's own committed tree and never tracked by the
        superproject index. They must never be collected, matching the
        `dirnames.remove("setup")` convention in `find_addons`
        (oops_engine/addons.py).
        """
        addon = tmp_path / "sale_elaboration"
        addon.mkdir()
        internal_link_dir = tmp_path / "setup" / "sale_elaboration" / "odoo" / "addons"
        internal_link_dir.mkdir(parents=True)
        os.symlink(addon, internal_link_dir / "sale_elaboration")
        root_link = tmp_path / "link_at_root"
        os.symlink(addon, root_link)

        assert collect_symlink_paths(tmp_path) == [root_link]


class TestSymlinksInto:
    def test_matches_root_activation_symlink(self, tmp_path):
        sub = tmp_path / ".third-party" / "OCA" / "sale-workflow"
        addon = sub / "sale_elaboration"
        addon.mkdir(parents=True)
        link = tmp_path / "sale_elaboration"
        os.symlink(addon, link)

        matches = symlinks_into(collect_symlink_paths(tmp_path), ".third-party/OCA/sale-workflow", tmp_path)

        assert matches == [link]

    def test_excludes_submodule_internal_setup_py_symlink(self, tmp_path):
        """`collect_symlink_paths` already skips `setup/` dirs, so OCA's
        setup.py egg-info symlink (setup/<addon>/odoo/addons/<addon>) never
        reaches `symlinks_into` in the first place — end-to-end check that
        the pipeline as a whole doesn't surface it, even though its target
        resolves back into the same submodule.
        """
        sub = tmp_path / ".third-party" / "OCA" / "sale-workflow"
        addon = sub / "sale_elaboration"
        addon.mkdir(parents=True)
        internal_link_dir = sub / "setup" / "sale_elaboration" / "odoo" / "addons"
        internal_link_dir.mkdir(parents=True)
        internal_link = internal_link_dir / "sale_elaboration"
        os.symlink(addon, internal_link)

        matches = symlinks_into(collect_symlink_paths(tmp_path), ".third-party/OCA/sale-workflow", tmp_path)

        assert matches == []

    def test_root_symlink_and_internal_symlink_together(self, tmp_path):
        sub = tmp_path / ".third-party" / "OCA" / "sale-workflow"
        addon = sub / "sale_elaboration"
        addon.mkdir(parents=True)
        link = tmp_path / "sale_elaboration"
        os.symlink(addon, link)
        internal_link_dir = sub / "setup" / "sale_elaboration" / "odoo" / "addons"
        internal_link_dir.mkdir(parents=True)
        internal_link = internal_link_dir / "sale_elaboration"
        os.symlink(addon, internal_link)

        matches = symlinks_into(collect_symlink_paths(tmp_path), ".third-party/OCA/sale-workflow", tmp_path)

        assert matches == [link]

    def test_does_not_swallow_prefix_named_submodule(self, tmp_path):
        web = tmp_path / ".third-party" / "OCA" / "web"
        website = tmp_path / ".third-party" / "OCA" / "website"
        web_addon = web / "web_widget"
        website_addon = website / "website_widget"
        web_addon.mkdir(parents=True)
        website_addon.mkdir(parents=True)
        web_link = tmp_path / "web_widget"
        website_link = tmp_path / "website_widget"
        os.symlink(web_addon, web_link)
        os.symlink(website_addon, website_link)

        matches = symlinks_into(collect_symlink_paths(tmp_path), ".third-party/OCA/web", tmp_path)

        assert matches == [web_link]


class TestParseTextFile:
    def test_returns_set_of_lines(self):
        content = "line1\nline2\n\nline3\n"
        result = parse_text_file(content)
        assert "line1" in result
        assert "line2" in result
        assert "line3" in result

    def test_empty_lines_excluded(self):
        result = parse_text_file("\n\n\n")
        assert result == list()


class TestWriteTextFile:
    def test_writes_lines_to_file(self, tmp_path):
        f = tmp_path / "out.txt"
        write_text_file(f, ["a", "b", "c"])
        assert f.read_text() == "a\nb\nc\n"

    def test_no_final_newline(self, tmp_path):
        f = tmp_path / "out.txt"
        write_text_file(f, ["a", "b"], add_final_newline=False)
        assert f.read_text() == "a\nb"

    def test_custom_separator(self, tmp_path):
        f = tmp_path / "out.txt"
        write_text_file(f, ["x", "y"], new_line="|")
        assert f.read_text() == "x|y|"


# ---------------------------------------------------------------------------
# detect_readme (IR v2 — capture, don't convert)
# ---------------------------------------------------------------------------


class TestDetectReadme:
    def _mod(self, tmp_path, name="m"):
        from pathlib import Path

        p: Path = tmp_path / name
        p.mkdir()
        return p

    def test_readme_rst_wins(self, tmp_path) -> None:
        from oops_engine.readme import detect_readme

        mod = self._mod(tmp_path)
        (mod / "README.rst").write_text("RST body", encoding="utf-8")
        (mod / "README.md").write_text("MD body", encoding="utf-8")
        r = detect_readme(mod)
        assert r == {"present": True, "format": "rst", "path": "m/README.rst", "content": "RST body"}

    def test_readme_md(self, tmp_path) -> None:
        from oops_engine.readme import detect_readme

        mod = self._mod(tmp_path)
        (mod / "README.md").write_text("MD body", encoding="utf-8")
        r = detect_readme(mod)
        assert r["format"] == "md"
        assert r["content"] == "MD body"

    def test_oca_fragments_concatenated_in_order(self, tmp_path) -> None:
        from oops_engine.readme import detect_readme

        mod = self._mod(tmp_path)
        rd = mod / "readme"
        rd.mkdir()
        (rd / "USAGE.rst").write_text("usage", encoding="utf-8")
        (rd / "DESCRIPTION.rst").write_text("desc", encoding="utf-8")
        r = detect_readme(mod)
        assert r["format"] == "rst"
        assert r["path"] == "m/readme/"
        # DESCRIPTION precedes USAGE in the standard OCA order.
        assert r["content"] == "desc\n\nusage"

    def test_static_description_html_fallback(self, tmp_path) -> None:
        from oops_engine.readme import detect_readme

        mod = self._mod(tmp_path)
        sd = mod / "static" / "description"
        sd.mkdir(parents=True)
        (sd / "index.html").write_text("<h1>x</h1>", encoding="utf-8")
        r = detect_readme(mod)
        assert r["format"] == "html"
        assert r["path"] == "m/static/description/index.html"

    def test_absent_readme(self, tmp_path) -> None:
        from oops_engine.readme import detect_readme

        r = detect_readme(self._mod(tmp_path))
        assert r == {"present": False, "format": None, "path": None, "content": None}


class TestGetAddonsDiff:
    """get_addons_diff must install only new addons and update the rest."""

    @staticmethod
    def _addon(base, name):
        (base / name).mkdir(parents=True, exist_ok=True)
        (base / name / "__manifest__.py").write_text(f"{{'name': '{name}'}}")

    @staticmethod
    def _commit(repo, msg):
        repo.git.add(A=True)
        repo.index.commit(msg)

    def test_new_file_in_existing_addon_is_an_update(self, tmp_path, monkeypatch) -> None:
        from git import Repo
        from oops.io.file import get_addons_diff

        repo = Repo.init(tmp_path)
        self._addon(tmp_path, "edited")
        self._addon(tmp_path, "grown")
        self._addon(tmp_path / ".third-party" / "repo", "linked")
        self._commit(repo, "base")

        (tmp_path / "edited" / "__manifest__.py").write_text("{'name': 'edited', 'version': '2'}")
        (tmp_path / "grown" / "models").mkdir()
        (tmp_path / "grown" / "models" / "new.py").write_text("x = 1\n")
        self._addon(tmp_path, "brand_new")
        (tmp_path / "linked").symlink_to(".third-party/repo/linked")
        self._commit(repo, "change")

        monkeypatch.chdir(tmp_path)  # find_modified_addons resolves paths from the cwd
        new, updated, removed = get_addons_diff(repo, "HEAD~1")

        assert new == ["brand_new", "linked"]
        assert updated == ["edited", "grown"]
        assert removed == []
