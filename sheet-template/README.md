# Google Sheet

The tracker reads its content from the Google Sheet **Sayarii Campaign Tracker** (kept in the Sayarii Drive folder). Entries are sketched on the map in editor mode, collected into a brief, and written into the sheet by Claude with Publish = no. Only rows marked Publish = yes reach visitors; editor mode shows the rest as drafts.

## Tabs

| Tab | Filled by | Holds |
|---|---|---|
| Fields | Hand | Every field, its status and what it does |
| Maps | Hand | One row per map tab |
| Sessions | Claude, from a brief | One row per session |
| Encounters | Claude, from a brief | One row per stop |
| Landmarks | Claude, from a brief | One row per landmark |
| Lists | Hand | Dropdown values |

## Columns

| Tab | Columns, in order |
|---|---|
| Maps | Map ID, Tab label, Parent map, Icon set, Image URL, Mobile image URL, Image width (px), Image height (px), Grid size, Grid inset, Grid offset, Order, Start zoom, Start center, Max zoom, Campaign, Hidden layers, Map type, Marker size, Markers from, Site page link, Trail name |
| Sessions | Session #, Date played, Title, Characters present, Overview, Overview image URL, Banner image URL, Recap page link, Campaign, Publish |
| Encounters | Session #, Stop #, Map ID, X, Y, Title, Encounter type, Travel mode, Description, NPCs met, Linked landmark, Image URL, Image caption, Campaign, Publish |
| Landmarks | Landmark ID, Name, Type, Subtype, Layer, Status, Map ID, X, Y, Description, First visited (session #), Image URL, Opens maps, Site page link, Campaign, Publish, Size, Show from zoom |

X and Y are pixels on the full-size map image. The Maps tab records each image's native width and height, so the tracker can place markers on the smaller phone image too.

## Dropdown values

| List | Values |
|---|---|
| Landmark type, desert | City, Town / Village, Camp / Oasis, Port / Sand-port, Ruin, Shrine / Temple, Lair / Dungeon, Wreck |
| Landmark type, jungle | Permanent Camp, Facility, Camp, Stilt Village, Overgrown Ruin, River Crossing, Waterfall / Spring, Great Tree, Lair / Nest, Trail Marker |
| Landmark type, urban | Shop, Market, Inn / Tavern, Stable, Bank, Guildhall, Workshop, Warehouse, Dock / Wharf, Gate, Palace / Hall, Residence, School / Library, Watch Post |
| Landmark type, shared | Wonder, Danger |
| Landmark status | Active, Abandoned, Destroyed, Unknown |
| Encounter type | Combat, Social, Discovery, Exploration, Travel, Rest |
| Travel mode | On foot, Mounted, Caravan, Ship/Boat - Water, Ship/Boat - Sand, Airship, Portal |
| Icon set | Desert, Jungle, Urban |
| Map type | Campaign, Annotated |

## Campaigns

Sessions and Encounters need a Campaign ID (for example `kusahaulika`); session numbers count within a campaign. Maps and Landmarks may leave Campaign blank to be shared by every campaign.
