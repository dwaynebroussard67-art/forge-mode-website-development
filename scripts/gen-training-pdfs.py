#!/usr/bin/env python3
from fpdf import FPDF
import pathlib

OUT = pathlib.Path("public/training")
OUT.mkdir(parents=True, exist_ok=True)

class Doc(FPDF):
    def header(self):
        if hasattr(self, '_no_header'): return
        self.set_font("Helvetica", "B", 8)
        self.set_text_color(120,120,120)
        self.cell(0, 6, "FORGE MODE INCORPORATED  -  Abbeville, Louisiana  -  If the price is right, we'll start tonight.", align="C")
        self.ln(8)
        self.set_draw_color(200,81,46)
        self.set_line_width(0.6)
        self.line(10, self.get_y(), 200, self.get_y())
        self.ln(4)
    def footer(self):
        self.set_y(-15)
        self.set_font("Helvetica", "I", 7)
        self.set_text_color(130,130,130)
        self.cell(0, 10, f"Page {self.page_no()}/{{nb}}  |  Forge Mode Sales Training - confidential for approved partners only", align="C")
    def chapter_title(self, title, subtitle=""):
        self.set_font("Helvetica", "B", 17)
        self.set_text_color(26,29,31)
        self.cell(0, 9, title)
        self.ln(9)
        if subtitle:
            self.set_font("Helvetica", "I", 9)
            self.set_text_color(90,95,98)
            self.multi_cell(0, 5, subtitle)
            self.ln(3)
        self.set_draw_color(200,81,46)
        self.set_line_width(0.5)
        self.line(10, self.get_y(), 60, self.get_y())
        self.ln(6)
    def h2(self, text):
        self.set_font("Helvetica", "B", 12)
        self.set_text_color(44,58,74)
        self.cell(0, 7, text)
        self.ln(7)
    def h3(self, text):
        self.set_font("Helvetica", "B", 10)
        self.set_text_color(200,81,46)
        self.cell(0, 6, text)
        self.ln(6)
    def body(self, text):
        self.set_font("Helvetica", "", 9)
        self.set_text_color(33,33,33)
        self.multi_cell(0, 5, text)
        self.ln(3)
    def bullet(self, text, bold_prefix=""):
        self.set_font("Helvetica", "", 9)
        self.set_text_color(33,33,33)
        x = self.get_x()
        self.cell(4, 5, "-")
        if bold_prefix:
            self.set_font("Helvetica", "B", 9)
            self.write(5, bold_prefix + " ")
            self.set_font("Helvetica", "", 9)
        self.multi_cell(0, 5, text)
        self.ln(1)
    def callout(self, text):
        self.set_fill_color(246,244,239)
        self.set_draw_color(216,211,199)
        y = self.get_y()
        self.set_font("Helvetica", "I", 8.5)
        self.set_text_color(60,60,60)
        self.rect(10, y, 190, 14, style="DF")
        self.set_xy(14, y+3)
        self.multi_cell(182, 4, text)
        self.ln(6)

