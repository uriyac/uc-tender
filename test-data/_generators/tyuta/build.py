# build.py — מייצר את תיקיית "טיוטה בע״מ" מתוך data.py
import json, os, sys, shutil
from docx import Document
from docx.shared import Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml.ns import qn
from docx.oxml import OxmlElement
from openpyxl import Workbook
from openpyxl.styles import Font, Alignment, PatternFill
from data import *

OUT = sys.argv[1]
HTML_DIR = sys.argv[2]
if os.path.exists(OUT): shutil.rmtree(OUT)
os.makedirs(HTML_DIR, exist_ok=True)
D = {k: os.path.join(OUT, v) for k, v in {
    "proj": "01 - פרויקטים וניסיון", "cert": "02 - אישורים ותקנים", "fin": "03 - פיננסי",
    "staff": "04 - כוח אדם וכשירות", "cli": "05 - לקוחות והמלצות", "meth": "06 - מתודולוגיה ואיכות"}.items()}
for p in D.values(): os.makedirs(p, exist_ok=True)
PDFS = []
PROJ = {p["id"]: p for p in PROJECTS}

# ─── docx helpers ───
def rtl(par):
    pPr = par._p.get_or_add_pPr(); b = OxmlElement("w:bidi"); b.set(qn("w:val"), "1"); pPr.append(b)
    par.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    for r in par.runs:
        rPr = r._r.get_or_add_rPr(); x = OxmlElement("w:rtl"); x.set(qn("w:val"), "1"); rPr.append(x)
        r.font.name = "Arial"; rPr.rFonts if False else None
    return par
def newdoc():
    d = Document(); st = d.styles["Normal"]; st.font.name = "Arial"; st.font.size = Pt(11)
    st.element.rPr.rFonts.set(qn("w:cs"), "Arial")
    sec = d.sections[0]; ftr = sec.footer.paragraphs[0]; ftr.text = FICT; rtl(ftr)
    for r in ftr.runs: r.font.size = Pt(8); r.font.color.rgb = RGBColor(0x88, 0x88, 0x88)
    return d
def H(d, t, lvl=1): return rtl(d.add_heading(t, lvl))
def P(d, t, bold=False):
    p = d.add_paragraph(); r = p.add_run(t); r.bold = bold; return rtl(p)
def B(d, t): p = d.add_paragraph(style="List Bullet"); p.add_run(t); return rtl(p)
def T(d, rows, header=True):
    t = d.add_table(rows=0, cols=len(rows[0])); t.style = "Table Grid"
    tblPr = t._tbl.tblPr; bv = OxmlElement("w:bidiVisual"); tblPr.append(bv)
    for i, row in enumerate(rows):
        cells = t.add_row().cells
        for c, v in zip(cells, row):
            c.text = str(v); par = c.paragraphs[0]; rtl(par)
            if header and i == 0:
                for r in par.runs: r.bold = True
    d.add_paragraph(); return t
def money(n): return f"{n:,.0f} ₪"

# ─── pdf (HTML → Chromium) ───
CSS = """body{font-family:'DejaVu Sans',Arial;direction:rtl;margin:48px 56px;color:#222;font-size:14px;line-height:1.7}
h1{font-size:26px;text-align:center;margin:8px 0 4px} h2{font-size:17px;text-align:center;color:#555;font-weight:normal;margin:0 0 28px}
.box{border:3px double #335;padding:34px 40px;min-height:820px;position:relative}
.org{text-align:center;font-weight:bold;letter-spacing:1px;color:#335;font-size:15px}
.meta{margin-top:30px} .meta div{margin:4px 0} .sig{margin-top:60px;display:flex;justify-content:space-between}
.stamp{border:2px solid #a33;color:#a33;border-radius:50%;width:120px;height:120px;display:flex;align-items:center;justify-content:center;text-align:center;font-size:12px;transform:rotate(-12deg)}
.fict{position:absolute;bottom:14px;left:0;right:0;text-align:center;font-size:10px;color:#999}
table{border-collapse:collapse;width:100%;margin:14px 0} td,th{border:1px solid #999;padding:6px 8px;text-align:right}"""
def pdf(folder, fname, body):
    html = f'<!doctype html><html dir="rtl" lang="he"><head><meta charset="utf-8"><style>{CSS}</style></head><body><div class="box">{body}<div class="fict">{FICT}</div></div></body></html>'
    hp = os.path.join(HTML_DIR, f"{len(PDFS):03d}.html"); open(hp, "w").write(html)
    PDFS.append({"html": hp, "pdf": os.path.join(folder, fname + ".pdf")})

