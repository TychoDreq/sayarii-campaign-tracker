# Google Sheet and Forms

The tracker reads its content from the Google Sheet **Sayarii Campaign Tracker** (kept in the Sayarii Drive folder). Content is entered through three Google Forms. Only rows marked Publish = yes reach the website.

## Tabs

| Tab | Filled by | Holds |
|---|---|---|
| Fields | Hand | Every field, its status and what it does |
| Maps | Hand | One row per map tab |
| Session responses | Session Log form | One row per session |
| Encounter responses | Encounter form | One row per stop |
| Landmark responses | Landmark form | One row per landmark |
| Sessions, Encounters, Landmarks | Formulas | The published (clean) tabs the tracker reads |
| Lists | Hand | Dropdown values |

## Columns

| Tab | Columns, in order |
|---|---|
| Maps | Map ID, Tab label, Parent map, Icon set, Image URL, Mobile image URL, Image width (px), Image height (px), Grid size, Grid inset, Grid offset, Order, Start zoom, Start center, Max zoom |
| Sessions | Session #, Date played, Title, Characters present, Overview, Overview image URL, Banner image URL, Recap page link, Publish |
| Encounters | Session #, Stop #, Map ID, X, Y, Title, Encounter type, Travel mode, Description, NPCs met, Linked landmark, Image URL, Image caption, Publish |
| Landmarks | Landmark ID, Name, Type, Status, Map ID, X, Y, Description, First visited (session #), Image URL, Opens maps, Site page link, Publish |

X and Y are pixels on the full-size map image. The Maps tab records each image's native width and height, so the tracker can place markers on the smaller phone image too.

## Dropdown values

| List | Values |
|---|---|
| Landmark type, desert | City, Town / Village, Camp / Oasis, Port / Sand-port, Ruin, Shrine / Temple, Lair / Dungeon, Wreck |
| Landmark type, jungle | Permanent Camp, Facility, Camp, Stilt Village, Overgrown Ruin, River Crossing, Waterfall / Spring, Great Tree, Lair / Nest, Trail Marker |
| Landmark type, shared | Wonder, Danger |
| Landmark status | Active, Abandoned, Destroyed, Unknown |
| Encounter type | Combat, Social, Discovery, Exploration, Travel, Rest |
| Travel mode | On foot, Mounted, Sand-ship, Sea ship, Cadence airship, River boat, Portal |
| Icon set | Desert, Jungle |

## Forms

Question titles must match the column names above exactly. Map ID, X, Y, Session # and Stop # are Short answer questions, so editor mode can prefill them. The forms have no Publish question: a Publish column (yes/no, default no) sits at the right of each response tab.