def guide():
    pdf = Doc()
    pdf.alias_nb_pages()
    pdf.set_auto_page_break(auto=True, margin=18)
    pdf.add_page()
    # Cover
    pdf._no_header = True
    pdf.set_fill_color(26,29,31)
    pdf.rect(0,0,210,297, style="F")
    pdf.set_y(36)
    pdf.set_font("Helvetica", "B", 11)
    pdf.set_text_color(200,81,46)
    pdf.cell(0, 6, "FORGE MODE INCORPORATED", align="C")
    pdf.ln(7)
    pdf.set_font("Helvetica", "", 8)
    pdf.set_text_color(255,255,255)
    pdf.cell(0, 5, "Abbeville, Louisiana  -  Est. on a promise", align="C")
    pdf.ln(14)
    pdf.set_font("Helvetica", "B", 32)
    pdf.cell(0, 12, "SALES TRAINING", align="C")
    pdf.ln(12)
    pdf.set_font("Helvetica", "B", 32)
    pdf.set_text_color(200,81,46)
    pdf.cell(0, 12, "PROGRAM", align="C")
    pdf.ln(14)
    pdf.set_font("Helvetica", "I", 11)
    pdf.set_text_color(255,255,255)
    pdf.cell(0, 6, '"If the price is right, we\'ll start tonight."', align="C")
    pdf.ln(10)
    pdf.set_font("Helvetica", "", 8)
    pdf.set_text_color(180,180,180)
    pdf.cell(0, 5, "For approved sales partners only  -  Key required: FM-APP-XXXXXX", align="C")
    pdf.ln(5)
    pdf.cell(0, 5, "Version 1.0  -  Confidential", align="C")
    pdf.ln(18)
    pdf.set_font("Helvetica", "", 7)
    pdf.set_text_color(140,140,140)
    pdf.multi_cell(0, 4, "This guide is your key-opened download from the gated intake at forge-mode.com/intake.\nKeep this file private. Do not distribute outside Forge Mode.", align="C")
    pdf.ln(12)
    pdf.set_draw_color(200,81,46)
    pdf.set_line_width(0.8)
    pdf.line(85, pdf.get_y(), 125, pdf.get_y())
    pdf.ln(6)
    pdf.set_font("Helvetica", "B", 8)
    pdf.set_text_color(255,255,255)
    pdf.cell(0, 5, "24-hour builds  -  You own the files  -  Sentinel watches after", align="C")
    del pdf._no_header
    # TOC
    pdf.add_page()
    pdf.chapter_title("What's inside", "Read once. Then work it every day.")
    pdf.h2("The 6 modules")
    pdf.body("This is not a motivational pamphlet. It's the system our staff uses - research in the morning, build at midday, call & close in the afternoon - compressed so you can start tonight.")
    for i, (t, d) in enumerate([
        ("1 - Who you're partnering with", "Belief, heart & soul, why we concentrate on what's good."),
        ("2 - The business model, in one page", "Templates 1-10 pages ($149-$749), custom minimum $500, 25% + $50 for tier 3/4 monthly plans."),
        ("3 - Morning: Research (8am-12pm)", "The 3 boxes: privately owned, 5+ years, weak web presence. Where to hunt and how to log."),
        ("4 - Midday: Build (12pm-3pm)", "Build Studio: pick template, fill brief in their words, Forge, download."),
        ("5 - Afternoon: Call & Close (3pm-6pm)", "The script, objections, when to size down, when to quote custom, how to log the close."),
        ("6 - Codes, money & what happens next", "Deal pipeline, commission math, discount codes, next steps."),
    ]):
        pdf.bullet(d, f"{t} -")
    pdf.callout("Keep this guide open while you work. The playbook at /playbook is the live version - this PDF is your offline copy.")
    # Module 1
    pdf.add_page()
    pdf.chapter_title("Module 1 - Who you're partnering with", "Not a mission statement. Just the truth about who's behind this and why.")
    pdf.h3("What I Believe")
    pdf.body("At my heart, I'm somebody who loves God, and who believes a person finds exactly what they go looking for - every day. Most of us spend our days looking for what's wrong. I'm guilty of it too. But it takes the same energy to look for what's good as it does to look for what's wrong. One gives life to your soul. The other brings death to your potential.\n\nIf you're looking for a reason to be angry at the world, you'll find it. If you're looking for evidence that I'm a screwup, you'll find it. If you're looking for the good in me, you'll find that as well. It depends entirely on what you're looking for. So that's my core motivation with people: concentrate on what's good in someone instead of keeping score of what's not. I'll let God decide what's not right. I'll focus on what is.\n\nI think that's also what it means to be a good employer and a good partner - searching for the good in someone is how you help them grow into what they're capable of. If all we do is study how dark it is, we forget what the sun feels like. Forge Mode's philosophy is simple: deal honestly with what's wrong, but concentrate on what's right.")
    pdf.h3("Where I Started")
    pdf.body("I'm just like everybody else - a regular guy. If there's a difference, it's that I recognized the opportunity AI put in front of all of us, and I'm doing everything I can to make the most of it in the small window it's open. I started this company with a few ideas and a stubborn skull that wouldn't let me quit. Trial and error, trial and error, trial and error - mostly error, if I'm honest. But there were wins in there too, and I believe what came out of it is real.\n\n\"Ten years ago, I would've told you I was sliding toward less. I think I'm climbing the other way now. I'm hoping you'll climb with me.\"")
    pdf.h3("The Heart and the Soul")
    pdf.body("THE HEART - Forge Mode: the work, the tools, the business, what pays the bills and builds the thing.\nTHE SOUL - Misfit Ministries, Antisocial, and the outreach behind them - the desire to help fix what's broken, in other people and in myself.\n\nOne doesn't work without the other. The heart keeps it alive. The soul is why it's worth keeping alive.")
    # Module 2
    pdf.chapter_title("Module 2 - The business model, in one page", "Pay for the build, own the files. No hostage hosting.")
    pdf.h2("Templates: 1 to 10 pages")
    pdf.body("Every theme renders at any page count. Pricing scales with size - one flat price, no subscriptions unless they choose membership.")
    # pricing table
    pdf.set_font("Helvetica", "B", 7)
    pdf.set_fill_color(44,58,74)
    pdf.set_text_color(255,255,255)
    pdf.cell(24, 7, "  PAGES", border=1, fill=True)
    pdf.cell(72, 7, "  BEST FOR", border=1, fill=True)
    pdf.cell(24, 7, "  PRICE", border=1, fill=True, align="C")
    pdf.cell(70, 7, "  YOUR CUT (25% + $50 tier 3/4 monthly)", border=1, fill=True)
    pdf.ln()
    pdf.set_font("Helvetica", "", 7.5)
    pdf.set_text_color(33,33,33)
    rows = [
        ("1 - 2", "Starter: single-location, one promise", "$149", "$37.25 base"),
        ("3", "Small shops & solo operators", "$249", "$62.25 base"),
        ("4", "Growing shops", "$329", "$82.25 base"),
        ("5", "Established local businesses", "$399", "$99.75 base"),
        ("6", "Teams, galleries", "$469", "$117.25 base"),
        ("10", "Full operations", "$749", "$187.25 base"),
    ]
    for r in rows:
        pdf.set_fill_color(246,244,239) if rows.index(r)%2==0 else pdf.set_fill_color(255,255,255)
        fill = rows.index(r)%2==0
        pdf.cell(24, 6, f"  {r[0]}", border=1, fill=fill)
        pdf.cell(72, 6, f"  {r[1]}", border=1, fill=fill)
        pdf.cell(24, 6, r[2], border=1, fill=fill, align="C")
        pdf.cell(70, 6, f"  {r[3]}", border=1, fill=fill)
        pdf.ln()
    pdf.ln(2)
    pdf.h2("Custom builds: $500 minimum, no cap")
    pdf.body("Off-template work - booking flows, daily menus, 200-photo galleries, second locations - is scoped and quoted by what the job actually takes. Never quote a custom job under $500. The portal won't let you log it, and the owner won't honor it. A $500 custom pays you $125 minimum (25%). A $1,200 custom with a tier 3 or tier 4 monthly plan pays you $300 + $50 = $350. The $50 is for the qualifying monthly plan, not for closing the same day.")
    pdf.callout("Your 25% is on what the customer actually pays after any discount code the owner authorized. Custom jobs don't discount below $500 - offer a template instead.")
    pdf.h2("Membership: $49/mo")
    pdf.body("One-time buy includes a single Forge Mode pass (tweak anything, then extract & own it). Membership is unlimited Forge Mode editing forever, priority 24h turnaround on new pages, free hosting walkthrough, and Sentinel Watch ($29 value) included daily scans. Exports are the customer's files - no hostage hosting.")
    pdf.h2("Forge Sentinel: $29 / $79 / $199")
    pdf.body("Free scan (paste HTML or URL) -> full 9-check report is the lead magnet.\nWatch $29/mo: daily scans, alerts, 30-day history, ledger check.\nAuto-Heal $79/mo: Watch + auto-patch safe fixes, re-chain provenance, deploy hook.\nAgency $199/mo: 20 sites, white-label certificate, API, priority heal queue.")
    # Module 3
    pdf.add_page()
    pdf.chapter_title("Module 3 - Morning (8am-12pm): Research", "Hunt businesses that check all three boxes.")
    pdf.h2("The 3 boxes (sacred)")
    pdf.bullet("Privately owned. Not a chain, not a franchise. Somebody's name is on the door.", "1.")
    pdf.bullet("In business 5+ years. Established = proven. They've survived, so they're good.", "2.")
    pdf.bullet("Little to no web presence. A tired Facebook page. A Google listing with just a phone. A 2009 \"under construction.\" Severely underserved is the sweet spot.", "3.")
    pdf.body("A lead that fails a box is a wasted call. Tick them honestly in Staff Portal -> Pipeline.")
    pdf.h2("Where to look")
    pdf.bullet("Google Maps: industry + nearby towns, sort by reviews, open their links. No website = lead. Old website = better lead.")
    pdf.bullet("Facebook: business pages that post once a month and take bookings in comments.")
    pdf.bullet("Chamber of commerce / parade sponsor / fair vendor lists.")
    pdf.bullet("Drive the town. The best research is a windshield and a notebook.")
    pdf.h2("Logging the lead")
    pdf.body("Staff Portal -> Pipeline -> New lead. Fill business name, city, industry, tick the three boxes, one line of notes: \"22 years in, Facebook page only, owner's son runs it.\" The portal gives the lead a code like FM-8Q2T that follows it from research to win. Target: 6-10 qualified leads per morning.")
    # Module 4
    pdf.chapter_title("Module 4 - Midday (12pm-3pm): Build", "Build 2-3 finished sites for your best leads.")
    pdf.body("1. Log into Forge Mode with YOUR account (the owner gave you the password; never share it).\n2. Open Build Studio. Pick the template that matches the business (barbershop, diner, salon, trades...).\n3. Size the site: tiny operation = 1-3 pages. Bigger operation with crews/galleries/history = 5-10 pages. Match the business, don't upsell yet.\n4. Fill the brief from your research:\n   - Name and physical address exactly as they use it\n   - Their own words: lift a sentence from their Facebook or a review (\"walk in a stranger, walk out family.\") That becomes the tagline.\n   - The vibe they give off in photos and reviews\n5. Hit \"Forge my site.\" Read it top to bottom. Fix anything that isn't true about THIS business - wrong is worse than plain.\n6. Turn on Forge Mode for small fixes: swap a color, kill a section, change a price label. Then Download a copy so you can show it on the call.\n\nQuality bar: if you wouldn't be proud to say \"we made this,\" keep editing.")
    pdf.callout("Your first week you build a real site for a real local business - a $250+ value site, done to the same quality bar. That's your audition. Not a sale price, not commissioned.")
    # Module 5
    pdf.chapter_title("Module 5 - Afternoon (3pm-6pm): Call & Close", "\"I already built one for you. Can I text you the link?\"")
    pdf.h2("When to call")
    pdf.body("Call between 3 and 6. Never during their rush hours (you know their hours - you researched them).")
    pdf.h2("The script")
    pdf.set_font("Helvetica", "I", 8.5)
    pdf.set_text_color(44,58,74)
    pdf.multi_cell(0, 5, "\"Hey, is this {owner}? My name's {you} with Forge Mode out of Abbeville. I'll keep this short - we build websites for local businesses, and I already built one for {business name}. Can I text you the link? I'd rather show you than describe it.\"\n\nThen walk them through THEIR site on the phone: their name, their address, their words. Let the silence work.\n\n\"This is a {1/3/10}-page site, built from our {template} template, live inside 24 hours. One-time price is ${price} - you own the files, no hostage fees. Or it's $49 a month and you can edit anything yourself forever with Forge Mode. If the price is right, we start tonight.\"")
    pdf.ln(3)
    pdf.h2("When they want something the templates don't do")
    pdf.body("Booking flow, menu that changes daily, gallery of 200 photos, second location - that's a custom build.\n\"What you're describing is past our templates - that's a custom build. Those start at $500 and I'd quote this one at ${quote}. Same deal: you own every file, and if the price is right, we start tonight.\"")
    pdf.h2("Objections")
    pdf.set_font("Helvetica", "B", 8.5)
    pdf.set_text_color(33,33,33)
    pdf.cell(0,5, '"I already have a Facebook page."'); pdf.ln(5)
    pdf.set_font("Helvetica", "", 8.5)
    pdf.multi_cell(0,5, '"That\'s exactly why I called. A Facebook page is rented land. This is yours, and it\'s what Google reads."')
    pdf.ln(2)
    pdf.set_font("Helvetica", "B", 8.5)
    pdf.cell(0,5, '"Too expensive."'); pdf.ln(5)
    pdf.set_font("Helvetica", "", 8.5)
    pdf.multi_cell(0,5, '"Then let\'s do the 1-pager tonight and grow it when it pays for itself." Use a discount code if the owner authorized one. (Custom jobs don\'t size down below $500 - offer a template instead.)')
    pdf.ln(2)
    pdf.set_font("Helvetica", "B", 8.5)
    pdf.cell(0,5, '"I need to think about it."'); pdf.ln(5)
    pdf.set_font("Helvetica", "", 8.5)
    pdf.multi_cell(0,5, '"Totally fair. The site I built is yours to keep looking at either way. Can I call you Thursday?" - then call Thursday. Do not manufacture urgency: the $50 is earned only when the customer signs tier 3 or tier 4 of a monthly plan.')
    pdf.ln(3)
    pdf.h2("Closing")
    pdf.body("Won: create their order, send the Stripe payment link, set stage to WON, then log the close in Staff Portal -> Deals & pay. Your commission is computed on the spot - what you see there is what you're paid.\nLost: set stage to LOST with one line why. Lost data makes us smarter.\nTarget: 1 close per day. Two is a great day.")
    # Module 6
    pdf.add_page()
    pdf.chapter_title("Module 6 - Codes, money & what happens next", "How you get paid, and how the intake key works.")
    pdf.h2("How you get paid")
    pdf.body("Every closed sale pays you 25% of the sale. Add $50 only when the customer signs tier 3 or tier 4 of a monthly plan. The $49 plan, tier 2 and same-day timing do not qualify.")
    pdf.set_font("Helvetica", "B", 7)
    pdf.set_fill_color(44,58,74)
    pdf.set_text_color(255,255,255)
    pdf.cell(42, 7, "  SALE", border=1, fill=True)
    pdf.cell(36, 7, "  25% BASE", border=1, fill=True, align="C")
    pdf.cell(36, 7, "  + TIER 3/4", border=1, fill=True, align="C")
    pdf.cell(76, 7, "  YOU MAKE", border=1, fill=True, align="C")
    pdf.ln()
    pdf.set_font("Helvetica", "", 7.5)
    pdf.set_text_color(33,33,33)
    earns = [
        ("$149 starter (1-2 pp)", "$37.25", "-", "$37.25"),
        ("$399 five-pager", "$99.75", "-", "$99.75"),
        ("$500 custom (min)", "$125", "-", "$125"),
        ("$750 custom + tier 3/4", "$187.50", "+$50", "$237.50"),
        ("$1,200 custom + tier 3/4", "$300", "+$50", "$350"),
    ]
    for e in earns:
        fill = earns.index(e)%2==0
        pdf.set_fill_color(246,244,239) if fill else pdf.set_fill_color(255,255,255)
        pdf.cell(42, 6, f"  {e[0]}", border=1, fill=fill)
        pdf.cell(36, 6, e[1], border=1, fill=fill, align="C")
        pdf.cell(36, 6, e[2], border=1, fill=fill, align="C")
        pdf.set_font("Helvetica", "B", 7.5)
        pdf.cell(76, 6, e[3], border=1, fill=fill, align="C")
        pdf.set_font("Helvetica", "", 7.5)
        pdf.ln()
    pdf.ln(2)
    pdf.body("Log every close in Deals & pay. The portal does the math and the owner flips each line to PAID when money hits your account. Discount codes live in Staff Portal -> Codes. Only the owner creates them; you apply them when authorized. Your 25% is on what the customer actually pays. Every order goes through Stripe - no cash, no side arrangements.")
    pdf.h2("The intake key system (why you needed a code to get this file)")
    pdf.body("forge-mode-jobs (the application) mints every applicant a stamp like FM-APP-X7K9Q2 the moment they hit Submit. That code is emailed to them and embedded in the redirect to the walkthrough:\n\nApplication -> Thanks (\"you're in the queue\") -> Partnering walkthrough (\"who you're partnering with\") -> Button -> this site's gated intake at /intake?code=FM-APP-...\n\nThis site's API verifies the code against applications.json. No code = no training download. The key opens only one door - the one cut for that application. It also lines partners up by application time, so the earliest app is the earliest in line.\n\nYou used your key to get here. Keep it. You'll need it to re-enter training and, later, to claim your staff login once approved.")
    pdf.h2("Your next 48 hours")
    pdf.body("1. Read this guide once, straight through.\n2. Pick ONE local business you know. Research it properly and build a 2-page site in Build Studio using their real name and words.\n3. Text the link to someone you trust and practice the script out loud.\n4. Read the Playbook at /playbook - it's the live, daily version of this guide.\n5. Check your email. When the owner approves your app, you'll get a staff login (owner / start-tonight pattern) and a lead code to start the pipeline.\n\nIf the price is right, we start tonight. And Sentinel watches it after.\n\n- D, Forge Mode")
    pdf.output(str(OUT / "Forge-Mode-Sales-Training-Guide.pdf"))
    print("guide done", OUT / "Forge-Mode-Sales-Training-Guide.pdf")

