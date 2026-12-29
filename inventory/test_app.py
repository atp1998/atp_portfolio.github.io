"""Install Playwright separately if you want to run the UI smoke test."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from tempfile import TemporaryDirectory
from subprocess import Popen, DEVNULL
import socket, time, urllib.request

def run():
    with socket.socket() as s:
        s.bind(("127.0.0.1",0))
        port=s.getsockname()[1]
    import os, sys
    env={**os.environ,"PORT":str(port)}
    env.pop("GEMINI_API_KEY",None)
    server=Popen([sys.executable,str(Path(__file__).with_name("server.py"))],env=env,stdout=DEVNULL,stderr=DEVNULL)
    try:
        url=f"http://127.0.0.1:{port}"
        for _ in range(50):
            try:
                with urllib.request.urlopen(url+"/api/status") as r: assert b"false" in r.read()
                break
            except OSError: time.sleep(.1)
        with sync_playwright() as p:
            browser=p.chromium.launch(headless=True,args=["--no-sandbox"],executable_path=os.environ.get("CHROME_PATH"))
            page=browser.new_page(viewport={"width":1440,"height":1000})
            errors=[]
            page.on("pageerror",lambda e:errors.append(str(e)))
            page.goto(url)
            assert page.locator("#products tr").count()==8
            page.get_by_role("button",name="What should I restock?").click()
            assert "Laptop sleeve" in page.locator("#chat").inner_text()
            page.locator("#search").fill("keyboard")
            assert page.locator("#products tr").count()==1
            page.locator("#search").fill("")
            page.get_by_role("button",name="Add product").click()
            form=page.locator("#product-form")
            form.locator("[name=name]").fill("Test scanner")
            form.locator("[name=sku]").fill("TEST-001")
            form.locator("[name=qty]").fill("10")
            form.locator("[name=price]").fill("12000")
            form.get_by_role("button",name="Save product").click()
            assert page.locator("#products tr").count()==9
            row=page.locator("#products tr").filter(has_text="Test scanner")
            row.get_by_role("button",name="Adjust").click()
            stock=page.locator("#stock-form")
            stock.locator("[name=direction]").select_option("out")
            stock.locator("[name=amount]").fill("11")
            stock.locator("[name=reason]").fill("Test sale")
            stock.get_by_role("button",name="Confirm movement").click()
            assert "insufficient stock" in page.locator("#stock-error").inner_text()
            stock.locator("[name=amount]").fill("7")
            stock.get_by_role("button",name="Confirm movement").click()
            assert "Low stock" in row.inner_text()
            page.reload()
            assert page.locator("#products tr").filter(has_text="Test scanner").count()==1
            page.get_by_role("button",name="Stock movements").click()
            assert "Stock out" in page.locator("#activity-list").inner_text()
            page.get_by_role("button",name="Products",exact=False).first.click()
            with page.expect_download() as info:
                page.get_by_role("button",name="Export CSV").click()
            assert info.value.suggested_filename=="stockwise-inventory.csv"
            row=page.locator("#products tr").filter(has_text="Test scanner")
            row.get_by_role("button",name="Edit").click()
            form.locator("[name=name]").fill("Updated scanner")
            form.get_by_role("button",name="Save product").click()
            assert page.locator("#products tr").filter(has_text="Updated scanner").count()==1
            page.on("dialog",lambda d:d.accept())
            page.get_by_role("button",name="Delete Updated scanner").click()
            assert page.locator("#products tr").count()==8
            page.get_by_role("button",name="Overview").click()
            assert not errors, errors
            page.set_viewport_size({"width":390,"height":844})
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            browser.close()
            print("PASS: catalog, search, assistant, registration, stock validation, movement history, persistence, export, editing, deletion and mobile width.")
    finally:
        server.terminate()
        server.wait(timeout=5)

if __name__=="__main__": run()
