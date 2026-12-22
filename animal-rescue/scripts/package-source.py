"""Create a portable, reproducible ZIP from an explicit set of public inputs."""
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
FILES = (
    'README.md',
    'package.json',
    '.gitignore',
    'public-src/index.html',
    'public-src/Read me.txt',
    'public-src/server.cjs',
    'public-src/room-engine.mjs',
    'public-src/Animal-Rescue.zip',
    'worker/rooms.mjs',
    'drizzle/0000_private_rooms.sql',
    'drizzle/meta/_journal.json',
    'scripts/build.sh',
    'scripts/package-source.py',
    'scripts/assemble.mjs',
    'scripts/validate-artifact.mjs',
)


def add(archive, name, data):
    info = ZipInfo(name)
    info.create_system = 3
    info.external_attr = (0o100755 if name.endswith('.sh') else 0o100644) << 16
    archive.writestr(info, data, compress_type=ZIP_DEFLATED, compresslevel=9)


if __name__ == '__main__':
    public = ROOT / 'public-src'
    with ZipFile(public / 'Animal-Rescue.zip', 'w') as game:
        # The installed game doesn't serve the website's download links.
        page = (public / 'index.html').read_text(encoding='utf-8')
        page = page.replace("online?btn('download'", "false?btn('download'")
        add(game, 'Animal-Rescue/index.html', page.encode())
        for name in ('server.cjs', 'room-engine.mjs', 'Read me.txt'):
            add(game, 'Animal-Rescue/' + name, (public / name).read_bytes())
    target = ROOT / 'dist' / 'Animal-Rescue-source.zip'
    target.parent.mkdir(exist_ok=True)
    with ZipFile(target, 'w') as archive:
        for name in FILES:
            add(archive, 'Animal-Rescue-source/' + name, (ROOT / name).read_bytes())
        # Never copy the deployed site's identity or configuration into a download.
        add(archive, 'Animal-Rescue-source/.openai/hosting.json', b'{"project_id":"YOUR_SITE_ID","d1":"DB"}\n')