def cheatsheet():
    pdf = Doc()
    pdf.alias_nb_pages()
    pdf.set_auto_page_break(auto=True, margin=16)
    pdf.add_page()
    pdf.chapter_title("Call Scripts & Objection Cheatsheet", "One page to keep open on the call. Tape it to the wall.")
    pdf.h2("Opener (30 seconds)")
    pdf.set_font("Helvetica", "I", 9)
    pdf.set_text_color(44,58,74)
    pdf.multi_cell(0, 5, "\"Hey, is this {owner}? My name's {you} with Forge Mode out of Abbeville. I'll keep this short - we build websites for local businesses, and I already built one for {business name}. Can I text you the link? I'd rather show you than describe it.\"")
    pdf.ln(2)
    pdf.set_font("Helvetica", "", 8.5)
    pdf.set_text_color(33,33,33)
    pdf.multi_cell(0,5, "-> Text the Build Studio preview link immediately. Then: \"I'm looking at it with you - see your name at the top? Your address? That's your sentence from your Facebook about '{tagline}.'\" Let silence work.")
    pdf.ln(2)
    pdf.h2("Walkthrough (60 seconds)")
    pdf.bullet("Scroll top to bottom. Name three things that are specifically THEM, not generic.")
    pdf.bullet("\"This is a {N}-page site on our {template} theme. Live inside 24 hours.\"")
    pdf.bullet("\"One-time is ${price} - you own the files. Or $49/mo and you can change anything yourself forever with Forge Mode.\"")
    pdf.bullet("\"If the price is right, we start tonight.\"  Then shut up.")
    pdf.h2("Price ladder (say it, then pause)")
    for line in ["1-2 pages: $149 starter - flat. The foot-in-door.", "3 pages $249, 4 pages $329, 5 pages $399, 10 pages $749", "Custom (off-template): $500 minimum, no cap - quote what it's worth.", "Membership $49/mo includes Sentinel Watch ($29 value)."]:
        pdf.bullet(line)
    pdf.add_page()
    pdf.h2("Objections - word for word")
    objs = [
        ("\"We already have a Facebook page.\"", "\"That's why I called. A Facebook page is rented land. This is yours - it's what Google reads.\""),
        ("\"Too expensive.\"", "\"Then let's do the 1-pager tonight at $149 and grow it when it pays for itself. I can use a discount if the owner authorized it.\"  (Custom jobs don't drop below $500 - offer a template.)"),
        ("\"I have a website guy.\"", "\"Totally get it. I'm not here to replace him - look at this anyway. If yours is better, you keep it. If this is truer to you, we start tonight.\""),
        ("\"I need to think about it.\"", "\"Fair - the build I did is yours to look at either way. Can I call Thursday? The $50 is tied to a tier 3 or tier 4 monthly plan, not to rushing you today.\""),
        ("\"Can you do {booking/menu/200 photos/second location}?\"", "\"That's past our templates - that's a custom build. Those start at $500. For yours I'd quote ${X}. Same deal: you own every file.\""),
        ("\"Send me info.\"", "\"You got it - I'll text the link right now. What's the best number and when can I swing 4 minutes to walk you through your own site?\""),
    ]
    for q,a in objs:
        pdf.set_font("Helvetica", "B", 8.5)
        pdf.cell(0,5,q); pdf.ln(5)
        pdf.set_font("Helvetica", "", 8.5)
        pdf.multi_cell(0,5,a); pdf.ln(2)
    pdf.h2("Close - two paths")
    pdf.set_font("Helvetica", "B", 8.5)
    pdf.cell(0,5,"Won:"); pdf.ln(5)
    pdf.set_font("Helvetica", "", 8.5)
    pdf.multi_cell(0,5, "1) Create order in portal. 2) Send Stripe link. 3) Set lead stage WON. 4) Log close in Deals & pay - verify your commission before you hit Save. 5) Text: \"You're in. We start tonight - you'll have a draft by morning.\"")
    pdf.ln(2)
    pdf.set_font("Helvetica", "B", 8.5)
    pdf.cell(0,5,"Lost:"); pdf.ln(5)
    pdf.set_font("Helvetica", "", 8.5)
    pdf.multi_cell(0,5, "Set LOST with one line why. That's not failure - that's data. Review it Monday.")
    pdf.ln(2)
    pdf.callout("Remember the 3 AM rule: somebody answers. If not, we check messages often. Sentinel watches the site after we ship - but the human on the phone is the moat.")
    pdf.output(str(OUT / "Sales-Scripts-Cheatsheet.pdf"))
    print("cheatsheet done")

