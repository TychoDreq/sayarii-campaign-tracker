# Sayarii Campaign Tracker

A map-based record of the Sayarii campaign for [sayarii.world](https://www.sayarii.world). Each session's route and encounters stay on the map, and every stop opens a summary, so players who missed a game can catch up. Landmarks have their own icons, and detail maps open in tabs.

All content comes from a Google Sheet, entered through Google Forms. Updating the tracker needs no code.

## Status

| Stage | What it adds | Status |
|---|---|---|
| 1. Foundation | Map engine, marker artwork, Google Sheet | Done |
| 2. Data and markers | Reads the published sheet; session pins and landmark icons | Next |
| 3. Pop-ups | Encounter, session and landmark pop-ups (HTML allowed), Previous/Next stop | |
| 4. Route and expansion | Dashed route line, multi-stop pins that open out, session list | |
| 5. Map tabs | Detail maps, "Open map" buttons, cross-map route links, legend | |
| 6. Editor mode | Click to place, with prefilled Google Forms | |

## Files

| File | What it is |
|---|---|
| `tracker.js` | The file the website loads. Built from `src/`; don't edit it by hand. |
| `src/engine.js` | Zoom, pan, full screen and grid, from the Sayarii Map Viewer v8, renamed so both can run on one page |
| `src/icons.js` | Landmark badges, session pins and the route link (approved Dec 21, 2026) |
| `src/tracker.js` | Page setup and, in later stages, the tracker itself |
| `build.py` | Joins the `src/` files into `tracker.js`: `python3 build.py` |
| `demo/` | Test pages: `index.html` (the tracker) and `markers.html` (the marker set) |
| `sheet-template/` | The Google Sheet's tabs, columns and dropdown values |

## Using it on the site

Once a release is published (with a proper tag, such as `v1`), the page loads:

```html
<div class="sayarii-tracker" data-tracker="campaign" data-src="/application/files/…/map.jpg" data-height="640px"></div>
<script src="https://cdn.jsdelivr.net/gh/TychoDreq/sayarii-campaign-tracker@v1/tracker.js"></script>
```

From stage 2 the map, markers and tabs come from the sheet's published links instead of `data-src`.

### Editor mode

Editor mode turns on when the page holds this marker, placed in a Concrete HTML block that only administrators can see:

```html
<div class="sayarii-tracker-admin" hidden
     data-tracker="campaign"
     data-encounter-form="https://docs.google.com/forms/d/e/…/viewform"
     data-landmark-form="https://docs.google.com/forms/d/e/…/viewform"></div>
```

Clicking the map then shows the map ID, X and Y with a Copy button, plus buttons that open the Encounter or Landmark form with the location filled in.
