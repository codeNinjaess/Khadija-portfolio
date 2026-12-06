"""Bilingual exhibition copy and native chapter navigation."""
from html import escape
from json import dumps
from urllib.parse import quote

from content import COMPLETED_COURSES, DISPLAY_NAME, EMAIL, EXPERIENCE, LEARNING, OTHER_SIDE, PHASES, RECOGNITION, ROLE
from project_gallery import render_project_gallery

ROOMS = (
    ("work", ("المشاريع", "Projects"), ("الأعمال وتجاربها", "The work in context")),
    ("about", ("خبراتي", "My experience"), ("الخبرات العملية وكيف أعمل", "Professional experience and how I work")),
    ("knowledge", ("المعرفة والأدوات", "Knowledge & tools"), ("مهارات متصلة بالممارسة", "Skills in practice")),
)

EXPERIENCE_WINGS = (
    ("experience", ("الخبرات العملية", "Professional experience")),
    ("process", ("كيف أعمل", "How I work")),
)

BRANCHES = (
    ("design", ("التصميم", "Design"), ("أحول الاحتياجات إلى نماذج قابلة للتجربة. في أريس صممت صفحات رَواء عثمان في أكثر من جولة.", "I turn requirements into prototypes. At Arees I iterated on designs for the Rawaa Othman website."),
     ["Figma", "UX", "3D", "User flow design"], "about/experience", ("خبرتي في أريس", "My work at Arees")),
    ("engineering", ("هندسة البرمجيات", "Software engineering"), ("أبني تطبيقات وألعابًا تفاعلية. استخدمت في لعبة مجرة نور Unity وC# لتحويل الدروس إلى تحديات قابلة للعب.", "I build interactive apps and games. My graduation team used Unity and C# to turn school lessons into playable challenges."),
     ["Unity", "C#", "Flutter", "Python", "Java", "Figma", "Trello", "Azure DevOps"],
     "work/majarat-noor", ("استكشف مجرة نور", "Explore Majarat Noor")),
    ("research", ("الذكاء الاصطناعي والبحث", "AI & research"), ("أهتم بتطوير الأنظمة وتجارب نماذج الذكاء الاصطناعي (ML & LLMs). في نسيج ساهمت في دراسة لأنظمة التعرف الضوئي متعددة اللغات.", "I’m interested in evaluating systems and using experimental evidence to inform decisions. At Naseej I helped research multilingual OCR systems."),
     ["OCR", "LLM prompting", "Fine tuning", "AI Research papers", "RAG", "knowledge graphs", "Agentic AI"],
     "about/experience", ("الخبرة والبحث", "Experience and research")),
)

PHASE_LINKS = (
    ("about/experience", ("تعرف على عملي في أريس", "See my work at Arees")),
    ("knowledge/design", ("أدوات التصميم", "Explore design tools")),
    ("work/majarat-noor", ("استكشف مجرة نور", "Explore Majarat Noor")),
    ("about/experience", ("تعرف على خبرتي في نسيج", "See my work at Naseej")),
)

PROCESS_DISPLAYS = (
    ([
        ("تحليل المشاكل", "Problem analysis"),
        ("التوثيق والتخطيط", "Documentation and planning"),
        ("استراتيجيات التطوير المرن", "Agile development strategies"),
        ("إدارة المخاطر", "Risk management"),
    ], None),
    ([
        ("واجهات المستخدم", "User interfaces"),
        ("تجربة المستخدم", "User experience"),
        ("معمارية التطبيقات", "Application architecture"),
    ], None),
    ([
        ("تطوير الألعاب", "Game development"),
        ("التطوير البرمجي الشامل", "Full-stack development"),
        ("تدريب النماذج وضبطها (Pretraining & LoRA finetuning)", "Model training and fine-tuning (Pretraining & LoRA finetuning)"),
    ], None),
    ([
        ("اختبار الوحدات", "Unit testing"),
        ("اختبار تكامل الأنظمة", "System integration testing"),
        ("أتمتة الاختبارات (CI)", "Test automation (CI)"),
    ], None),
)

def exhibit_data(page, displays, *, slugs=None):
    data = []
    for i, (title, lines, *media) in enumerate(displays):
        display = {"title": title[page.en], "lines": [line[page.en] for line in lines]}
        if slugs is not None:
            display["slug"] = slugs[i]
        if media and media[0]:
            display["image"] = page.asset(media[0])
        data.append(display)
    return escape(dumps(data, ensure_ascii=False))


def render_room_stage(page, displays):
    return f'<div class="room-stage" aria-hidden="true" data-displays="{exhibit_data(page, displays)}"></div>'