# ═══ 0. פרופיל חברה (docx) ═══
C = COMPANY
d = newdoc()
H(d, f"{C['name']} — פרופיל חברה", 0)
P(d, C["main_domain"], bold=True)
P(d, f"נוסדה בשנת {C['founded']}. {C['employees']} עובדים, מתוכם {C['certified_staff']} מהנדסים רשומים בכירים. מחזור הכנסות ממוצע בשלוש השנים האחרונות: {C['avg_turnover']}.")
H(d, "פרטי התאגדות")
T(d, [["שדה", "ערך"], ["שם החברה", C["name"]], ["צורת התאגדות", C["legal_entity"]], ["ח.פ", C["reg_no"]], ["מספר עוסק", C["vat_no"]],
      ["שנת ייסוד", C["founded"]], ["כתובת", C["address"]], ["אתר", C["website"]], ["דוא״ל", C["email"]],
      ["איש קשר", f"{C['contact_name']} — {C['key_person_title']}"], ["טלפון", C["contact_phone"]],
      ["מורשי חתימה", "אבי רוזנטל ומירב כהן-שגיא — בחתימה משותפת + חותמת"], ["בעלי מניות", "אבי רוזנטל 70%, מירב כהן-שגיא 30%"]])
H(d, "תחומי פעילות ושירותים")
for s in C["services"].split("; "): B(d, s)
H(d, "מבנה ארגוני")
T(d, [["חטיבה", "עובדים", "תחום"]] + [[a, b, c] for a, b, c in DIVISIONS] + [["סה״כ", C["employees"], ""]])
H(d, "סוגי יועץ ורישום במאגרים")
T(d, [["סוג יועץ", "מאגר", "סטטוס", "תוקף"]] + [list(x) for x in CONSULTANT_TYPES])
P(d, "החברה אינה קבלן רשום ואינה מחזיקה בסיווג קבלני. היא פועלת כמשרד יועצים בלבד ואינה מבצעת עבודות בעצמה.")
H(d, "נתונים לתנאי-סף")
T(d, [["נתון", "ערך"], ["ותק החברה", f"{C['senior_experience_years']} שנים (מאז {C['founded']})"],
      ["מהנדסים רשומים בכירים", C["certified_staff"]], ["ניסיון עם גופים ציבוריים", "כן — כ-88% מההכנסות"],
      ["מחזור שנתי ממוצע 2023–2025", C["avg_turnover"]], ["מחזור 2025", money(FIN["revenue"][2])],
      ["סיווג קבלני", C["classification"]], ["אזורי פעילות", ", ".join(C["regions"])], ["לקוחות בולטים", C["notable_clients"]]])
H(d, "פרויקטים מייצגים")
T(d, [["#", "פרויקט", "לקוח", "שנים", "היקף", "סטטוס"]] + [[p["id"], p["title"], p["client"], p["period"], p["value"], p["status"]] for p in PROJECTS])
H(d, "אישורים ותקנים")
for c in CERTS: B(d, c[1] + (f" — בתוקף עד {c[3]}" if c[3] else ""))
d.save(os.path.join(OUT, "פרופיל חברה - טיוטה בעמ.docx"))

# ═══ 1. פרויקטים (docx לכל פרויקט) ═══
ROLE = {"company": "בוצע על ידי צוות החברה", "subcontractor": "החברה שימשה קבלן משנה", "partner": "בשיתוף עם שותף"}
for p in PROJECTS:
    d = newdoc(); H(d, p["title"], 0)
    P(d, f"לקוח: {p['client']}  |  שנה: {p['year']}", bold=True)
    for line in p["desc"]: P(d, line)
    H(d, "פרטי הפרויקט")
    T(d, [["שדה", "ערך"], ["תקופת ביצוע", p["period"]], ["סטטוס", p["status"]], ["היקף כספי של הפרויקט", p["value"]],
          ["שכר החברה (תמורה)", p["fee"]], ["חטיבה", p["division"]], ["תפקיד החברה", p["role"]], ["אופן ביצוע", ROLE[p["performed"]]],
          ["איש קשר אצל הלקוח", p["contact"]]])
    H(d, "צוות מטעם החברה")
    for t in p["team"]: B(d, t)
    H(d, "היקף וממדים")
    for x in p["dims"]: B(d, x)
    d.save(os.path.join(D["proj"], p["file"] + ".docx"))

