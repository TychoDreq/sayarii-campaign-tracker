# Sayarii Campaign Tracker

A map-based record of the Sayarii campaign for [sayarii.world](https://www.sayarii.world). Each session's route and encounters stay on the map, and every stop opens a summary, so players who missed a game can catch up. Landmarks have their own icons, and detail maps open in tabs.

All content comes from a Google Sheet. Entries are sketched on the map in editor mode and written into the sheet with Claude; updating the tracker needs no code.

## Status

| Stage | What it adds | Status |
|---|---|---|
| 1. Foundation | Map engine, marker artwork, Google Sheet | Done |
| 2. Data and markers | Reads the published sheet; session pins and landmark icons | Done |
| 3. Pop-ups | Encounter, session and landmark pop-ups (HTML allowed), Previous/Next stop | Done |
| 4. Route and expansion | Dashed route line, multi-stop pins that open out, session list | Done |
| 5. Map tabs | Detail maps, "Open map" buttons, cross-map route links, legend | Done |
| 6. Editor mode | Setup bar, click for X and Y, + Stop / + Landmark, session details, the brief, draft preview | Done (v2) |

## Files

| File | What it is |
|---|---|
| `tracker.js` | The file the website loads. Built from `src/`; don't edit it by hand. |
| `src/engine.js` | Zoom, pan, full screen and grid, from the Sayarii Map Viewer v8, renamed so both can run on one page |
| `src/icons.js` | Landmark badges (world, desert, jungle, urban and shared sets), region name plates, session pins and the route link |
| `src/popup.js` | The pop-up window, safe HTML (scripts and unsafe links are removed) and date formatting |
| `src/tracker.js` | The tracker: reads the sheet, places markers, builds the pop-ups |
| `build.py` | Joins the `src/` files into `tracker.js`: `python3 build.py` |
| `demo/` | Test pages: `index.html` (the tracker), `editor.html` (editor mode) and `markers.html` (the marker set) |
| `sheet-template/` | The Google Sheet's tabs, columns and dropdown values |

## Using it on the site

The page holds one `div` and loads `tracker.js`. `data-sheet` is the sheet's **Publish to web** link; the tracker finds the Maps, Sessions, Encounters and Landmarks tabs from it (tab numbers 1 to 4).

```html
<div class="sayarii-tracker"
     data-tracker="campaign"
     data-campaign="kusahaulika"
     data-sheet="https://docs.google.com/spreadsheets/d/e/2PACX-1vRlv0WdayLN_yUWgJvDIR9QEdrf5ilagscVjWAmIhf8cHJwh92aHvxsHglEsL9eCRPVn4N2o3m2lFi2/pub"
     data-height="640px"></div>
<script src="https://cdn.jsdelivr.net/gh/TychoDreq/sayarii-campaign-tracker@v17/tracker.js"></script>
```

Optional settings on the `div`:

| Setting | What it does |
|---|---|
| `data-height` | Map height (default 640px) |
| `data-map` | Which map opens first (default: Order 1 on the Maps tab) |
| `data-gids` | Tab numbers if they change, e.g. `maps:1, sessions:2, encounters:3, landmarks:4` |
| `data-zoom`, `data-center` | Starting view, as in the map viewer |
| `data-list="false"` | Hide the session list |
| `data-campaign` | Which campaign to show (see Campaigns) |
| `data-maps` | Only these maps become tabs (map IDs, comma-separated), e.g. `known-world` |

### One map, many pages

The same map can sit on several pages with a different view on each: give each page's `div` the same `data-campaign` and `data-map`, plus its own `data-zoom` and `data-center`. The page's view wins over the Maps row's Start zoom and Start center (which stay the default for pages that set none), and the Home button returns to the page's view. Add `data-maps` to hide the other tabs. Markers live once in the sheet, so updating the map or a marker updates every page.

Every row of the Maps tab becomes a map tab (a tab bar appears once there are two), in Order. Each tab opens at its home view: the row's Start zoom and Start center (as the map viewer's data-zoom and data-center: a grid cell such as F7, or percent across and down such as 62 40), or the whole map when those are blank. Max zoom works like data-max-zoom. A map with a Parent map gets a Back button; a landmark's Opens maps gives its pop-up an Open map button per map; where the route moves between maps, a "Continues on" / "From" link switches tabs. Each map has a Key showing the session colours, the travel modes and the landmark types on it.

