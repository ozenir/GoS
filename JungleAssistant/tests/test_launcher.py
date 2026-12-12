import io
import os
import shutil
import sys
import tempfile
import unittest
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)

import launcher  # noqa: E402


class LauncherTests(unittest.TestCase):
    def test_version_compare(self):
        self.assertGreater(launcher.version_tuple("0.10.0"), launcher.version_tuple("0.9.9"))

    def test_changes_since(self):
        log = "# Novidades\n\n## 0.3.0\n- c\n\n## 0.2.0\n- b\n\n## 0.1.0\n- a\n"
        notes = launcher.changes_since(log, "0.1.0")
        self.assertIn("- c", notes)
        self.assertIn("- b", notes)
        self.assertNotIn("- a", notes)

    def test_apply_update_keeps_user_files(self):
        buf = io.BytesIO()
        with zipfile.ZipFile(buf, "w") as zf:
            zf.writestr("GoS-branch/JungleAssistant/VERSION", "9.9.9\n")
            zf.writestr("GoS-branch/JungleAssistant/config.json", '{"novo": true}')
            zf.writestr("GoS-branch/JungleAssistant/jgassist/novo.py", "x = 1\n")
            zf.writestr("GoS-branch/JungleAssistant/requirements.txt", "")
            zf.writestr("GoS-branch/Outro.lua", "--")
        tmp = tempfile.mkdtemp()
        try:
            with open(os.path.join(tmp, "config.json"), "w") as fh:
                fh.write('{"meu": true}')
            with open(os.path.join(tmp, "requirements.txt"), "w") as fh:
                fh.write("")
            old_root, old_fetch = launcher.ROOT, launcher.fetch
            launcher.ROOT, launcher.fetch = tmp, lambda url, timeout=0: buf.getvalue()
            try:
                launcher.apply_update({"repo": "o/r", "subdir": "JungleAssistant"}, "branch")
            finally:
                launcher.ROOT, launcher.fetch = old_root, old_fetch
            self.assertEqual(open(os.path.join(tmp, "VERSION")).read().strip(), "9.9.9")
            self.assertTrue(os.path.exists(os.path.join(tmp, "jgassist", "novo.py")))
            self.assertIn("meu", open(os.path.join(tmp, "config.json")).read())
            self.assertFalse(os.path.exists(os.path.join(tmp, "Outro.lua")))
        finally:
            shutil.rmtree(tmp)


if __name__ == "__main__":
    unittest.main()