def checklist():
    pdf = Doc()
    pdf.alias_nb_pages()
    pdf.set_auto_page_break(auto=True, margin=16)
    pdf.add_page()
    pdf.chapter_title("Daily Checklist & Pipeline Sheet", "Print this. Work it every day. Check boxes with a pen.")
    pdf.h2("Morning  -  Research (8:00 - 12:00)")
    checks = [
        "Logged 6-10 leads? (name, city, industry, 3 boxes ticked honestly, one-note context)",
        "Each lead has a code (FM-8Q2T) - using it in everything?",
        "Picked 2-3 best to build today?",
        "Checked rush hours so I don't call them at lunch?",
    ]
    for c in checks:
        pdf.set_font("ZapfDingbats", "", 10)
        pdf.cell(6,5, "x")
        pdf.set_font("Helvetica", "", 9)
        pdf.cell(0,5,c)
        pdf.ln(6)
    pdf.h2("Midday  -  Build (12:00 - 15:00)")
    checks = [
        "Logged in with MY staff password (not someone else's)?",
        "Picked template that matches business vibe?",
        "Sized correctly (1-3 tiny, 5-10 bigger)?",
        "Used THEIR name, address, words - not lorem?",
        "Hit Forge, read every section top to bottom?",
        "Forge Mode: fixed colors, killed false sections, corrected prices?",
        "Downloaded copy to show on call?",
        "Would I be proud to say \"we made this\"?",
    ]
    for c in checks:
        pdf.set_font("ZapfDingbats", "", 10)
        pdf.cell(6,5, "x")
        pdf.set_font("Helvetica", "", 9)
        pdf.cell(0,5,c)
        pdf.ln(6)
    pdf.h2("Afternoon  -  Call & Close (15:00 - 18:00)")
    checks = [
        "Called 3pm-6pm only?",
        "Opened with built site, not a pitch?",
        "Texted link live on the call?",
        "Named price clearly (size -> price -> membership alternative)?",
        "Said \"If the price is right, we start tonight\" and paused?",
        "Handled objection without promising what templates can't do?",
        "Custom quote never under $500?",
        "Close logged in Deals & pay (commission verified before save)?",
        "Won: order + Stripe + WON.  Lost: LOST + one line why?",
    ]
    for c in checks:
        pdf.set_font("ZapfDingbats", "", 10)
        pdf.cell(6,5, "x")
        pdf.set_font("Helvetica", "", 9)
        pdf.cell(0,5,c)
        pdf.ln(6)
    pdf.h2("Pipeline stages (move the card)")
    pdf.body("RESEARCHED -> BUILT -> CALLED -> WON / LOST - Every lead lives on a card with its FM- code. Move it. That's the review.")
    pdf.h2("Pay math (write your closes)")
    pdf.set_font("Courier", "", 7)
    pdf.set_fill_color(246,244,239)
    pdf.cell(0, 28, "", border=1, fill=True)
    pdf.set_xy(12, pdf.get_y()+2)
    pdf.multi_cell(186, 4, "Business        Pages/Kind    Price    25%     +$50    Total    Notes\n________________  __________  _______  ______  ______  ______  ________________\n________________  __________  _______  ______  ______  ______  ________________\n________________  __________  _______  ______  ______  ______  ________________\n________________  __________  _______  ______  ______  ______  ________________")
    pdf.ln(4)
    pdf.set_font("Helvetica", "", 8)
    pdf.body("Target: 1 close/day. 2 is a great day. Qualifying monthly-plan bonus: tier 3 or tier 4 only.")
    pdf.output(str(OUT / "Daily-Checklist.pdf"))
    print("checklist done")

if __name__ == "__main__":
    guide()
    cheatsheet()
    checklist()
    print("all training pdfs built")

