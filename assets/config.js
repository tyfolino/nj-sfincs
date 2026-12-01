window.SITE = {
 "model": "2.0.1",
 "scenarios": [
  {
   "id": "sandy-2012",
   "label": "Sandy (2012), ground as it was",
   "ground_line": "Ground as it was in 2012",
   "sentence": "Hurricane Sandy's peak flooding as the model recreates it, on the ground as it was in 2012: storm tide, waves, wind, rain and rivers together.",
   "numbers": [
    {
     "value": "874 km²",
     "alt": "338 sq mi",
     "text": "of New Jersey land above the normal high-tide line under at least 15 cm (6 in) of water: 69 % of it marsh and wetland, 24 % built-up"
    },
    {
     "value": "62 of 186",
     "alt": null,
     "text": "New Jersey power plants and substations in the model with water somewhere on the site"
    },
    {
     "value": "0.32 m",
     "alt": "1.0 ft",
     "text": "typical difference from 163 high-water marks the U.S. Geological Survey measured after Sandy"
    }
   ],
   "tiles": "tiles/sandy-2012/{z}/{x}/{y}.png",
   "index": "tiles/sandy-2012/index.json",
   "zmin": 7,
   "zmax": 15,
   "bounds": [
    -75.72492,
    38.70669,
    -73.50128,
    40.93234
   ]
  },
  {
   "id": "sandy-today",
   "label": "Sandy (2012), today's ground",
   "ground_line": "Today's ground, Sandy's own sea level",
   "sentence": "The same storm on today's ground: land surveyed since 2012, the dunes and flood walls built since, and Sandy's own sea level.",
   "numbers": [
    {
     "value": "794 km²",
     "alt": "306 sq mi",
     "text": "of New Jersey land above the normal high-tide line under at least 15 cm (6 in) of water: 66 % of it marsh and wetland, 26 % built-up"
    },
    {
     "value": "52 of 186",
     "alt": null,
     "text": "New Jersey power plants and substations in the model with water somewhere on the site"
    }
   ],
   "tiles": "tiles/sandy-today/{z}/{x}/{y}.png",
   "index": "tiles/sandy-today/index.json",
   "zmin": 7,
   "zmax": 15,
   "bounds": [
    -75.72492,
    38.70669,
    -73.50128,
    40.93234
   ]
  },
  {
   "id": "sea-2ft",
   "label": "Sea 2 ft higher, no storm",
   "ground_line": "Today's ground; sea 2 ft above its 1983–2001 average",
   "sentence": "No storm, no waves: still water at the average daily higher high tide on a sea 2 ft (0.6 m) above its 1983–2001 average (about 1¼ ft above today's), everywhere that water can reach from the ocean.",
   "numbers": [
    {
     "value": "381 km²",
     "alt": "147 sq mi",
     "text": "of New Jersey land above the normal high-tide line under at least 15 cm (6 in) of water: 88 % of it marsh and wetland, 6 % built-up"
    },
    {
     "value": "15 of 186",
     "alt": null,
     "text": "New Jersey power plants and substations in the model with water somewhere on the site at the average daily higher high tide"
    }
   ],
   "tiles": "tiles/sea-2ft/{z}/{x}/{y}.png",
   "index": "tiles/sea-2ft/index.json",
   "zmin": 7,
   "zmax": 15,
   "bounds": [
    -75.72492,
    38.70669,
    -73.50128,
    40.93234
   ]
  },
  {
   "id": "sea-4ft",
   "label": "Sea 4 ft higher, no storm",
   "ground_line": "Today's ground; sea 4 ft above its 1983–2001 average",
   "sentence": "No storm, no waves: still water at the average daily higher high tide on a sea 4 ft (1.2 m) above its 1983–2001 average (about 3¼ ft above today's), everywhere that water can reach from the ocean.",
   "numbers": [
    {
     "value": "620 km²",
     "alt": "239 sq mi",
     "text": "of New Jersey land above the normal high-tide line under at least 15 cm (6 in) of water: 73 % of it marsh and wetland, 18 % built-up"
    },
    {
     "value": "31 of 186",
     "alt": null,
     "text": "New Jersey power plants and substations in the model with water somewhere on the site at the average daily higher high tide"
    }
   ],
   "tiles": "tiles/sea-4ft/{z}/{x}/{y}.png",
   "index": "tiles/sea-4ft/index.json",
   "zmin": 7,
   "zmax": 15,
   "bounds": [
    -75.72492,
    38.70669,
    -73.50128,
    40.93234
   ]
  }
 ],
 "colours": [
  "#3e5ea9",
  "#4786bb",
  "#64abc9",
  "#95d0d8",
  "#d8f2f4"
 ],
 "ticks_m": [
  "0.15",
  "0.5",
  "1",
  "2",
  "3 m +"
 ],
 "ticks_ft": [
  "½",
  "1½",
  "3",
  "6½",
  "10 ft +"
 ],
 "basemap": "https://services.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}",
 "labels": "https://services.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}",
 "basemap_maxnative": 16,
 "basemap_attribution": "Powered by <a href=\"https://www.esri.com\" target=\"_blank\" rel=\"noopener\">Esri</a> &middot; Basemap: Esri, HERE, Garmin, &copy; <a href=\"https://www.openstreetmap.org/copyright\" target=\"_blank\" rel=\"noopener\">OpenStreetMap</a> contributors, and the GIS user community"
};