### Layers

Every landmark belongs to a layer, named in the Landmarks tab's Layer column (blank = Landmarks); session stops and the route are the Sessions layer. When a map has more than one layer, a switch for each sits beside the Key button, so a visitor can hide, say, Businesses. Each place type in the Key can be tapped to hide or show that type too. The Maps tab's Hidden layers column lists layers that start switched off on that map (for example `Businesses`). A visitor's own choices are remembered in their browser for that map.

### World map navigation markers and marker sizes

The **world** icon set holds navigation markers for a map of the whole world, ranked like the painted map's own key:

| Type | Marker | Size | Level |
|---|---|---|---|
| Region | Name plate with the region's name (any English gloss in brackets is left off the plate) | | 1 |
| Capital | Star | 36 px | 1 |
| Major City | Diamond | 30 px | 1 |
| Floating City | Purple diamond | 30 px | 1 |
| Large Settlement | Ringed dot | 27 px | 2 |
| Excavation City | Hollow diamond | 25 px | 2 |
| Ruins | Round badge with ruined columns | 26 px | 2 |
| Island | Round badge with an island | 24 px | 2 |
| Town | Dot | 23 px | 2 |
| Village | Ring | 19 px | 3 |

Every landmark (not only world markers) shows its name on hover. A world marker's Site page link opens as **Go to [place]**; links to pages on the same site open in the same tab, links elsewhere in a new tab.

Three optional columns change sizes and zoom:

