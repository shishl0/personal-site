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

def lines(x, y, w, n, gap=14, col="#999"):
    return ''.join(f'<line x1="{x}" y1="{y+i*gap}" x2="{x+w-(40 if i==n-1 else 0)}" y2="{y+i*gap}" stroke="{col}" stroke-width="3"/>' for i in range(n))

def ridge(x, y, w, h):
    pts = [(0, .9), (.12, .7), (.22, .78), (.35, .45), (.47, .6), (.62, .2), (.75, .5), (.88, .35), (1, .55)]
    p = ' '.join(f'{x+px*w:.0f},{y+py*h:.0f}' for px, py in pts)
    return f'<polyline points="{p}" fill="none" stroke="#E0A526" stroke-width="3"/>'

# Design v1.1: a dark frame (side column / header, hero) around a light reading area. Wireframes only show the structure.
NIGHT = "#0B2530"
NAV = ["Home", "Education", "Subjects", "Interests", "Projects", "Plans", "Contact"]

def dark_text(x, y, t, size=14, weight=400, fill="#F5F8F9"):
    return f'<text x="{x}" y="{y}" font-size="{size}" font-weight="{weight}" fill="{fill}">{t}</text>'

def side_column(h, current=None, lang_y=700):
    b = f'<rect x="0" y="0" width="250" height="{h}" fill="{NIGHT}"/>'
    b += dark_text(30, 62, "Kanat Bizhan", 16, 700)
    for i, n in enumerate(NAV):
        y = 120 + i * 34
        if n == current:
            b += f'<rect x="30" y="{y-18}" width="4" height="26" fill="#E0A526"/>'
        b += dark_text(46, y, n, 14, 700 if n == current else 400)
    b += dark_text(46, lang_y, "қаз · рус · eng", 13)
    b += dark_text(46, lang_y + 22, "(language selector, current marked)", 11, 400, "#A9C3CC")
    return b

# ---------- desktop home 1280 x 800 ----------
b = side_column(800, "Home", 740)
b += f'<rect x="250" y="0" width="1030" height="420" fill="{NIGHT}"/>'
b += '<text x="300" y="80" font-size="22" font-weight="700" fill="#F5F8F9">H1: introduction (one sentence, large serif)</text>'
b += lines(300, 110, 620, 3, col="#A9C3CC")
b += '<polygon points="250,420 250,330 400,300 520,340 660,260 800,330 940,280 1100,340 1280,300 1280,420" fill="#1C5A70"/>'
b += ridge(250, 280, 1030, 110)
for px, py in [(.12, .7), (.35, .45), (.62, .2), (.88, .35)]:
    b += f'<circle cx="{250+px*1030:.0f}" cy="{280+py*110:.0f}" r="7" fill="#E0A526" stroke="#F5F8F9" stroke-width="2"/>'
b += box(300, 440, 600, 24, "H2 + one line: the four waypoints of the route", "#fff", size=12)
for i, c in enumerate(["2024", "2024–2026", "Now", "Next"]):
    b += box(300 + i * 235, 480, 215, 110, f"{c}: label + 2–4 lines", "#fff", dash=True)
b += box(300, 620, 440, 50, "Link: Education", "#fff"); b += box(760, 620, 440, 50, "Link: Projects", "#fff")
b += box(250, 720, 1030, 70, "Footer: AI-use note · privacy link · © year", "#f6f9fa", size=12)
open(OUT / "wireframe_desktop_home.svg", "w").write(svg(1280, 800, b, "Wireframe: desktop home (dark side column and hero, light reading area)"))

# ---------- desktop content page 1280 x 700 ----------
b = side_column(700, "Education", 640)
b += '<polygon points="300,60 318,40 330,52 346,30 362,60" fill="#E0A526"/>'
b += box(300, 72, 700, 56, "H1: page title (small gold ridge above it)", "#fff", size=15)
b += lines(300, 150, 620, 4)
b += box(300, 230, 700, 70, "H2 + definition list (KBTU / major / year / school)", "#fff", dash=True, size=12)
b += box(300, 320, 700, 120, "H2 + list of items (e.g. subjects, each with one sentence)", "#fff", dash=True, size=12)
b += box(300, 480, 330, 50, "← previous page", "#fff"); b += box(670, 480, 330, 50, "next page →", "#fff")
b += box(250, 620, 1030, 70, "Footer", "#f6f9fa", size=12)
open(OUT / "wireframe_desktop_content.svg", "w").write(svg(1280, 700, b, "Wireframe: desktop content page"))

# ---------- mobile home 390 x 800 and menu open ----------
def mobile(menu_open):
    b = f'<rect x="0" y="0" width="390" height="{148 if not menu_open else 150}" fill="{NIGHT}"/>'
    b += dark_text(16, 34, "Kanat Bizhan", 15, 700)
    b += f'<rect x="270" y="52" width="106" height="40" fill="none" stroke="#A9C3CC" stroke-width="2"/>' + dark_text(298, 77, "Menu", 13, 700)
    b += f'<line x1="0" y1="104" x2="390" y2="104" stroke="#27535F"/>' + dark_text(60, 132, "қаз · рус · eng (always visible)", 12)
    y = 150
    if menu_open:
        for i, n in enumerate(NAV):
            b += f'<rect x="0" y="{y + i * 46}" width="390" height="46" fill="{NIGHT}" stroke="#27535F"/>' + dark_text(16, y + 29 + i * 46, n)
        b += box(0, y + 7 * 46 + 10, 390, 60, "(content is pushed down, not covered)", "#fff", dash=True, size=11)
        return svg(390, 640 + 50, b, "Wireframe: mobile menu open")
    b += f'<rect x="0" y="{y}" width="390" height="250" fill="{NIGHT}"/>'
    b += '<text x="16" y="190" font-size="15" font-weight="700" fill="#F5F8F9">H1 introduction (large serif)</text>'
    b += lines(16, 220, 340, 3, col="#A9C3CC")
    b += '<polygon points="0,400 0,370 90,350 180,375 260,340 390,365 390,400" fill="#1C5A70"/>'
    b += ridge(0, 345, 390, 55)
    b += box(16, y + 270, 358, 30, "H2: the route", "#fff", size=12)
    for i, c in enumerate(["2024", "2024–2026", "Now", "Next"]):
        b += box(16, y + 315 + i * 70, 358, 58, f"{c}: label + 1–3 lines", "#fff", dash=True, size=12)
    b += box(16, y + 610, 358, 48, "Link: Education", "#fff")
    return svg(390, 900, b, "Wireframe: mobile home")
open(OUT / "wireframe_mobile_home.svg", "w").write(mobile(False))
open(OUT / "wireframe_mobile_menu.svg", "w").write(mobile(True))
print("ok")