# ═══ 2. אישורים (PDF) ═══
ISSUERS = {"ISO": "מכון התקנים-דמו (גוף מסמיך פיקטיבי)", "ניהול": "פקיד שומה-דמו", "ניכוי": "פקיד שומה-דמו",
           "ביטוח": "ביטוח-דמו בע״מ", "רשם": "רשם החברות-דמו", "מורשי": "עו״ד דניאל קורן", "תצהיר": "טיוטה בע״מ — מאומת ע״י עו״ד", "מאגרי": "מינהל רכש-דמו"}
for fname, title, lines, valid, trap in CERTS:
    iss = next((v for k, v in ISSUERS.items() if k in fname), "גוף-דמו")
    body = f'<div class="org">{iss}</div><h1>{title}</h1><h2>ניתן בזאת לחברת {C["name"]}, ח.פ {C["reg_no"]}</h2>'
    body += "".join(f"<p>{l}</p>" for l in lines)
    body += '<div class="meta">' + f"<div>תאריך הנפקה: {'01/09/2025' if 'ISO' in fname else '02/04/2026'}</div>"
    if valid: body += f"<div><b>בתוקף עד: {valid}</b></div>"
    body += f'<div>מספר אסמכתא: DEMO-{100000 + sum(map(ord, fname)) * 37 % 900000}</div></div>'
    body += '<div class="sig"><div>__________________<br>חתימה</div><div class="stamp">חותמת<br>פיקטיבית</div></div>'
    pdf(D["cert"], fname, body)

# ═══ 3. פיננסי ═══
wb = Workbook(); ws = wb.active; ws.title = "דוח רווח והפסד"; ws.sheet_view.rightToLeft = True
Y = FIN["years"]; hdr = Font(bold=True); fill = PatternFill("solid", fgColor="DDE4F0")
def sheet_rows(ws, rows):
    for r in rows: ws.append(r)
    for c in ws[1]: c.font = hdr; c.fill = fill
    ws.column_dimensions["A"].width = 42
    for col in "BCDE": ws.column_dimensions[col].width = 16
    for row in ws.iter_rows(min_row=2):
        for c in row[1:]:
            if isinstance(c.value, (int, float)) and c.value > 1: c.number_format = "#,##0"
gp = [FIN["revenue"][i] - FIN["cogs"][i] for i in range(3)]
op = [gp[i] - FIN["opex"][i] for i in range(3)]
pbt = [op[i] - FIN["fin_exp"][i] for i in range(3)]
net = [pbt[i] - FIN["tax"][i] for i in range(3)]
sheet_rows(ws, [["סעיף (₪)"] + Y,
    ["הכנסות — ניהול ופיקוח"] + FIN["rev_eng_mgmt"], ["הכנסות — תכנון וייעוץ"] + FIN["rev_eng_design"], ["הכנסות — מערכות מידע ו-GIS"] + FIN["rev_it"],
    ["סה״כ הכנסות (מחזור)"] + FIN["revenue"], ["עלות ההכנסות"] + FIN["cogs"], ["רווח גולמי"] + gp, ["הוצאות הנהלה וכלליות"] + FIN["opex"],
    ["רווח תפעולי"] + op, ["הוצאות מימון"] + FIN["fin_exp"], ["רווח לפני מס"] + pbt, ["מסים על ההכנסה"] + FIN["tax"], ["רווח נקי"] + net,
    [], ["מחזור ממוצע 3 שנים", round(sum(FIN["revenue"]) / 3)], ["שיעור הכנסות מגופים ציבוריים"] + [f"{int(x*100)}%" for x in FIN["public_share"]]])
ws2 = wb.create_sheet("מאזן"); ws2.sheet_view.rightToLeft = True
sheet_rows(ws2, [["סעיף (₪) — ליום 31/12"] + Y, ["מזומנים ושווי מזומנים"] + FIN["cash"], ["נכסים שוטפים"] + FIN["current_assets"],
    ["סך הנכסים"] + FIN["total_assets"], ["התחייבויות שוטפות"] + FIN["current_liab"], ["הון עצמי"] + FIN["equity"],
    ["יחס שוטף"] + [round(FIN["current_assets"][i] / FIN["current_liab"][i], 2) for i in range(3)],
    ["הון חוזר"] + [FIN["current_assets"][i] - FIN["current_liab"][i] for i in range(3)]])