| Tab | Column | What it does |
|---|---|---|
| Landmarks | Size | x-small, small, normal, large, x-large, or a number such as 1.5 (times the type's size) |
| Landmarks | Show from zoom | Overrides the place's level: it shows from this zoom (1 = whole map). Rarely needed |
| Maps | Marker size | The same words or number, applied to every marker on that map (a landmark's Size multiplies it) |

### Levels of detail

Which places show depends on the room on screen, so no map needs zoom settings and any number of places stays quick and readable:

| Level | City and district maps | World map | Shows |
|---|---|---|---|
| 1. Signposts | District and campus plates | Regions, capitals, major cities | Always |
| 2. Landmarks | The Landmarks layer | Large settlements, towns, ruins, islands | Once most have room |
| 3. Everyday places | Every other layer | Villages | Closer in, once most have room |

- A map with three or more signposts opens with only those. Otherwise it opens with its landmarks as well, and a small map with room to spare shows everything.
- Room is measured on the visitor's screen and counts only the layers switched on, so a phone zooms in further, and turning on Lodging alone brings the inns out sooner.
- Pins that still touch are gathered into a numbered group. Clicking it zooms in until it opens; places too close to part are listed.
- A note on the map ("Zoom in for 269 more places") counts what is still hidden in view.
- Only pins in or near the view exist on the page. The Layers window and its search always cover every place, and choosing one zooms to it.

A visitor's browser keeps its copy of the sheet for five minutes, so moving between maps doesn't download it again. A page reload or editor mode always reads the published sheet afresh, and if the sheet can't be reached the last copy is used.

### Showing other maps' places

The Maps tab's **Markers from** column lets one map show the landmarks of others, for example a city map showing its districts' places. Each place keeps its single row in the Landmarks tab, so an edit there updates every map that shows it. List the source maps, separated by semicolons:

`chuo-kikuu 4686,11753 0.73333; ghamarat 10059,4476 0.51776`

Each entry is the source's map ID, the X,Y on this map where the source map's top left corner falls, and the scale (pixels here per pixel there). A zoom after the scale, used before version 16, is ignored. A signpost of the source map counts as a landmark here. A place found on two source maps with the same name and spot appears once.

### The trail: moving between maps on different pages

Each place keeps its own page and map, joined by a trail above the map: **Known World › Bara Kusini › Kathira › Chuo Kikuu**. It comes from three columns on the Maps tab:

| Column | What it does |
|---|---|
| Parent map | The Map ID one step up. It may belong to another campaign or page. |
| Site page link | The page this map lives on; use the permanent address, `https://www.sayarii.world/index.php?cID=440`. |
| Trail name | The short name in the trail (blank = the Tab label without its English gloss) |

A step links to that map's page, or switches tabs when the map is on the same page. A map with no Parent map (a painted map, or the world map zoomed in on a region's page) takes the trail of the map whose Site page link is the page it sits on. A map with nothing above it shows no trail.

Going down, a landmark's Site page link opens the next page. Every link opens at the top of its page, so a visitor meets the place before its map. A pop-up leaves out a link to the page it is already on.

### Hide all

**Hide all**, on the map and at the top of the side window, closes the side window (Layers or Sessions) and hides every marker and route, leaving the bare map at full width. **Show all**, above the map at the right (where the side window's Hide all was) and on the map itself, brings everything back as it was. It lasts until the visitor leaves the page.

### Campaign maps and annotated maps

The Maps tab's Map type column makes each map one of two kinds. A **Campaign** map (or a blank cell) works as a session tracker: the side window lists the sessions. An **Annotated** map is for marking up a city or region: the side window becomes a **Layers** window, with a switch for each layer (all on unless Hidden layers says otherwise), a list of each layer's places that opens with the arrow, and a search box. Clicking a place in the list goes to it on the map and opens it. On an annotated map the layer switches live in that window, so they are not repeated on the map. The side window follows the map tab that is showing, so one page can hold both kinds. When there is nothing to list (an annotated map with no layers yet, or a campaign with no sessions yet), the side window is left out and the map takes the full width.

Only rows with Publish = yes appear. The route's dash pattern follows each stop's travel mode (On foot, Mounted, Caravan, Ship/Boat - Water, Ship/Boat - Sand, Airship, Portal), and a session's stops collapse into one pin when they would crowd together at the current zoom. Columns are matched by name, so their order and any extra columns (such as a form's Timestamp) don't matter. X and Y are pixels on the full-size image; the Maps tab's width and height let markers line up on the phone image too.

### Editor mode

Editor mode turns on when the page also holds this marker, placed in a Concrete HTML block that only administrators can see:

```html
<div class="sayarii-tracker-admin" hidden data-tracker="campaign"></div>
```

`data-tracker` matches the tracker's own `data-tracker` (leave it out to cover every tracker on the page). In editor mode:

- **Start zoom and Start center** of the view showing, in the editor bar under Editor mode: Copy gives both separated by a tab, so one paste fills both cells.
- **Click the map** for its Map ID, X and Y (Copy X Y pastes into a row's X and Y cells), plus **+ Stop** and **+ Landmark**.
- **+ Stop / + Landmark** open a short panel with the map and position filled in: session and stop number (suggested), encounter type, travel mode, linked landmark, NPCs, notes in shorthand, an image link or "suggest an image prompt". Landmarks take a name idea, type, status, Opens maps, first visit and notes.
- **Session details** (editor bar): session number, date played, title idea, characters present, notes, images, recap link.
- **The brief**: everything added collects into a brief, kept in the browser and shown on the map as dashed, faded markers (click one to edit or remove it). **Copy brief** and paste it into a chat with Claude, who writes the finished rows into the sheet with Publish = no.
- **Drafts**: unpublished rows show on the map as faded markers marked Draft, so new entries can be checked in place before Publish is set to yes.
- **Marker positions**: hovering a marker shows its X and Y.

## Campaigns

One sheet can hold several campaigns. Sessions and Encounters carry a **Campaign** ID; a page shows one campaign with `data-campaign="kusahaulika"`. Maps and Landmarks may name a campaign or leave Campaign blank to be shared by all (world maps, cities). Without `data-campaign` the page shows every row.
