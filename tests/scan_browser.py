"""Optional browser regression. Run after installing Python Playwright and Chromium."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from functools import partial
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright
import tempfile, shutil, zipfile, json

root = Path(__file__).resolve().parents[1] / "public"
server = ThreadingHTTPServer(("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory=str(root)))
Thread(target=server.serve_forever, daemon=True).start()
try:
    with sync_playwright() as pw, tempfile.TemporaryDirectory() as tmp:
        browser = pw.chromium.launch(executable_path=shutil.which('chromium'), args=['--enable-unsafe-swiftshader'])
        page = browser.new_page(viewport={'width': 1152, 'height': 800})
        errors = []
        page.on("pageerror", lambda exc: errors.append(str(exc)))
        base = f"http://127.0.0.1:{server.server_port}/studio/mesh/"
        page.set_default_timeout(90000)
        for name in ('leo','momo','yuzu','roselle'):
            page.goto(base + 'create.html?scan=fresh')
            page.wait_for_function("document.querySelector('#detection').value==='fresh'")
            page.set_input_files('#file',root/'studio/assets'/f'{name}.png')
            page.wait_for_function("!document.querySelector('#compact').disabled")
            assert '28 landmarks' in page.inner_text('#scanNote'), page.inner_text('#status')
            page.click('#compare')
            page.locator('#comparison').wait_for(state='visible')
            page.click('#dismiss')
            with page.expect_download() as d:
                page.click('#compact')
            dest = Path(tmp)/f'{name}.zip'
            d.value.save_as(dest)
            assert dest.stat().st_size <= 4000000
            with zipfile.ZipFile(dest) as z:
                assert z.testzip() is None
                assert set(z.namelist()) == {'manifest.json','avatar.mavatar','room.webp'}
                assert json.loads(z.read('manifest.json'))['settings']['eyesOnly']
            print(name, dest.stat().st_size, flush=True)
        page.goto(base + 'autofit.html')
        page.wait_for_function("document.querySelector('#overlay').textContent==='Ready'")
        page.click('#all')
        state = "document.querySelector('iframe').contentWindow.tsMeshStatus()"
        page.wait_for_function(state+'.playing')
        page.click('#stop')
        page.wait_for_function('!'+state+'.playing')
        assert not errors, errors
        browser.close()
finally:
    server.shutdown()
    server.server_close()
