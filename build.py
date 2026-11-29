# Builds index.html (the playable game) by inlining src/engine.js into src/ui.html.
import pathlib
root = pathlib.Path(__file__).parent
ui = (root / "src/ui.html").read_text()
engine = (root / "src/engine.js").read_text()
(root / "index.html").write_text(ui.replace("/*ENGINE*/", engine))
print("wrote index.html")