def render_room_navigation(page):
    t = page.t
    return f"""<nav class="room-navigation" data-room-navigation dir="ltr" aria-label="{t('التنقل داخل الغرفة', 'Room navigation')}"
  data-overview-label="{t('عرض الغرفة كاملة', 'Room overview')}" data-lobby-label="{t('العودة إلى اللوبي', 'Return to the lobby')}"
  data-wall-back-label="{t('العودة إلى الجدار', 'Back to wall')}" hidden>
  <a data-room-direction="left" data-route hidden><span aria-hidden="true"></span></a>
  <a data-room-direction="back" data-route hidden><span aria-hidden="true"></span></a>
  <a data-room-direction="right" data-route hidden><span aria-hidden="true"></span></a>
</nav>"""


def render_museum(page):
    t, copy = page.t, page.copy
    other = "ar" if page.en else "en"
    switch = page.url("" if page.en else "en/")
    quick_url = page.url(page.stem + "quick/")
    mode_switch = (f'<a class="museum-mode-switch" data-mode-link="quick" href="{quick_url}">'
                   f'{t("العرض السريع", "Quick view")}</a>')

    def more_in_quick(anchor, css="museum-more"):
        return (f'<a class="{css}" data-mode-link="quick" href="{quick_url}#{anchor}">'
                f'{t("المزيد في العرض السريع", "More in Quick view")}<span aria-hidden="true"> ↗</span></a>')
    lobby_name = t("المدخل", "Entrance")
    here = t("أنت هنا", "You’re here")
    gmail_label = escape(("إرسال رسالة عبر Gmail", "Compose an email in Gmail")[page.en])
    map_rooms = "".join(
        f'<a class="map-room map-room-{slug}" href="#{slug}" title="{escape(t(*line))}" data-route>'
        f'<span class="map-doorway" aria-hidden="true"></span><strong>{copy(title)}</strong>'
        f'<span class="map-here" aria-hidden="true">{here}</span></a>'
        for slug, title, line in ROOMS
    )
    entrances = "".join(f'<a class="door door-{slug}" href="#{slug}" data-route><strong>{copy(title)}</strong></a>'
                        for slug, title, _ in ROOMS)

    wing_tabs = "".join(f'<a href="#about/{slug}" data-route>{copy(title)}</a>' for slug, title in EXPERIENCE_WINGS)
    phase_tabs = "".join(f'<a href="#about/process/{i}" data-route>{copy(title)}</a>'
                         for i, (title, _) in enumerate(PHASES, 1))
    phase_panels = "".join(f"""
<div class="exhibit-detail" data-detail="process/{i}" id="about/process/{i}">
  <h3>{copy(title)}</h3>
  <p>{copy(example)}</p>
  <a class="museum-cta" href="#{route}" data-route>{copy(label)}</a>
</div>""" for i, ((title, example), (route, label)) in enumerate(zip(PHASES, PHASE_LINKS, strict=True), 1))

    branch_tabs = "".join(f'<a href="#knowledge/{slug}" data-route>{copy(title)}</a>' for slug, title, *_ in BRANCHES)
    branch_panels = "".join(f"""
<div class="exhibit-detail" data-detail="{slug}" id="knowledge/{slug}">
  <h3>{copy(title)}</h3>
  <p>{copy(text)}</p>
  <ul class="museum-tools">{''.join(f'<li lang="en" dir="ltr">{escape(tool)}</li>' for tool in tools)}</ul>
  <a class="museum-cta" href="#{route}" data-route>{copy(label)}</a>
</div>""" for slug, title, text, tools, route, label in BRANCHES)

    process_data = exhibit_data(page, [
        (title, lines, image)
        for (title, _), (lines, image) in zip(PHASES, PROCESS_DISPLAYS, strict=True)
    ])
    knowledge_displays = []
    for _, title, _, tools, *_ in BRANCHES:
        tool_line = " · ".join(tools)
        knowledge_displays.append((title, [(tool_line, tool_line)]))
    knowledge_stage = render_room_stage(page, knowledge_displays)
    archive_displays = (
        (("شركة نسيج", "Naseej Company"), [
            EXPERIENCE[0][1],
            ("أعمل معهم على تطوير حلول تقنية معززة بتقنيات الذكاء الاصطناعي", "I work with the team to develop AI-enhanced technology solutions"),
            ("سبتمبر 2026 - الآن", "September 2026 - Present"),
        ]),
        (EXPERIENCE[1][0], [EXPERIENCE[1][1], ("موقع رَواء عثمان · Figma وWordPress", "Rawaa Othman website · Figma and WordPress"), EXPERIENCE[1][2]]),
        (RECOGNITION[0][0], [RECOGNITION[0][1]]),
        (RECOGNITION[3][0], [("فريق تَمَسَّك", "Team Tamassak")], "projects/tamassak/gameplay-poster.webp"),
        (OTHER_SIDE["title"], [*OTHER_SIDE["short"], ("المزيد في العرض السريع", "More in Quick view")], "other/library-card.webp"),
    )
    archive_slugs = ("naseej", "arees", "king-saud-university", "athartech", "other-side")
    archive_labels = (("نسيج", "Naseej"), EXPERIENCE[1][0], RECOGNITION[0][0], ("AtharTech", "AtharTech"), ("الجانب الآخر", "The other side"))
    archive_data = exhibit_data(page, archive_displays, slugs=archive_slugs)
    archive_tabs = "".join(
        f'<a href="#about/experience/{slug}" data-route data-scene-detail="experience/{slug}">{copy(label)}</a>'
        for slug, label in zip(archive_slugs, archive_labels, strict=True)
    )

    room_navigation = render_room_navigation(page)
    return f"""
<a class="skip" href="#main">{t("انتقل إلى المحتوى", "Skip to content")}</a>
<div class="museum" data-museum>
  <header class="museum-header">
    <a class="museum-brand" href="#lobby" data-route>{page.logo()}</a>
    <div class="museum-header-controls">
      <button class="museum-actions-toggle" type="button" aria-label="{t("القائمة الرئيسية", "Main menu")}" aria-controls="museum-header-actions" aria-expanded="false" hidden>
        <span aria-hidden="true"></span>
      </button>
      <div class="museum-header-actions" id="museum-header-actions">
        <details class="museum-map">
          <summary><span class="map-icon" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span class="map-label">{t("خريطة المعرض", "Gallery map")}</span></summary>
          <nav class="museum-directory" aria-label="{t("خريطة المعرض", "Gallery map")}">
            <div class="map-galleries">{map_rooms}</div>
            <a class="map-entrance" href="#lobby" data-route>
              <strong>{lobby_name}</strong><span class="map-here" aria-hidden="true">{here}</span>
            </a>
          </nav>
        </details>
        {mode_switch}
        <a class="museum-language" data-language href="{switch}" lang="{other}" hreflang="{other}" dir="auto">{"العربية" if page.en else "English"}</a>
        <div class="museum-contact-links">
          <a href="https://mail.google.com/mail/?view=cm&amp;fs=1&amp;to={quote(EMAIL, safe='')}" target="_blank" rel="noopener noreferrer" aria-label="{gmail_label}" title="Gmail">
            <svg viewBox="0 0 24 24" fill="none" stroke-width="3" stroke-linejoin="round" aria-hidden="true">
              <path d="M4 7v12" stroke="#79aaff"/>
              <path d="M20 7v12" stroke="#69d492"/>
              <path d="M4 11V6l8 6 8-6v5" stroke="#ff7269"/>
              <path d="M20 6v5" stroke="#ffd36a"/>
            </svg>
          </a>
        </div>
      </div>
      {mode_switch}
    </div>
  </header>
  <aside class="museum-invite" data-museum-invite hidden aria-labelledby="museum-invite-title">
    <div class="museum-invite-copy">
      <strong id="museum-invite-title">{t("جولة في العرض السريع", "Take the Quick view tour")}</strong>
      <p>{t("انتهت جولتك بين الغرف. وإن أردت كل شيء في صفحة واحدة، فالعرض السريع يجمع أعمالي وخبراتي وأدواتي.", "That was the walk through the rooms. If you’d rather see everything on one page, Quick view brings my work, experience, and tools together.")}</p>
    </div>
    <a class="museum-cta museum-invite-link" data-mode-link="quick" href="{quick_url}">{t("افتح العرض السريع", "Open Quick view")}<span aria-hidden="true"> ↗</span></a>
    <button type="button" class="museum-invite-close" data-invite-dismiss aria-label="{t("إغلاق", "Close")}"><span aria-hidden="true">×</span></button>
  </aside>
  <details class="museum-navigation-tip" data-navigation-tip open hidden>
    <summary>{t("إرشادات التنقل", "Navigation help")}</summary>
    <p>{t(
        "انقر على لوحة لفتح المشروع. اسحب يمينًا أو يسارًا أو استخدم الأسهم للتنقل بين المشاريع والأجنحة. اسحب عموديًا على المشهد للعودة.",
        "Tap a panel to open a project. Swipe sideways or use the arrows to move between projects and pavilions. Swipe vertically on the scene to go back.",
    )}</p>
  </details>
  <main id="main" tabindex="-1" class="museum-main">
    <div class="museum-visual" aria-hidden="true"><div class="museum-haze"></div><canvas class="museum-canvas"></canvas></div>
    <section class="lobby" id="lobby" data-room="lobby" aria-labelledby="lobby-title">
      <div class="lobby-copy">
        <p class="museum-kicker"><span></span>{t("ملف أعمالي", "My portfolio")}</p>
        <h1 id="lobby-title" class="museum-title" tabindex="-1">{copy(DISPLAY_NAME)}</h1>
        <p class="lobby-role">{copy(ROLE)}</p>
      </div>
      <nav class="lobby-doors" aria-label="{t("مداخل المعرض", "Gallery entrances")}">{entrances}</nav>
    </section>
{render_project_gallery(page, room_navigation, more_in_quick("work", "museum-room-quick"))}
    <section id="about" class="museum-room" data-room="about" aria-labelledby="about-title">
      <div class="museum-panel">
        <div class="room-heading">
          <h2 id="about-title" class="museum-title" tabindex="-1">{copy(ROOMS[1][1])}</h2>
          {more_in_quick("experience", "museum-room-quick")}
          {room_navigation}
          <nav class="exhibit-choices experience-wings" aria-label="{t("أجنحة الغرفة", "Room wings")}">
            <a class="experience-room-link" href="#about" data-route>{t("عرض الغرفة", "Room view")}</a>{wing_tabs}
          </nav>
        </div>
        <div class="room-details">
          <section class="museum-archive" id="about/experience" data-detail="experience" data-displays="{archive_data}" aria-labelledby="experience-title">
            <h3 id="experience-title" class="sr-only">{copy(EXPERIENCE_WINGS[0][1])}</h3>
            <nav class="exhibit-choices experience-exhibits" aria-label="{t("معروضات الخبرات العملية", "Professional experience exhibits")}">{archive_tabs}</nav>
{page.experience()}
            <section class="museum-other-side" id="other-side" aria-labelledby="other-side-title">
              <h3 id="other-side-title">{copy(OTHER_SIDE["title"])}</h3>
              <p>{copy(OTHER_SIDE["intro"])}</p>
              <ul>
                {''.join(f"<li><strong>{copy(OTHER_SIDE[key][0])}</strong> {copy(OTHER_SIDE[key][1])}</li>" for key in ("reading", "language", "story"))}
              </ul>
              {more_in_quick("other-side")}
            </section>
            <p class="museum-more-row">{more_in_quick("experience")}</p>
          </section>
          <section id="about/process" data-detail="process" data-displays="{process_data}" aria-labelledby="process-title">
            <h3 id="process-title" class="sr-only">{copy(EXPERIENCE_WINGS[1][1])}</h3>
            <p class="room-intro">{t("أربع مراحل من دورة تطوير البرمجيات، مع مثال من عملي في كل مرحلة.", "Four phases of software development, each with an example from my work.")}</p>
            <nav class="exhibit-choices step-choices" aria-label="{t("مراحل التطوير", "Development phases")}">{phase_tabs}</nav>
{phase_panels}
          </section>
        </div>
      </div>
      <div class="room-stage" aria-hidden="true"></div>
    </section>
    <section id="knowledge" class="museum-room" data-room="knowledge" aria-labelledby="knowledge-title">
      <div class="museum-panel">
        <div class="room-heading">
          <p class="museum-kicker">{t("شجرة المعرفة", "The knowledge tree")}</p>
          <h2 id="knowledge-title" class="museum-title" tabindex="-1">{t("المعرفة والأدوات", "Knowledge & tools")}</h2>
          {more_in_quick("skills", "museum-room-quick")}
          {room_navigation}
          <nav class="exhibit-choices branch-choices" aria-label="{t("فروع شجرة المعرفة", "Knowledge tree branches")}">{branch_tabs}</nav>
        </div>
        <div class="room-details">
          <p class="room-intro">{t("اقترب من أي فرع لترى أين أستخدم أدواته.", "Focus a branch to see where I put its tools to work.")}</p>
{branch_panels}
          <p class="museum-more-row">{more_in_quick("skills")}</p>
          <details class="museum-drawer"><summary>{t("ما أتعلمه", "What I’m learning")}</summary>
            <p>{t("الدورات التي أكملتها:", "Courses I’ve completed:")}</p>
            <ul class="museum-courses">{''.join(f"<li>{copy(course)}</li>" for course in COMPLETED_COURSES)}</ul>
            <p>{copy(LEARNING)}</p>
          </details>
        </div>
      </div>
      {knowledge_stage}
    </section>
  </main>
</div>"""