ws3 = wb.create_sheet("נתונים תפעוליים"); ws3.sheet_view.rightToLeft = True
sheet_rows(ws3, [["נתון"] + Y, ["מספר עובדים (סוף שנה)"] + FIN["employees"], ["הכנסה לעובד"] + [round(FIN["revenue"][i] / FIN["employees"][i]) for i in range(3)],
    [], ["צבר הזמנות חתום לשנת 2026", FIN["backlog_2026"]], ["הערת עסק חי בדוחות", "אין"], ["חובות למס / ביטוח לאומי", "אין"]])
wb.save(os.path.join(D["fin"], "דוח כספי ומחזור 2023-2025.xlsx"))

pdf(D["fin"], "אישור רו״ח על מחזור הכנסות", f"""<div class="org">משרד רו״ח-דמו ושות׳ (פיקטיבי)</div><h1>אישור רואה חשבון על מחזור הכנסות</h1>
<h2>לכבוד: ועדת המכרזים</h2><p>לבקשת {C['name']}, ח.פ {C['reg_no']}, ביקרנו את הדוחות הכספיים של החברה לשנים {Y[0]}–{Y[2]}.</p>
<p>הרינו לאשר כי מחזור ההכנסות של החברה, כפי שהוא משתקף בדוחות הכספיים המבוקרים, הינו:</p>
<table><tr><th>שנה</th><th>מחזור הכנסות (ללא מע״מ)</th></tr>{''.join(f'<tr><td>{y}</td><td>{money(v)}</td></tr>' for y, v in zip(Y, FIN['revenue']))}
<tr><td><b>ממוצע שנתי</b></td><td><b>{money(sum(FIN['revenue'])/3)}</b></td></tr></table>
<p>הדוחות הכספיים אינם כוללים הערת עסק חי (״הערת עסק חי״ — אזהרה שהחברה עלולה לא לשרוד).</p>
<div class="meta"><div>תאריך: 15/04/2026</div></div><div class="sig"><div>__________________<br>רו״ח-דמו, רואה חשבון</div><div class="stamp">חותמת<br>פיקטיבית</div></div>""")

d = newdoc(); H(d, "תמצית דוחות כספיים מבוקרים 2023–2025", 0)
P(d, f"{C['name']} — תמצית לצורך מכרזים. הדוחות המלאים בוקרו על ידי משרד רו״ח-דמו ושות׳ ולא כוללים הערת עסק חי.")
T(d, [["סעיף"] + [str(y) for y in Y], ["מחזור הכנסות"] + [money(v) for v in FIN["revenue"]], ["רווח תפעולי"] + [money(v) for v in op],
      ["רווח נקי"] + [money(v) for v in net], ["הון עצמי"] + [money(v) for v in FIN["equity"]], ["מספר עובדים"] + FIN["employees"]])
P(d, f"מחזור ממוצע: {money(sum(FIN['revenue'])/3)}. צבר הזמנות חתום ל-2026: {money(FIN['backlog_2026'])}.")
d.save(os.path.join(D["fin"], "תמצית דוחות כספיים.docx"))

# ═══ 4. כוח אדם ═══
for pp in PEOPLE:
    d = newdoc(); H(d, f"קורות חיים — {pp['name']}", 0)
    P(d, f"{pp['role']}  |  {pp['years']} שנות ניסיון מקצועי", bold=True)
    H(d, "השכלה"); [B(d, e) for e in pp["edu"]]
    H(d, "רישוי והסמכות"); [B(d, e) for e in pp["lic"]]
    H(d, "ניסיון תעסוקתי"); T(d, [["תקופה", "מעסיק", "תפקיד"]] + [list(h) for h in pp["hist"]])
    if pp["projects"]:
        H(d, "פרויקטים נבחרים בטיוטה בע״מ")
        T(d, [["פרויקט", "לקוח", "שנים", "היקף"]] + [[PROJ[i]["title"], PROJ[i]["client"], PROJ[i]["period"], PROJ[i]["value"]] for i in pp["projects"]])
    d.save(os.path.join(D["staff"], f"קורות חיים - {pp['name'].replace('ד״ר ','').replace('רו״ח ','').replace('עו״ד ','')}.docx"))

