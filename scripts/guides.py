"""Writes the two newer guide pages and the 100 day PDFs. Needs Chrome and Playwright: python3 scripts/guides.py [pdf]"""
import json,re,sys
from pathlib import Path
ROOT=Path(__file__).resolve().parent.parent;URL='https://chillar.2squarestudio.in/'
def inr(n):
    s=str(n);h,t=s[:-3],s[-3:];o=[]
    while len(h)>2:o.insert(0,h[-2:]);h=h[:-2]
    return '₹'+(','.join(([h] if h else [])+o+[t]) if len(s)>3 else s)
S=lambda a,b:sum(range(a,b+1))
def page(slug,title,desc,h1,crumb,body,script=''):
    u=URL+slug+'/'
    ld={"@context":"https://schema.org","@graph":[{"@type":"Organization","@id":"https://2squarestudio.in/#org","name":"2Square Studio","url":"https://2squarestudio.in"},
     {"@type":"Article","headline":h1,"description":desc,"inLanguage":"en-IN","datePublished":"2027-01-02","dateModified":"2027-01-02","mainEntityOfPage":u,"image":URL+"og.jpg","author":{"@id":"https://2squarestudio.in/#org"},"publisher":{"@id":"https://2squarestudio.in/#org"}},
     {"@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":1,"name":"Chillar","item":URL},{"@type":"ListItem","position":2,"name":crumb,"item":u}]}]}
    html=f'''<!DOCTYPE html>
<html lang="en-IN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{title}</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="{u}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Chillar">
<meta property="og:title" content="{h1}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{u}">
<meta property="og:image" content="{URL}og.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Chillar jar full of coins">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" media="(prefers-color-scheme: light)" content="#ffffff">
<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#000000">
<link rel="icon" href="../icons/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="../icons/icon-180.png">
<link rel="stylesheet" href="../css/styles.css?v=10">
<script type="application/ld+json">
{json.dumps(ld,ensure_ascii=False,separators=(',',':'))}
</script>
<!-- Counts visits. Links into the app carry a challenge after the #, so data-exclude-hash must stay. -->
<script defer src="https://cloud.umami.is/script.js" data-website-id="4f770725-7ad2-40a1-b7d6-91365a947144" data-domains="chillar.2squarestudio.in" data-exclude-hash="true"></script>
</head>
<body>
<header><div><a class="logo" href="../" style="text-decoration:none">Chillar</a><a class="icon" style="padding:0 10px;text-decoration:none" href="../">Open the jar</a></div></header>
<main class="guide">
<h1>{h1}</h1>
<p class="by">By <a href="https://2squarestudio.in">2Square Studio</a>, updated <time datetime="2027-01-02">2 January 2027</time></p>
{body}
</main>
<footer><p>We count visits and PDF downloads, without names or cookies.</p><p>Made by <a href="https://2squarestudio.in">2Square Studio</a></p></footer>{script}
</body>
</html>
'''
    (ROOT/slug).mkdir(exist_ok=True);(ROOT/slug/'index.html').write_text(html)
def table(cap,head,rows,foot=None):
    r=lambda c,t:'<tr>'+''.join(f'<{t}>{x}</{t}>' for x in c)+'</tr>'
    return f'<div class="wide"><table class="fit"><caption>{cap}</caption><thead>'+'<tr>'+''.join(f'<th scope="col">{x}</th>' for x in head)+'</tr></thead><tbody>'+''.join(r(x,'td') for x in rows)+(r(foot,'th') if foot else '')+'</tbody></table></div>'
