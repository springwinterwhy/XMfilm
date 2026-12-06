"""Write the original 0.8.2 engine configuration."""
import json
import shutil
from pathlib import Path
HERE = Path(__file__).resolve().parents[1]

def configure(target, engine):
    deps = {'hyperframes': '0.9.7', 'gsap': '3.14.2'} if engine == 'hyperframes' else {
        'remotion': '4.0.547', '@remotion/bundler': '4.0.547', '@remotion/renderer': '4.0.547',
        'react': '19.3.1', 'react-dom': '19.3.1'}
    (target / 'package.json').write_text(json.dumps({'name': 'video-workflow-template', 'version': '1.0.0',
        'private': True, 'type': 'module', 'scripts': {'render': 'node render.mjs', 'build': 'node build.mjs'},
        'dependencies': deps}, indent=2) + '\n', encoding='utf-8')
    lock = HERE / 'assets/template-locks' / (engine + '.json')
    if lock.is_file():
        shutil.copy2(lock, target / 'package-lock.json')
