# Rodyklė

A 3D signpost for mobile web. It turns with the phone and points at real places using GPS and compass.

- `points.json`: the places. Copy the format for another town; the nearest 10 are shown. `declination` is the local gap between magnetic and true north, in degrees.
- `points.json` holds the test pins; `points-sights.json` the ten sights (`?points=points-sights.json`). `start` is where the no-GPS mode begins.
- Private pin: open the site once with `#pin=LAT,LNG` and it stays in that browser only; `#pin=off` removes it. Never put a home address in `points.json`.
- `?points=URL` loads another list (that server must allow CORS), `?lang=en` starts in English.
- Sky (`sky.js`): the real sun position plus live weather. Test it with `?sky=day|gold|dusk|night` and `?weather=clear|cloud|rain|snow|fog|storm`.
- Board length: the nearest place gets the base length, the farthest is 30% longer (`STRETCH` in `app.js`).
- Icons: `pier cone wave house church fork face drop hill bus cart fruit note pot dot`.

GPS and compass need HTTPS. No build step: `python3 -m http.server` runs it locally, with the no-GPS mode.

Libraries: three.js (MIT). Fonts: Fraunces, Gabarito (OFL).

## Outside services

- Weather: [Open-Meteo](https://open-meteo.com/), free for non-commercial use, CC BY 4.0. It receives a position rounded to about 1 km.
- Address: OpenStreetMap Nominatim, which receives the visitor's position. **Read the [usage policy](https://operations.osmfoundation.org/policies/nominatim/) first:** at most 1 request per second summed over all visitors, results cached, attribution shown. Fine for a prototype. For a launch, set `"geocoder"` in `points.json` to your own or a paid Nominatim-compatible server, or add `?address=off`.