K=(5,10,20);tot=S(1,100);assert tot*20==101000
blocks=[('1 to 30',S(1,30)),('31 to 60',S(31,60)),('61 to 90',S(61,90)),('91 to 100',S(91,100))];assert sum(b for _,b in blocks)==tot
PDF='100-days-saving-challenge-chart-{}-rupee.pdf'
pdfs=''.join(f'<a class="btn quiet" href="{PDF.format(k)}" download aria-label="Download the ₹{k} step chart as a PDF, total {inr(tot*k)}">₹{k} PDF</a>' for k in K[::-1])
cells=''.join(f'<span>{d*20}</span>' for d in range(1,101))
page('100-days-saving-challenge','Save ₹1 Lakh in 100 Days: Challenge Chart and Free PDF','The 100 days saving challenge: 100 boxes from ₹20 to ₹2,000 add up to ₹1,01,000. Free chart, PDF and the honest monthly cost.','Save ₹1 lakh in 100 days: chart, PDF and the honest math','100 days saving challenge',f'''<p class="lead">To save ₹1 lakh in 100 days, save ₹20 on day 1 and go up by ₹20 each day until ₹2,000 on day 100. The 100 amounts add up to ₹1,01,000. That is about ₹1,010 a day, or a little over ₹30,000 a month.</p>
<a class="btn" href="../#start-INR-20-100">Start this jar, free</a>
<p class="soft" style="margin-top:12px">Opens with the ₹20 step and 100 days already picked. No login.</p>
<section class="pdfs"><h2 id="pdf">Download the chart as a PDF</h2>
<p>One A4 page with 100 boxes. The ₹20 chart reaches ₹1,01,000, ₹10 reaches {inr(tot*10)} and ₹5 reaches {inr(tot*5)}.</p>
<div style="grid-template-columns:repeat(3,1fr)">{pdfs}</div></section>
<h2>The ₹1 lakh chart</h2>
<p>Cross off one box a day, in any order. The total stays ₹1,01,000.</p>
<div class="sheet365" style="margin-top:16px;grid-template-columns:repeat(auto-fill,minmax(46px,1fr))">{cells}</div>
<h2>Can you really do it on your salary?</h2>
<p>On a ₹25,000 salary, no. The challenge needs about ₹30,300 every 30 days. It works if you have that much left after expenses, if two people share it, or if a bonus covers the big boxes. If not, use a smaller step for the same 100 days.</p>
{table('Three sizes of the same challenge',['Step','Total','Average a day','Biggest box'],[[f'₹{k}',inr(tot*k),f'₹{tot*k/100:,.0f}' if k!=5 else '₹252.50',inr(100*k)] for k in K[::-1]])}
<h2>Why the last month hurts</h2>
<p>If you follow the days in order, the first 30 days need {inr(blocks[0][1]*20)} and days 61 to 90 need {inr(blocks[2][1]*20)}, almost five times as much.</p>
{table('What each part needs if you go in order',['Days','₹5','₹10','₹20'],[[n]+[inr(b*k) for k in K] for n,b in blocks],['Total']+[inr(tot*k) for k in K])}
<h2>The pairing trick</h2>
<p>Pair the smallest box with the biggest. ₹20 and ₹2,000 make ₹2,020. ₹40 and ₹1,980 make ₹2,020 too, and so does every pair after that. There are 50 pairs, so one pair every two days keeps each week the same size.</p>
<p>Paid once a month? Cover 15 pairs on payday for ₹30,300 and you are done for 30 days.</p>
<h2>What if I miss a day?</h2>
<p>Nothing is lost. The boxes have no fixed date, so fill two small ones later or one big one on payday. In Chillar you can also <a href="../saving-challenge-without-pressure/">take a day off</a> without breaking your streak.</p>
<h2>When does it end?</h2>
<p>Day 100 falls 99 days after day 1. Start on 3 January 2027 and you finish on 12 April 2027.</p>
<h2>Where to keep the money</h2>
<p>Use a savings account you do not spend from. A hundred days is too short for shares, which can fall just when you need the money. If you have a credit card balance, pay that first. Its interest costs far more than a savings account pays.</p>
<p>Want a full year instead? See the <a href="../365-days-saving-challenge/">365 days saving challenge chart</a>.</p>
<a class="btn" href="../#start-INR-20-100">Start this jar, free</a>''','\n<script type="module" src="../js/pdf.js"></script>')
w52=S(1,52);assert w52==1378
page('saving-challenge-without-pressure','Saving Challenge Without Pressure: Free, No Login | Chillar','A saving challenge for tight months and irregular income. Take days off, shrink the boxes, keep your streak. Free in the browser, no login.','A saving challenge without the pressure','Saving challenge without pressure',f'''<p class="lead">Chillar is a free saving challenge that runs in your browser and changes with your money. Each day it asks how your pocket is. If it is empty, you take the day off and lose nothing. There is no login, no bank link and no message saying you are behind.</p>
<a class="btn" href="../">Start a jar, free</a>
<h2>Why most saving challenges feel heavy</h2>
<p>They fix the amount for each day and get harder as you go. In the 365 day challenge with a ₹1 step, January needs ₹496 and December needs ₹10,850. Miss a week and a normal chart turns into a list of what you owe yourself. That is an easy place to give up.</p>
<p>The total does not depend on the order, though. ₹1 to ₹365 is ₹66,795 whichever box you fill first. So a challenge can bend on a bad day and still reach the same number.</p>
<h2>How the pocket question works</h2>
{table('You answer with one tap',['Your pocket','What happens'],[['Empty','A day off. Your streak stays.'],['Okay','The smallest open box'],['Full','The biggest open box']])}
<p>A good day takes care of a big box, so the days that are left get easier. You can also type any amount and Chillar picks the boxes that fit it.</p>
<h2>What to do in a tight month</h2>
<ul><li><b>Take a break until the month ends.</b> No boxes to fill, and the streak waits.</li><li><b>Make the boxes smaller.</b> A ₹10 step becomes ₹5 from today. The goal gets smaller too, and Chillar shows the new number before you agree.</li></ul>
<p>What you have already saved stays as it is either way.</p>
<h2>Which saving challenge is the easiest to keep?</h2>
{table('Five common challenges, with the step per day or week',['Challenge','You save','Hardest part'],[['No-spend days','What you skip','No fixed total'],['52 weeks, ₹10',inr(w52*10),'₹520 in week 52'],['100 days, ₹5',inr(tot*5),'₹500 on day 100'],['365 days, ₹1','₹66,795','₹10,850 in December'],['100 days, ₹20','₹1,01,000','About ₹30,300 a month']])}
<p>If your income changes from month to month, pick the smallest total you are sure about and fill the boxes in any order. You can start a second challenge when the first is full.</p>
<h2>Paper chart, spreadsheet or website?</h2>
<p>We make Chillar, so read this with that in mind.</p>
<ul><li><b>Paper</b> is best if you save in cash or like to see it on a wall. Here are free <a href="../365-days-saving-challenge/">365 day</a> and <a href="../100-days-saving-challenge/">100 day</a> charts.</li><li><b>A spreadsheet</b> is best if you want to track many accounts and your own formulas.</li><li><b>Chillar</b> is best if you want days off, boxes picked from any amount, and a jar that fills up on your phone, without making an account.</li></ul>
<h2>What Chillar does not do</h2>
<ul><li>It does not hold or move your money. You transfer it to your own savings account.</li><li>It does not sync. Your jar stays in one browser, so take a backup from Settings.</li><li>It does not send reminders.</li></ul>
<h2>Common questions</h2>
<h3>Is Chillar free?</h3><p>Yes. There are no fees and no ads.</p>
<h3 style="margin-top:22px">Can I use it outside India?</h3><p>Yes. It works in 18 currencies, including US dollars, euros, pounds and UAE dirhams.</p>
<h3 style="margin-top:22px">Can two people save together?</h3><p>Yes. You can pair your jar with a partner, or send a friend the same challenge on WhatsApp. The WhatsApp invite does not show what you have saved.</p>
<h3 style="margin-top:22px">Who made it?</h3><p>Chillar is made by <a href="https://2squarestudio.in">2Square Studio</a>, a software studio in India.</p>
<a class="btn" href="../">Start a jar, free</a>''')
if 'pdf' in sys.argv:
    from playwright.sync_api import sync_playwright
    def sheet(k):
        c=''.join(f'<i>{d*k}</i>' for d in range(1,101))
        return f'''<!DOCTYPE html><html lang=en-IN><meta charset=utf-8><title>100 Days Saving Challenge Chart (₹{k} step): {inr(tot*k)} PDF</title><style>@font-face{{font-family:B;src:url(http://localhost:8126/b1.woff2);font-weight:400 800;unicode-range:U+0-FF,U+2000-206F}}@font-face{{font-family:B;src:url(http://localhost:8126/b2.woff2);font-weight:400 800;unicode-range:U+100-1FFF,U+2070-24FF}}
@page{{size:A4;margin:0}}*{{box-sizing:border-box;margin:0}}body{{width:210mm;height:296mm;padding:12mm 12mm 9mm;font-family:B;color:#1d1d1f;display:flex;flex-direction:column;-webkit-print-color-adjust:exact}}header{{display:flex;justify-content:space-between;align-items:flex-end;margin-bottom:6mm}}h1{{font-size:24pt;line-height:1.05;font-weight:800}}header p{{font-size:11pt;line-height:1.35;margin-top:1.5mm}}.sum{{text-align:right;white-space:nowrap}}.sum b{{display:block;font-size:30pt;line-height:1;font-weight:800}}.sum span{{font-size:11pt}}
.g{{flex:1;display:grid;grid-template-columns:repeat(10,1fr);grid-template-rows:repeat(10,1fr);gap:1.8mm}}i{{font-style:normal;border:.4mm solid #1d1d1f;border-radius:3mm;display:grid;place-items:center;font-size:17pt;font-weight:600;line-height:1;padding-top:.8mm}}footer{{display:flex;justify-content:space-between;font-size:10.5pt;margin-top:5mm}}a{{color:inherit}}</style>
<header><div><h1>100 days<br>saving challenge chart</h1><p>Save the amount in a box, then cross it off. Any order works.<br>Pair the smallest with the biggest: every pair is {inr(101*k)}.</p></div><div class=sum><b>{inr(tot*k)}</b><span>total, in steps of ₹{k}</span></div></header><div class=g>{c}</div><footer><span>Start date: ____________________</span><span>Fill it on your phone, free: <a href="{URL}">chillar.2squarestudio.in</a></span></footer>'''
    with sync_playwright() as p:
        g=p.chromium.launch(executable_path='/usr/bin/google-chrome').new_page();g.goto('http://localhost:8126/index.html')
        for k in K:
            g.set_content(sheet(k));g.evaluate('document.fonts.ready');g.wait_for_timeout(400);g.pdf(path=str(ROOT/'100-days-saving-challenge'/PDF.format(k)),prefer_css_page_size=True,print_background=True)