wb = Workbook(); ws = wb.active; ws.title = "אנשי מפתח"; ws.sheet_view.rightToLeft = True
sheet_rows(ws, [["שם", "תפקיד", "שנות ניסיון", "השכלה", "רישוי"]] + [[p["name"], p["role"], p["years"], "; ".join(p["edu"]), "; ".join(p["lic"])] for p in PEOPLE])
ws.column_dimensions["B"].width = 36; ws.column_dimensions["D"].width = 50; ws.column_dimensions["E"].width = 50
ws2 = wb.create_sheet("מצבת כוח אדם"); ws2.sheet_view.rightToLeft = True
roster = [["חטיבה", "תפקיד", "מספר עובדים", "מתוכם רשומים / מוסמכים"],
    ["ניהול ופיקוח", "מנהלי פרויקטים (מהנדסים)", 9, 9], ["ניהול ופיקוח", "מפקחים (מהנדסים / הנדסאים)", 22, 14], ["ניהול ופיקוח", "ממוני בטיחות", 3, 3], ["ניהול ופיקוח", "חשבי כמויות ובקרי תקציב", 7, 0],
    ["תכנון וייעוץ", "מהנדסי תנועה", 5, 4], ["תכנון וייעוץ", "מהנדסי מים וביוב", 5, 4], ["תכנון וייעוץ", "מהנדסי קונסטרוקציה", 4, 4], ["תכנון וייעוץ", "שרטטים ומתכנני CAD", 3, 0],
    ["מערכות מידע", "מפתחים ואנליסטים", 12, 0], ["מערכות מידע", "אנשי GIS", 6, 0], ["מערכות מידע", "אבטחת מידע ותשתיות", 4, 2],
    ["מטה", "כספים, שכר, משא״ן, משפטי, איכות", 6, 2], ["סה״כ", "", 86, 42]]
sheet_rows(ws2, roster); ws2.column_dimensions["B"].width = 36
wb.save(os.path.join(D["staff"], "מצבת כוח אדם ואנשי מפתח.xlsx"))

# ═══ 5. לקוחות והמלצות ═══
for org, signer, pids, text in RECS:
    body = f'<div class="org">{org}</div><h1>מכתב המלצה</h1><h2>לכבוד: כל המעוניין</h2><p><b>הנדון: המלצה על {C["name"]}</b></p><p>{text}</p>'
    body += "<p>פרויקטים: " + "; ".join(f"{PROJ[i.strip()]['title']} ({PROJ[i.strip()]['period']}, {PROJ[i.strip()]['value']})" for i in pids.split(",")) + "</p>"
    body += f'<div class="meta"><div>תאריך: 10/03/2026</div></div><div class="sig"><div>__________________<br>{signer}</div><div class="stamp">חותמת<br>פיקטיבית</div></div>'
    pdf(D["cli"], f"מכתב המלצה - {org.split(' — ')[0]}" + (" - מערכות מידע" if "—" in org else ""), body)
wb = Workbook(); ws = wb.active; ws.title = "רשימת לקוחות"; ws.sheet_view.rightToLeft = True
sheet_rows(ws, [["לקוח", "סוג גוף", "פרויקטים", "היקף מצטבר (₪)", "איש קשר", "שנים"],
    ["עיריית רמת-אלון", "רשות מקומית", "P01, P05*, P08", 52_000_000 + 3_900_000, "אינג׳ רונית שגב / ניר אשכנזי", "2020–2024"],
    ["החברה הכלכלית רמת-אלון", "תאגיד עירוני", "P06", 64_000_000, "אלון גפן", "2024–2026"],
    ["תאגיד המים מי-אלונים", "תאגיד מים", "P02, P10", 36_200_000, "עידו ברנע", "2023–2025"],
    ["עיריית נווה-דרור", "רשות מקומית", "P03, P07, P11", 30_700_000, "אורית לנדאו / יואב רז", "2017–2022"],
    ["מועצה אזורית גבעות-הדר", "רשות מקומית", "P04, P09, P12", 25_750_000, "שגיא נבון / מיכל ששון", "2019–2024"],
    [], ["* P05 בוצע כקבלן משנה של אלפא-הנדסה — הלקוח הישיר אינו העירייה"]])
ws.column_dimensions["E"].width = 30
wb.save(os.path.join(D["cli"], "רשימת לקוחות ואנשי קשר.xlsx"))

