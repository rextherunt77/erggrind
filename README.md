# ERGGrind

Live leaderboard and remote workouts for the Concept2 BikeErg, RowErg and SkiErg. It runs in the phone's browser: each phone reads its PM5 over
Bluetooth, the coach sends the workout to every monitor and starts a shared countdown, and results and history stay on the phones.
It is a separate app next to REPGrind, WODGrind and METGrind.

- Needs Chrome on Android or a computer for the Bluetooth part. Any browser can coach or watch.
- Phones connect straight to each other (WebRTC through public Nostr relays, [Trystero](https://github.com/dmotz/trystero), MIT). Codes start with E.
- `?demo=bike`, `?demo=row` or `?demo=ski` opens it with a pretend erg.
- One phone can connect to several monitors; Mikko's Triangle (a minute on each of three ergs) uses three.
- `?stream=CODE` is the charity stream picture for PRISM Live or OBS.
- `?stream=test` rehearses that picture with made-up riders: a whole ride in four minutes, over and over.

Live at https://rextherunt77.github.io/erggrind/

Source in `src/`. Build: `python3 tools/build.py`. Tests: `node --test test/*.test.js`, and a whole charity event with
5 gyms, 20 ergs and things going wrong: [test/event](test/event/README.md).
The workout commands follow Concept2's PM CSAFE Communication Definition, rev. 0.31. Not made or endorsed by Concept2.

`test/data/pm5-piece-250m.jsonl` is a recorded PM5 session from [VirtualPM5](https://github.com/john-occasionally-blogs/VirtualPM5) (Apache 2.0).
