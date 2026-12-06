#!/usr/bin/env python3
"""Generates the low-fidelity wireframes as editable SVG files (no dependencies).
Run: python3 docs/diagrams/make_wireframes.py"""
import pathlib
OUT = pathlib.Path(__file__).parent

def svg(w, h, body, title):
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" font-family="Helvetica, Arial, sans-serif" font-size="13">
<title>{title}</title>
<rect x="0" y="0" width="{w}" height="{h}" fill="#fff" stroke="#333" stroke-width="2"/>
{body}
</svg>
'''

def box(x, y, w, h, label="", fill="#eef2f3", dash=False, size=13, anchor="middle"):
    d = ' stroke-dasharray="5 4"' if dash else ''
    tx = x + w / 2 if anchor == "middle" else x + 8
    ty = y + h / 2 + 5
    t = f'<text x="{tx}" y="{ty}" text-anchor="{anchor}" font-size="{size}" fill="#222">{label}</text>' if label else ''
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{fill}" stroke="#555"{d}/>{t}'

def lines(x, y, w, n, gap=14):
    return ''.join(f'<line x1="{x}" y1="{y+i*gap}" x2="{x+w-(40 if i==n-1 else 0)}" y2="{y+i*gap}" stroke="#999" stroke-width="3"/>' for i in range(n))

def ridge(x, y, w, h):
    pts = [(0, .9), (.12, .7), (.22, .78), (.35, .45), (.47, .6), (.62, .2), (.75, .5), (.88, .35), (1, .55)]
    p = ' '.join(f'{x+px*w:.0f},{y+py*h:.0f}' for px, py in pts)
    return f'<polyline points="{p}" fill="none" stroke="#1F5F7F" stroke-width="3"/>'

# ---------- desktop home 1280 x 800 ----------
b = ''
b += box(30, 30, 200, 740, "", "#f6f9fa")
b += '<text x="46" y="62" font-size="16" font-weight="700">Kanat Bizhan</text>'
for i, n in enumerate(["Home", "Education", "Subjects", "Interests", "Projects", "Plans", "Contact"]):
    b += f'<text x="46" y="{110+i*34}" font-size="14">{n}</text>'
b += '<text x="46" y="700" font-size="13">қаз · рус · eng</text>'
b += '<text x="46" y="722" font-size="11" fill="#555">(language selector, current marked)</text>'
b += box(270, 40, 900, 60, "H1: introduction (one sentence)", "#fff", size=15)
b += lines(270, 120, 620, 3)
b += ridge(270, 190, 960, 150)
for i, (px, py) in enumerate([(0.0, .9), (.35, .45), (.62, .2), (1, .55)]):
    b += f'<circle cx="{270+px*960:.0f}" cy="{190+py*150:.0f}" r="7" fill="#E0A526" stroke="#333"/>'
cols = ["School", "KBTU", "Now", "Next"]
for i, c in enumerate(cols):
    x = 270 + i * 235
    b += box(x, 360 + (3 - i) * 0, 215, 110, f"{c}: label + 2 lines", "#fff", dash=True)
b += box(270, 500, 900, 40, "Text list of the same four waypoints is the real content (SVG is decorative)", "#fff", dash=True, size=12)
b += box(270, 560, 440, 80, "Link: Education", "#fff"); b += box(730, 560, 440, 80, "Link: Projects", "#fff")
b += box(270, 720, 900, 40, "Footer: AI-use note · privacy link · © year", "#f6f9fa", size=12)
open(OUT / "wireframe_desktop_home.svg", "w").write(svg(1280, 800, b, "Wireframe: desktop home"))

# ---------- desktop content page 1280 x 700 ----------
b = box(30, 30, 200, 640, "", "#f6f9fa")
b += '<text x="46" y="62" font-size="16" font-weight="700">Kanat Bizhan</text>'
for i, n in enumerate(["Home", "Education", "Subjects", "Interests", "Projects", "Plans", "Contact"]):
    b += f'<text x="46" y="{110+i*34}" font-size="14" font-weight="{700 if n=="Education" else 400}">{n}</text>'
b += '<text x="46" y="610" font-size="13">қаз · рус · eng</text>'
b += box(270, 40, 700, 56, "H1: page title", "#fff", size=15)
b += lines(270, 120, 620, 4)
b += ridge(270, 200, 700, 30)
b += box(270, 250, 700, 70, "H2 + definition list (KBTU / major / year / school)", "#fff", dash=True, size=12)
b += box(270, 340, 700, 120, "H2 + list of items (e.g. subjects, each with one sentence)", "#fff", dash=True, size=12)
b += box(270, 480, 330, 50, "← previous page", "#fff"); b += box(640, 480, 330, 50, "next page →", "#fff")
b += box(270, 620, 900, 40, "Footer", "#f6f9fa", size=12)
open(OUT / "wireframe_desktop_content.svg", "w").write(svg(1280, 700, b, "Wireframe: desktop content page"))

# ---------- mobile home 390 x 800 and menu open ----------
def mobile(menu_open):
    b = box(0, 0, 390, 56, "", "#f6f9fa")
    b += '<text x="16" y="34" font-size="15" font-weight="700">Kanat Bizhan</text>'
    b += box(280, 10, 96, 36, "Menu", "#fff")
    b += box(0, 56, 390, 40, "қаз · рус · eng (always visible)", "#fff", size=12)
    y = 100
    if menu_open:
        for i, n in enumerate(["Home", "Education", "Subjects", "Interests", "Projects", "Plans", "Contact"]):
            b += box(0, y + i * 46, 390, 46, n, "#eef2f3")
        b += box(0, y + 7 * 46 + 10, 390, 60, "(content is pushed down, not covered)", "#fff", dash=True, size=11)
        return svg(390, 640, b, "Wireframe: mobile menu open")
    b += box(16, y + 4, 358, 54, "H1 introduction", "#fff", size=14)
    b += lines(16, y + 84, 340, 3)
    b += ridge(0, y + 130, 390, 70)
    for i, c in enumerate(["School", "KBTU", "Now", "Next"]):
        b += box(16, y + 220 + i * 70, 358, 58, f"{c}: label + 1–2 lines", "#fff", dash=True, size=12)
    b += box(16, y + 510, 358, 48, "Link: Education", "#fff"); b += box(16, y + 566, 358, 48, "Link: Projects", "#fff")
    b += box(0, y + 640, 390, 50, "Footer", "#f6f9fa", size=12)
    return svg(390, 800, b, "Wireframe: mobile home")
open(OUT / "wireframe_mobile_home.svg", "w").write(mobile(False))
open(OUT / "wireframe_mobile_menu.svg", "w").write(mobile(True))
print("ok")