# ═══ 6. מתודולוגיה ═══
d = newdoc(); H(d, "מתודולוגיית ניהול ופיקוח פרויקטים — טיוטה בע״מ", 0)
P(d, "מסמך זה מתאר את שיטת העבודה של החברה בניהול ופיקוח פרויקטים הנדסיים עבור גופים ציבוריים, ומשמש כבסיס לפרק ״הצעה איכותית״ במכרזים.")
for h, items in [
    ("שלב 1 — התנעה", ["פגישת התנעה עם המזמין והגדרת יעדים, תקציב ולוח זמנים", "מינוי מנהל פרויקט ייעודי ומפקח צמוד", "הקמת תיק פרויקט דיגיטלי במערכת ה-PMIS של החברה"]),
    ("שלב 2 — ניהול תכנון", ["ניהול ותיאום צוות המתכננים", "בקרת תכנון ובדיקת כתבי כמויות ואומדנים", "ניהול סיכונים — מפת סיכונים מתעדכנת חודשית"]),
    ("שלב 3 — מכרז ביצוע", ["הכנת מסמכי מכרז ותנאי סף לקבלנים", "בדיקת הצעות, ניתוח מחירים והמלצה לוועדה"]),
    ("שלב 4 — פיקוח ביצוע", ["פיקוח ביצוע צמוד ויומן עבודה דיגיטלי", "בקרת איכות לפי תוכנית בקרת איכות (תב״א) ובדיקות מעבדה", "בטיחות — ממונה בטיחות מוסמך, סיורים שבועיים", "דוח חודשי למזמין: התקדמות, תקציב, סיכונים"]),
    ("שלב 5 — מסירה וסגירה", ["מסירה בשלבים, רשימת ליקויים ומעקב תיקון", "חשבון סופי ותיק מתקן", "סקר שביעות רצון לקוח"]),
    ("מדדי ביצוע (KPI)", ["סטייה מתקציב — יעד עד 5%", "סטייה מלוח זמנים — יעד עד 10%", "אפס תאונות עבודה מדווחות", "שביעות רצון לקוח — יעד 4.5 מתוך 5"]),
]:
    H(d, h); [B(d, i) for i in items]
d.save(os.path.join(D["meth"], "מתודולוגיית ניהול ופיקוח.docx"))

d = newdoc(); H(d, "מתודולוגיית פרויקטי מערכות מידע ו-GIS", 0)
for h, items in [
    ("אפיון", ["סדנאות אפיון עם משתמשי הקצה", "מסמך אפיון פונקציונלי ומסמך ארכיטקטורה"]),
    ("פיתוח והקמה", ["פיתוח בספרינטים של שבועיים", "סביבות פיתוח / בדיקות / ייצור נפרדות", "בדיקות קבלה (UAT) עם המזמין"]),
    ("אבטחת מידע", ["עבודה לפי ISO 27001", "סקר סיכונים ומבדק חדירה לפני עלייה לאוויר", "הצפנת מידע במנוחה ובתעבורה, הרשאות לפי תפקיד"]),
    ("הטמעה ותמיכה", ["הדרכות למשתמשים ולמנהלי מערכת", "SLA: תקלה קריטית — מענה תוך 2 שעות, תיקון תוך 8 שעות", "מוקד תמיכה בימים א׳–ה׳ 08:00–18:00"]),
]:
    H(d, h); [B(d, i) for i in items]
d.save(os.path.join(D["meth"], "מתודולוגיית מערכות מידע ו-GIS.docx"))

d = newdoc(); H(d, "נוהל בטיחות ואיכות באתרי פיקוח", 0)
for i in ["החברה מחזיקה ב-ISO 9001 וב-ISO 45001 בתוקף", "בכל אתר פעיל ממונה ממונה בטיחות מטעם החברה", "תדריך בטיחות לכל מפקח חדש לפני כניסה לאתר",
          "דיווח על כמעט-תאונה תוך 24 שעות", "ביקורת איכות פנימית אחת לרבעון בכל פרויקט פעיל"]: B(d, i)
d.save(os.path.join(D["meth"], "נוהל בטיחות ואיכות.docx"))

json.dump(PDFS, open(os.path.join(HTML_DIR, "manifest.json"), "w"), ensure_ascii=False)
print("docx/xlsx done; pdfs pending:", len(PDFS))
