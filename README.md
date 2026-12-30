# Rodyklė

A 3D signpost for mobile web. It turns with the phone and points at real places using GPS and compass.

- `points.json`: the places. Copy the format for another town; the nearest 10 are shown. `declination` is the local gap between magnetic and true north, in degrees.
- `?points=URL` loads another list (that server must allow CORS), `?lang=en` starts in English.
- `?sky=day|gold|dusk|night` forces a sky. Otherwise it follows the real sun. `sky()` in `app.js` is the place to add weather.
- Icons: `pier cone wave house church fork face drop hill bus dot`.

GPS and compass need HTTPS. No build step: `python3 -m http.server` runs it locally, with the no-GPS mode.

Libraries: three.js (MIT). Fonts: Fraunces, Gabarito (OFL).
