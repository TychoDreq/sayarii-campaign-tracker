# Sayarii Campaign Tracker

A map-based record of the Sayarii campaign for [sayarii.world](https://www.sayarii.world). Each session's route and encounters stay on the map, and every stop opens a summary, so players who missed a game can catch up. Landmarks have their own icons, and detail maps open in tabs.

All content comes from a Google Sheet, entered through Google Forms. Updating the tracker needs no code.

## Status

| Stage | What it adds | Status |
|---|---|---|
| 1. Foundation | Map engine, marker artwork, Google Sheet | Done |
| 2. Data and markers | Reads the published sheet; session pins and landmark icons | Done |
| 3. Pop-ups | Encounter, session and landmark pop-ups (HTML allowed), Previous/Next stop | Done |
| 4. Route and expansion | Dashed route line, multi-stop pins that open out, session list | Done |
| 5. Map tabs | Detail maps, "Open map" buttons, cross-map route links, legend | Done |
| 6. Editor mode | Click to place, with prefilled Google Forms | Next |

## Files

| File | What it is |
|---|---|
| `tracker.js` | The file the website loads. Built from `src/`; don't edit it by hand. |
| `src/engine.js` | Zoom, pan, full screen and grid, from the Sayarii Map Viewer v8, renamed so both can run on one page |
| `src/icons.js` | Landmark badges, session pins and the route link (approved Dec 21, 2026) |
| `src/popup.js` | The pop-up window, safe HTML (scripts and unsafe links are removed) and date formatting |
| `src/tracker.js` | The tracker: reads the sheet, places markers, builds the pop-ups |
| `build.py` | Joins the `src/` files into `tracker.js`: `python3 build.py` |
| `demo/` | Test pages: `index.html` (the tracker) and `markers.html` (the marker set) |
| `sheet-template/` | The Google Sheet's tabs, columns and dropdown values |

## Using it on the site

The page holds one `div` and loads `tracker.js`. `data-sheet` is the sheet's **Publish to web** link; the tracker finds the Maps, Sessions, Encounters and Landmarks tabs from it (tab numbers 1 to 4).

```html
<div class="sayarii-tracker"
     data-tracker="campaign"
     data-sheet="https://docs.google.com/spreadsheets/d/e/2PACX-1vRlv0WdayLN_yUWgJvDIR9QEdrf5ilagscVjWAmIhf8cHJwh92aHvxsHglEsL9eCRPVn4N2o3m2lFi2/pub"
     data-height="640px"></div>
<script src="https://cdn.jsdelivr.net/gh/TychoDreq/sayarii-campaign-tracker@v1/tracker.js"></script>
```

Optional settings on the `div`:

| Setting | What it does |
|---|---|
| `data-height` | Map height (default 640px) |
| `data-map` | Which map opens first (default: Order 1 on the Maps tab) |
| `data-gids` | Tab numbers if they change, e.g. `maps:1, sessions:2, encounters:3, landmarks:4` |
| `data-zoom`, `data-center` | Starting view, as in the map viewer |
| `data-list="false"` | Hide the session list |

Every row of the Maps tab becomes a map tab (a tab bar appears once there are two), in Order. Each tab opens at its home view: the row's Start zoom and Start center (as the map viewer's data-zoom and data-center: a grid cell such as F7, or percent across and down such as 62 40), or the whole map when those are blank. Max zoom works like data-max-zoom. A map with a Parent map gets a Back button; a landmark's Opens maps gives its pop-up an Open map button per map; where the route moves between maps, a "Continues on" / "From" link switches tabs. Each map has a Key showing the session colours, the travel modes and the landmark types on it.

Only rows with Publish = yes appear. The route's dash pattern follows each stop's travel mode (on foot, mounted, ship, airship, portal), and a session's stops collapse into one pin when they would crowd together at the current zoom. Columns are matched by name, so their order and any extra columns (such as a form's Timestamp) don't matter. X and Y are pixels on the full-size image; the Maps tab's width and height let markers line up on the phone image too.

### Editor mode

Editor mode turns on when the page holds this marker, placed in a Concrete HTML block that only administrators can see:

```html
<div class="sayarii-tracker-admin" hidden
     data-tracker="campaign"
     data-encounter-form="https://docs.google.com/forms/d/e/…/viewform"
     data-landmark-form="https://docs.google.com/forms/d/e/…/viewform"></div>
```

Clicking the map then shows the map ID, X and Y with a Copy button, plus buttons that open the Encounter or Landmark form with the location filled in.
