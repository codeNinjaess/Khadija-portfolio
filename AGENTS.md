# Portfolio handoff

This is Khadija Al-Ansari’s bilingual portfolio, presented as a walkable 3D museum. Arabic is the default and uses RTL. English lives under `en/`. The site uses static HTML, CSS, vanilla JavaScript, and Three.js. Python generates the pages from shared bilingual content.

## Build and preview

Run these commands from the repository root:

```powershell
python -B portfolio/build.py
npm --prefix portfolio run build:scene
python -m http.server 8000 --directory portfolio/dist
```

Run `npm --prefix portfolio install --no-package-lock` first if the scene dependencies are missing. The versions are pinned in `portfolio/package.json`. Open the local server at `http://localhost:8000/` or `http://localhost:8000/en/`. The static HTML is also available directly in `portfolio/dist/index.html` and `portfolio/dist/en/index.html`.

- Regenerate the HTML after changing Python content or templates. For scene source edits, rebuild `portfolio/dist/assets/museum-scene.js` with the npm command.
- `portfolio/dist` is tracked. It contains generated pages, the scene bundle, **editable** browser scripts and styles, and the original web media. Keep it intact when rebuilding.
- GitHub Pages publishes on pushes to `main` that touch `portfolio/` or the Pages workflow. The workflow sets `PORTFOLIO_BASE_URL`, regenerates the HTML, and publishes `portfolio/dist`. It uses the scene bundle in the commit.

## Where to edit

| File | Responsibility |
| --- | --- |
| `portfolio/content.py` | Bilingual project names, descriptions, case-study copy, experience, and other portfolio content |
| `portfolio/build.py` | Page generation, localized asset URLs, and standalone case-study pages |
| `portfolio/museum.py` | Foyer, Gallery Map, shared page shell, and gallery sections |
| `portfolio/project_gallery.py` | Project walls, stand types, media lists, descriptions, and in-device apps |
| `portfolio/src/museum-scene.js` | Three.js render loop, foyer doors, camera transitions, picking, and projection of interactive screens and descriptions |
| `portfolio/src/project-walls.js` | Shared Projects room, wall and stand geometry, and media preview surfaces |
| `portfolio/src/project-camera.js` | Saved exhibit camera shots and the optional tuning controls |
| `portfolio/src/nameplate.js` | Canvas-textured brass nameplates for doors, walls, and exhibits |
| `portfolio/dist/assets/museum.js` | Hash routing, Gallery Map behavior, focus, and the `museum:state` / `museum:pick` events |
| `portfolio/dist/assets/project-exhibit.js` | Device app navigation, screenshot carousels, and pausing media when leaving exhibits |
| `portfolio/dist/assets/museum.css`, `project-gallery.css` | Museum shell and Gallery Map styles, and Projects layouts, respectively |

The wall and project slugs are shared between `project_gallery.py` and `project-walls.js`. Update both when changing the exhibit inventory. Media goes in `portfolio/dist/assets/projects/<slug>/`. The gallery builder matches files using the patterns in `RESOURCES`.
  
## Experience to preserve

- The foyer uses a level standing-eye camera and fits inside the viewport. Clickable double doors have world-space brass nameplates and accessible HTML links. Gallery Map, language, Experience, and Contact share one floating panel. Outside the foyer, the header’s **العودة** button leads back to the foyer.
- `#work` is the doorway view of one continuous Projects room. The device wall (`#work/devices`) is ahead, the prototype wall (`#work/galleries`) is physically right, and project stands (`#work/stands`) are physically left in both languages. The selected wall and its neighbors stay in the same scene. Tamakkan is a locked display and has space around its corner with Movie Cave.
- `#work/<project-slug>` focuses an exhibit. The camera approaches the original fixture, and the interactive content is projected onto its screen. Multi-item displays open to a home screen of apps. Visitors can select neighboring devices directly, or use **Browse projects** for exhibits outside the camera view.
- **Back to wall** exits exhibit focus, and **Room view** returns from a wall to the shared doorway view. Stand nameplates are 3D. Descriptions use clear space beside the exhibits or sit below the scene when the available gap is too narrow.
- Keep the saved camera shots in `src/project-camera.js` when adjusting an unrelated part of the gallery. Tamassak, Luqata, and Majarat Noor have user-selected shots. Rehlati and UniBites use Majarat Noor’s camera profile, with extra framing to keep their nameplates visible. Camera tuning is disabled for visitors. For local tuning, enable `cameraPreviewEnabled`, rebuild, and use `?camera=1#work/luqata`, then disable it before shipping.
- Use **لُقَطة** for Luqata and **يوني بايتس** for UniBites in Arabic. The whole site, Quick Mode and the museum scene included, uses Alyamama (self-hosted variable font, `--site-typeface` in `site.css`). Amiri remains only as a fallback in the museum display stack.
- Inside the rooms a guide bar (`GUIDE` in `content.py`) tells visitors to tap and swipe. Keep it matching the real controls: sideways swipes (also on the space around the scene) and arrow keys step board by board and then to the next pavilion; a downward swipe or Escape goes back one level.
- Keep the semantic routes and media controls usable with reduced motion and without WebGL.

## Quick checks

Open both language versions. Check the foyer at desktop, narrow portrait, and short landscape sizes. Confirm the Gallery Map stays in view, identifies the current room, and closes with Escape. Enter Projects, click each physical wall, and open `#work/luqata` and `#work/majarat-noor`. Try the phone carousel, an app tile, a neighboring exhibit, and the wall and foyer return paths. For camera changes, verify that the screen, stand, nameplate, and description remain readable.

The private source and identity folders at the repo root and `portfolio/node_modules/` are ignored. Inspect Git status before staging changes.
