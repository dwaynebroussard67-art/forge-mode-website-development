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
        self.cell(0, 6, "FORGE MODE DEVELOPMENT  -  Abbeville, Louisiana  -  Scope and timing confirmed per project.", align="C")
        self.ln(8)
        self.set_draw_color(200,81,46)
        self.set_line_width(0.6)
        self.line(10, self.get_y(), 200, self.get_y())
        self.ln(4)
    def footer(self):
        self.set_y(-15)
        self.set_font("Helvetica", "I", 7)
        self.set_text_color(130,130,130)
        self.cell(0, 10, f"Page {self.page_no()}/{{nb}}  |  Forge Mode Development sales training", align="C")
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
    pdf.cell(0, 6, "FORGE MODE DEVELOPMENT", align="C")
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
    pdf.cell(0, 6, '"If the price is right, we\'ll start tonight." - Slogan, not a delivery guarantee.', align="C")
    pdf.ln(10)
    pdf.set_font("Helvetica", "", 8)
    pdf.set_text_color(180,180,180)
    pdf.cell(0, 5, "For approved sales partners only  -  Stamp required: FM-APP-[stamp]", align="C")
    pdf.ln(5)
    pdf.cell(0, 5, "Version 1.0  -  Sales partner training", align="C")
    pdf.ln(18)
    pdf.set_font("Helvetica", "", 7)
    pdf.set_text_color(140,140,140)
    pdf.multi_cell(0, 4, "The intake portal verifies a server-issued application stamp at forgemodedevelopment.com/intake. These PDFs are public static files; do not include personal or client-sensitive information in them.", align="C")
    pdf.ln(12)
    pdf.set_draw_color(200,81,46)
    pdf.set_line_width(0.8)
    pdf.line(85, pdf.get_y(), 125, pdf.get_y())
    pdf.ln(6)
    pdf.set_font("Helvetica", "B", 8)
    pdf.set_text_color(255,255,255)
    pdf.cell(0, 5, "Project-specific timing  -  Exportable files  -  Free manual audit preview", align="C")
    del pdf._no_header
    # TOC
    pdf.add_page()
    pdf.chapter_title("What's inside", "Read once. Then work it every day.")
    pdf.h2("The 6 modules")
    pdf.body("This guide describes internal sales workflows and product limits. Source-check target notes, review draft concepts, get permission before sharing them, and confirm project scope and timing individually.")
    for i, (t, d) in enumerate([
        ("1 - Who you're partnering with", "Belief, heart & soul, why we concentrate on what's good."),
        ("2 - The business model, in one page", "Templates 1-10 pages ($149-$749), custom minimum $500, 25% base commission; no tiered-plan bonus on new sales."),
        ("3 - Source-check target notes", "Rep assertions are not verified by the pipeline. Record sources and dates; do not invent facts."),
        ("4 - Draft concept sites", "Use only details you can support; generated copy is illustrative until verified and approved."),
        ("5 - Permission-based outreach", "The disclosure, project scope, current pricing, contact rules, and how to log an outcome."),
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
    pdf.body("Current template pricing covers 1-10 pages. Customers receive exported files; hosting and domains are separate. A displayed membership price is not a promise that recurring checkout is available.")
    # pricing table
    pdf.set_font("Helvetica", "B", 7)
    pdf.set_fill_color(44,58,74)
    pdf.set_text_color(255,255,255)
    pdf.cell(24, 7, "  PAGES", border=1, fill=True)
    pdf.cell(72, 7, "  BEST FOR", border=1, fill=True)
    pdf.cell(24, 7, "  PRICE", border=1, fill=True, align="C")
    pdf.cell(70, 7, "  YOUR CUT (25% BASE)", border=1, fill=True)
    pdf.ln()
    pdf.set_font("Helvetica", "", 7.5)
    pdf.set_text_color(33,33,33)
    rows = [
        ("1 - 2", "Starter: single-location, one promise", "$149", "$37.25 base"),
        ("3", "Small shops & solo operators", "$249", "$62.25 base"),
        ("4", "Growing shops", "$329", "$82.25 base"),
        ("5", "Established local businesses", "$399", "$99.75 base"),
        ("6", "Teams, galleries", "$469", "$117.25 base"),
        ("7", "Expanded sections", "$539", "$134.75 base"),
        ("8", "Larger local sites", "$609", "$152.25 base"),
        ("9", "Multi-service sites", "$679", "$169.75 base"),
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
    pdf.h2("Custom builds: $500 minimum; owner-approved quote")
    pdf.body("Off-template work requires an owner-approved scope and quote. The configured custom-build minimum is $500; a $500 sale yields $125 at the 25% base rate. The former $50 tier-3/4 monthly-plan bonus is inactive for new sales. Do not promise features, price, start, or delivery before approval.")
    pdf.callout("Your 25% is on what the customer actually pays after any discount code the owner authorized. Custom jobs don't discount below $500 - offer a template instead.")
    pdf.h2("Membership: $49/mo")
    pdf.body("One-time builds include an export of the agreed files; supported text and styling edits are available in the Builder. The public site lists Forge Membership at $49/month, but recurring checkout is disabled unless the owner has configured and verified fulfillment, renewal, cancellation, and production payment handling. Do not offer it as available until the owner confirms. Hosting and domain costs are separate. Sentinel monitoring is not included.")
    pdf.h2("Forge Sentinel: free manual beta")
    pdf.body("The current Sentinel page runs a manual 9-check audit on pasted HTML and previews a local repair copy. A public URL scan requires the separate API. Scheduled monitoring, email alerts, subscription checkout, hosted auto-patches, and deployment hooks are not live. Proposed $29 / $79 / $199 plans are not for sale; do not promise them.")
    # Module 3
    pdf.add_page()
    pdf.chapter_title("Module 3 - Source-check the target", "The scheduled pipeline drafts from submitted notes; it does not research the web.")
    pdf.h2("Qualification notes (rep assertions, not verification)")
    pdf.bullet("Privately owned: record the source you checked; do not guess from a name or storefront.", "1.")
    pdf.bullet("Established 5+ years: include a dated, reliable source or leave this unconfirmed.", "2.")
    pdf.bullet("Web presence: check current public pages and record what you saw. Search results may be stale.", "3.")
    pdf.body("These fields are operator assertions. The pipeline does not independently verify them, and the local model does not browse the web. Do not mark a box yes without a current source.")
    pdf.h2("Where to look")
    pdf.bullet("Use current public business listings and the business's own public pages; note the source and date.")
    pdf.bullet("Check whether a website exists and whether the business is still operating before outreach.")
    pdf.bullet("Do not guess private contact details, ownership, founding dates, or service claims.")
    pdf.bullet("Follow applicable contact rules and honor opt-out or do-not-contact requests.")
    pdf.h2("Logging the lead")
    pdf.body("Staff Portal -> Pipeline -> New target. Enter only information you have a legitimate basis to use; add brief source notes and mark unknown items unconfirmed. The pipeline turns submitted details into an unofficial concept page and draft call notes. It does not conduct external research, verify claims, or establish a relationship with the business. Development demo targets are fictional examples; never contact or log a sale against them.")
    # Module 4
    pdf.chapter_title("Module 4 - Review an unofficial concept", "Use the Builder for a draft, not an approved customer site.")
    pdf.body("1. Use your own authorized staff account; never share credentials.\n2. Open Build Studio and choose a template that fits the prospect's stated needs.\n3. Enter only relevant details supported by current, lawful sources. The queue pipeline uses information supplied by staff; it does not browse or verify businesses.\n4. Treat all generated text as unverified. Remove invented hours, prices, service areas, credentials, testimonials, staff names, booking promises, and other factual claims. Use explicit placeholders when facts are unknown.\n5. Review every page, contact detail, link, accessibility issue, and feature claim. The generated site is an unofficial concept; it is not affiliated with or approved by the business.\n6. Do not publish or send a prospect's personalized concept without appropriate permission. If approved for a conversation, identify it clearly as a sample and ask the prospect to confirm facts before any paid order.\n\nQuality bar: never present a draft as the business's real or approved website. Keep every claim supportable.")
    pdf.callout("Training access or a gift-site request does not make a prospect concept authentic. Confirm deliverables and timing with the owner; do not promise an unverified dollar value or delivery date.")
    # Module 5
    pdf.chapter_title("Module 5 - Permission-based outreach", "Introduce the draft honestly; never imply approval or guaranteed delivery.")
    pdf.h2("Before outreach")
    pdf.body("Use only permitted, business-appropriate contact methods and times. Confirm the business is active; identify yourself and Forge Mode Development clearly. Do not contact development demo targets. Stop and record a do-not-contact request.")
    pdf.h2("The opener")
    pdf.set_font("Helvetica", "I", 8.5)
    pdf.set_text_color(44,58,74)
    pdf.multi_cell(0, 5, "\"Hello, I'm {you} with Forge Mode Development. I put together an unofficial website concept using limited public information. It is not approved by your business and may contain errors. Would you be open to a brief look?\"\n\nIf they agree, share only the clearly labeled concept. Do not send a personalized page or unsolicited texts without appropriate permission.")
    pdf.ln(3)
    pdf.h2("Explain price and scope")
    pdf.set_font("Helvetica", "I", 8.5)
    pdf.multi_cell(0, 5, "\"A one- or two-page build is $149; three pages are $249. We'll confirm the pages, features, price, and expected timing for your project before you order. You receive exported files; hosting and domain costs are separate. Any optional recurring service must be confirmed available by the owner; explain its price, scope, renewal, and cancellation terms before enrollment.\"")
    pdf.ln(3)
    pdf.h2("When they want something the templates don't do")
    pdf.body("A request outside the current Ready features or templates may require a custom scope. Do not imply a booking integration, daily menu, or other feature exists until confirmed.\n\"That may need a custom scope. Custom builds start at $500. I can confirm the exact deliverables, price, and expected timing with the owner before you decide.\"")
    pdf.h2("Objections")
    pdf.set_font("Helvetica", "B", 8.5)
    pdf.set_text_color(33,33,33)
    pdf.cell(0,5, '"I already have a Facebook page."'); pdf.ln(5)
    pdf.set_font("Helvetica", "", 8.5)
    pdf.multi_cell(0,5, '"A social page can help, and a separate website may serve a different purpose. What would you want a website to do for your business?"')
    pdf.ln(2)
    pdf.set_font("Helvetica", "B", 8.5)
    pdf.cell(0,5, '"Too expensive."'); pdf.ln(5)
    pdf.set_font("Helvetica", "", 8.5)
    pdf.multi_cell(0,5, '"Understood. We can review a smaller scope against current pricing, or you can take time to decide. Any discount must be authorized, and custom work starts at $500."')
    pdf.ln(2)
    pdf.set_font("Helvetica", "B", 8.5)
    pdf.cell(0,5, '"I need to think about it."'); pdf.ln(5)
    pdf.set_font("Helvetica", "", 8.5)
    pdf.multi_cell(0,5, '"Of course. Would you like any follow-up? I will only contact you again if you agree. There is no need to decide today." Do not manufacture urgency; no tiered monthly-plan bonus is available on new sales.')
    pdf.ln(3)
    pdf.h2("Closing")
    pdf.body("Won: create an order only after the customer approves scope and price. Use only a payment method the owner has confirmed is active; a browser return is not proof of payment. Then log the close and review the recorded commission.\nLost or declined: log the outcome and a brief, factual reason. Respect any request not to contact them again.")
    # Module 6
    pdf.add_page()
    pdf.chapter_title("Module 6 - Codes, money & what happens next", "How you get paid, and how the intake key works.")
    pdf.h2("How you get paid")
    pdf.body("New sales pay 25% base commission on the approved sale amount. The former $50 tier-3/4 monthly-plan bonus is inactive for new sales; client-supplied monthly tiers are ignored.")
    pdf.set_font("Helvetica", "B", 7)
    pdf.set_fill_color(44,58,74)
    pdf.set_text_color(255,255,255)
    pdf.cell(42, 7, "  SALE", border=1, fill=True)
    pdf.cell(36, 7, "  25% BASE", border=1, fill=True, align="C")
    pdf.cell(36, 7, "  NEW BONUS", border=1, fill=True, align="C")
    pdf.cell(76, 7, "  YOU MAKE", border=1, fill=True, align="C")
    pdf.ln()
    pdf.set_font("Helvetica", "", 7.5)
    pdf.set_text_color(33,33,33)
    earns = [
        ("$149 starter (1-2 pp)", "$37.25", "-", "$37.25"),
        ("$399 five-pager", "$99.75", "-", "$99.75"),
        ("$500 custom (min)", "$125", "-", "$125"),
        ("$750 custom", "$187.50", "-", "$187.50"),
        ("$1,200 custom", "$300", "-", "$300"),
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
    pdf.body("Log approved deals in Deals & pay. The server calculates the 25% base and the owner marks a sale paid when payment is confirmed. Only the owner authorizes discount codes. Use only the payment flow the owner has verified in the live environment; do not treat an order, checkout return, or pending record as paid.")
    pdf.h2("The intake key system (why you needed a code to get this file)")
    pdf.body("forge-mode-jobs submits each application to the API, which issues a unique 128-bit stamp. That stamp is emailed to the applicant and carried through the walkthrough:\n\nApplication -> Thanks -> Partnering walkthrough -> Main-site intake at forgemodedevelopment.com/intake?code=FM-APP-...\n\nThe production intake portal checks the stamp against applications.json. If the API is unavailable, the portal does not accept a well-formed or cached code as proof. The PDF URLs themselves are public static files, so the stamp protects the intake interface and access tracking, not file confidentiality.\n\nKeep your application link private. You will need the stamp to re-enter the intake portal and, later, to claim your staff login once approved.")
    pdf.h2("Your next 48 hours")
    pdf.body("1. Read this guide and check the live Playbook at /playbook.\n2. Practice with a fictional sample; do not create or share an unsolicited personalized concept for a real business.\n3. Do not offer recurring membership until the owner confirms production checkout and lifecycle handling.\n4. Use your own authorized staff login. Never share credentials or access another person's account.\n5. Before an order, confirm approved scope, current price, expected timing, customer-provided facts, and hosting/domain responsibilities.\n\nForge Sentinel currently offers a free manual audit of supplied HTML and a local repair preview. Do not promise scheduled monitoring.\n\n- D, Forge Mode")
    pdf.output(str(OUT / "Forge-Mode-Sales-Training-Guide.pdf"))
    print("guide done", OUT / "Forge-Mode-Sales-Training-Guide.pdf")

def cheatsheet():
    pdf = Doc()
    pdf.alias_nb_pages()
    pdf.set_auto_page_break(auto=True, margin=16)
    pdf.add_page()
    pdf.chapter_title("Call Scripts & Objection Cheatsheet", "Two-page call reference. Keep it open while you work the conversation.")
    pdf.h2("Opener (30 seconds)")
    pdf.set_font("Helvetica", "I", 9)
    pdf.set_text_color(44,58,74)
    pdf.multi_cell(0, 5, "\"Hello, I'm {you} with Forge Mode Development. I put together an unofficial website concept using limited public information. It is not approved by your business and may contain errors. Would you be open to a brief look?\"")
    pdf.ln(2)
    pdf.set_font("Helvetica", "", 8.5)
    pdf.set_text_color(33,33,33)
    pdf.multi_cell(0,5, "Share a personalized concept only with appropriate permission. Label it as a sample; ask the business to confirm all facts before an order or publication.")
    pdf.ln(2)
    pdf.h2("Walkthrough (60 seconds)")
    pdf.bullet("Review the pages, links, contact details, and factual claims together.")
    pdf.bullet("Confirm the exact scope, features, current price, and expected timing before checkout.")
    pdf.bullet("One-time builds include exported files; hosting and domain costs are separate.")
    pdf.bullet("The $49/month membership price is listed, but recurring checkout is not available unless the owner confirms production payment, fulfillment, renewal, and cancellation handling.")
    pdf.h2("Price ladder (say it, then pause)")
    for line in ["Pages: 1-2 $149; 3 $249; 4 $329; 5 $399; 6 $469; 7 $539; 8 $609; 9 $679; 10 $749.", "Custom builds start at $500; confirm scope and price before checkout.", "Membership is listed at $49/month; do not offer it until the owner verifies recurring checkout and lifecycle handling.", "Hosting, domains, Sentinel monitoring, and unlisted services are separate unless expressly included."]:
        pdf.bullet(line)
    pdf.add_page()
    pdf.h2("Objections - word for word")
    objs = [
        ("\"We already have a Facebook page.\"", "\"That may already meet your needs. What would you want a separate website to do?\""),
        ("\"Too expensive.\"", "\"Understood. We can review a smaller scope against current pricing, or you can take time to decide. Any discount must be authorized; custom builds start at $500.\""),
        ("\"I have a website provider.\"", "\"Thanks for letting me know. I won't ask you to replace a service you are happy with.\""),
        ("\"I need to think about it.\"", "\"Of course. Would you like any follow-up? I'll only contact you again if you agree. There is no need to decide today.\""),
        ("\"Can you do {booking/menu/gallery/second location}?\"", "\"That needs a scope check. I can confirm whether it is supported, the price, and expected timing before you decide.\""),
        ("\"Send me info.\"", "\"Certainly. May I send it to you at this address/number? I will label any draft as an unofficial concept.\""),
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
    pdf.multi_cell(0,5, "1) Confirm approved scope, price, facts, and expected timing. 2) Use only an owner-approved payment flow verified as active. 3) Treat payment as complete only when the server confirms it. 4) Log the sale and review commission. Do not promise unconfirmed start or delivery dates.")
    pdf.ln(2)
    pdf.set_font("Helvetica", "B", 8.5)
    pdf.cell(0,5,"Lost:"); pdf.ln(5)
    pdf.set_font("Helvetica", "", 8.5)
    pdf.multi_cell(0,5, "Set LOST with one line why. That's not failure - that's data. Review it Monday.")
    pdf.ln(2)
    pdf.callout("Do not promise after-hours responses, scheduled Sentinel monitoring, or automatic deployment. Sentinel currently offers a free manual audit and local repair preview.")
    pdf.output(str(OUT / "Sales-Scripts-Cheatsheet.pdf"))
    print("cheatsheet done")

def checklist():
    pdf = Doc()
    pdf.alias_nb_pages()
    pdf.set_auto_page_break(auto=True, margin=16)
    pdf.add_page()
    pdf.chapter_title("Daily Checklist & Pipeline Sheet", "Print this. Work it every day. Check boxes with a pen.")
    pdf.h2("Target review")
    checks = [
        "Confirmed the business is active using a current source?",
        "Recorded source and date for ownership, operating history, and web presence?",
        "Left unverified qualification fields unconfirmed?",
        "Checked opt-out/do-not-contact status and appropriate contact rules?",
    ]
    for c in checks:
        pdf.set_font("ZapfDingbats", "", 10)
        pdf.cell(6,5, "x")
        pdf.set_font("Helvetica", "", 9)
        pdf.cell(0,5,c)
        pdf.ln(6)
    pdf.h2("Concept review")
    checks = [
        "Used only details supported by current, legitimate sources?",
        "Labeled the page as an unofficial concept, not an approved customer site?",
        "Removed invented hours, prices, testimonials, credentials, staff, and service claims?",
        "Reviewed all pages, links, contact details, and feature claims?",
        "Did not publish or send a personalized concept without appropriate permission?",
        "Used an authorized account and protected credentials?",
        "Would I be proud to say \"we made this\"?",
    ]
    for c in checks:
        pdf.set_font("ZapfDingbats", "", 10)
        pdf.cell(6,5, "x")
        pdf.set_font("Helvetica", "", 9)
        pdf.cell(0,5,c)
        pdf.ln(6)
    pdf.h2("Outreach and order review")
    checks = [
        "Used an appropriate contact method and time?",
        "Identified myself and Forge Mode Development clearly?",
        "Asked permission before sharing a personalized concept or sending a message?",
        "If a recurring service was offered, verified availability, charge, renewal, and cancellation terms explained?",
        "Confirmed project start and delivery timing with the owner?",
        "Handled objection without promising what templates can't do?",
        "Custom quote never under $500?",
        "Close logged in Deals & pay (commission verified before save)?",
        "Customer approved terms; order created and sale/outcome recorded accurately?",
    ]
    for c in checks:
        pdf.set_font("ZapfDingbats", "", 10)
        pdf.cell(6,5, "x")
        pdf.set_font("Helvetica", "", 9)
        pdf.cell(0,5,c)
        pdf.ln(6)
    pdf.h2("Pipeline stages (move the card)")
    pdf.body("Use the current Queue status fields honestly: a prospect draft is not a verified lead or an approved customer site. Demo targets are never contactable or eligible for a sale.")
    pdf.h2("Pay math (write your closes)")
    pdf.set_font("Courier", "", 7)
    pdf.set_fill_color(246,244,239)
    pdf.cell(0, 28, "", border=1, fill=True)
    pdf.set_xy(12, pdf.get_y()+2)
    pdf.multi_cell(186, 4, "Business        Pages/Kind    Price    25%   Total    Notes\n________________  __________  _______  ______  ______  ________________\n________________  __________  _______  ______  ______  ______  ________________\n________________  __________  _______  ______  ______  ______  ________________\n________________  __________  _______  ______  ______  ______  ________________")
    pdf.ln(4)
    pdf.set_font("Helvetica", "", 8)
    pdf.body("No close quota is promised here. New sales earn the 25% base commission only; the former tiered monthly bonus is inactive.")
    pdf.output(str(OUT / "Daily-Checklist.pdf"))
    print("checklist done")

if __name__ == "__main__":
    guide()
    cheatsheet()
    checklist()
    print("all training pdfs built")

