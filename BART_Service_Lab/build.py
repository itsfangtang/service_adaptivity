"""Build the offline simulator from local sources using only Python 3."""
from pathlib import Path
import base64, json
root=Path(__file__).resolve().parent
src=root/'src'
assets=root/'assets'
text=lambda p: p.read_text(encoding='utf-8')
css=text(src/'style.css')
for f in assets.glob('*.woff2'):
    css=css.replace(f.stem,base64.b64encode(f.read_bytes()).decode())
licenses='\n\n'.join(text(f) for f in [root/'inputs'/'LICENSE.txt',*sorted(assets.glob('*_License.txt'))])
js='const licenseText='+json.dumps(licenses).replace('</','<\\/')+';\n'+'\n'.join(text(src/(f+'.js')) for f in ['engine','plan','map','marey','platform','app'])
page=text(src/'layout.html').replace('/*STYLE*/',css).replace('/*DATA*/',text(src/'data.json').replace('</','<\\/')).replace('/*COAST*/',text(assets/'coast.json')).replace('/*CODE*/',js)
path=root/'BART_Service_Lab.html'
path.write_text(page,encoding='utf-8')
print('Built',path.name,path.stat().st_size,'bytes')
