"""Test ZIP assembly in isolation, without launching Spine."""
import io
import tempfile
import unittest
import zipfile
from pathlib import Path

from spine_export import archive


class ArchiveTest(unittest.TestCase):
    def test_pages(self):
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp)
            cfg = {'extension': '.skel', 'packAtlas': {}}
            names = ['Effect.png', 'Effect_2.png', 'Effect_3.png', 'Effect_4.png', 'Effect_5.png', 'Effect6.png']
            for name in ['Effect.skel', 'Effect_9.png', *names]:
                (out/name).write_bytes(name.encode())
            atlas = out/'Effect.atlas'
            atlas.write_text('\r\n\r\n'.join(n+'\r\nsize:1,1' for n in names))
            with zipfile.ZipFile(io.BytesIO(archive(out, cfg))) as z:
                self.assertEqual(z.namelist(), ['Effect.skel', 'Effect.atlas', *names])
                for name in names:
                    self.assertEqual(z.read(name), name.encode())
            (out/names[-1]).unlink()
            with self.assertRaises(ValueError):
                archive(out, cfg)
            for unsafe in ('../Effect.png', '/Effect.png', 'Effect.png\n\nEffect.png'):
                atlas.write_text(unsafe)
                with self.assertRaises(ValueError):
                    archive(out, cfg)


if __name__ == '__main__':
    unittest.main()
