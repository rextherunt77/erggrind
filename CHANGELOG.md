# Changelog

## v0.20.0
- Charity: the donation link shows as a QR code on the stream picture, and the sponsor can have a logo. Both are optional and are set in the Stream step, where the code can be tried before the event. The donation link and the sponsor's name moved there from the Goal step.
- The QR code is made in the app and holds the link as it was typed. A donation link can now have 200 characters (before 80). Anything that is not a web address, such as a MobilePay number, still shows as text.
- The logo is made small on the coach's phone and is asked for once by each screen that needs it. In an event every coach's phone keeps a copy, so it is still there when the stream moves to another gym. It is in the backup file too. Every coach's phone needs 0.20.0.

## v0.19.0
- Charity: "Rehearse the stream" replaces "Try with test data". A whole ride in four minutes with made-up riders who get on and off: slow at first, then fast to the goal, the full jar for 20 seconds, and again from the start. The picture says all the time that it is a rehearsal.
- "Share the rehearsal link" gives a link for PRISM Live or OBS that carries the goal, food, texts, towers and sound of the setup. It needs no coach's phone, so it does not try the connection between phones.

## v0.18.1
- The athlete row works as in REPGrind: a tap chooses, Edit gives everyone a pencil (name and gym) and a bin (asks first), and Done closes it. Any athlete can be edited or removed without choosing them first, also the last one.

## v0.18.0
- Setup has a switch "Use the charity ride". While it is off, the Charity tab and everything about the ride is hidden. It is off unless a ride is already on. The ride can also be turned off on the WOD tab and at the bottom of the Charity tab. Totals stay, and the ride can be continued.
- Riders see the Charity tab only while their coach has a ride on.
- An event link, an event code or a backup file brings the Charity tab back by itself. Turning the ride off during a ride also stops the ergs.

## v0.17.0
- Several gyms: the stream picture opened from a link follows the event. If its gym's phone is silent for 12 seconds it goes to another gym's coach, which has the same total, and stays there. It remembers the gyms over a reload. Needs 0.17.0 on the coaches' phones.
- `test/event`: a round where the main phone goes silent, nobody takes over and the picture is also reloaded.

## v0.16.3
- A test event, `test/event`: 5 gyms, 20 ergs and 26 phones running the real page, with connections and data going wrong in 18 ways. It found what is fixed here.
- Charity: a phone's total only goes up. The app open in two tabs, a late message or a broken one made the coach count that phone's whole total again.
- A rider who typed the code is back in the room after a reload (up to an hour). Before, only the link brought them back, and the calories went uncounted.
- After a reload the calories ridden meanwhile are counted, if the same monitor is connected within two minutes.
- Several gyms: a coach's phone whose clock was put back is heard at once. Before, the others ignored its new numbers until its clock had caught up.
- One wild or cut-off number from the monitor no longer loses the calories around it.

## v0.16.2
- Animated guides: the three machines are traced from a picture of the real ones, in their proportions, and a little bigger. SkiErg: flywheel at the bottom. RowErg: flywheel in front, raised on its legs. BikeErg: flywheel under the handlebars.

## v0.16.1
- The gym or team saved for an athlete shows in small text under the name: on the athlete buttons, the leaderboard and in results. It is saved with new results; older ones don't have it. The full-screen live views are unchanged.

## v0.16.0
- The live screen and the stream picture have the same bar on top with Back. The phone's Back button closes them too, and returns to the tab they were opened from.
- Charity ride: Live screen and Live stream side by side on the WOD and Charity tabs, End below them. Each view has a button to the other.
- The stream picture opens over the app instead of a new browser tab and takes its numbers from the app, so it works without a connection. Riders can open it too. The shared stream link for PRISM and OBS is unchanged.

## v0.15.2
- Animated guides: every step starts its movement when it opens. Chrome runs CSS animations of hidden SVG parts, so the falling pieces, the codes and the cloud had played before their step was shown.
- The pieces fall slower and from the top of the stream picture, and the steps with falling pieces repeat while they are open. In the several gyms step the piece lands on top of the pile.

## v0.15.1
- Animated guides: the calories on the phones, the total, the pieces and the bar count up together. In the charity guide the pieces fall into the cup when the total has earned them, and one more falls in the several gyms step.

## v0.15.0
- Two animated guides, closed until tapped: how hosting works in six steps (WOD Code tab) and how the charity ride works in seven (Charity tab). They play by themselves; Back, Pause, Next and the bars under the picture step through them.
- With reduced motion set on the phone, the pictures stand still and don't change by themselves.

## v0.14.1
- Mikko's Triangle is the last of the ready-made workouts, under Single and Intervals, instead of a row of its own.

## v0.14.0
- One phone can connect to several PM5s. Outside Mikko's Triangle one of them is in use at a time, and "Use this" changes it. One phone per erg works as before.
- Mikko's Triangle: a minute on each erg and a minute of rest, 10 rounds. The order and the rounds can be changed (row, ski, bike to begin with; the official order is bike, row, ski). It ends after the last station, at 39:00.
- Each monitor runs one long timed piece. The phone follows each monitor's own calorie count, so calories made while Bluetooth is lost, or while the page is reloaded, are added when the monitor is back.
- Results: calories by round, the average on each erg and the level from the lowest average (V2 to V8, for men or women). In the text to send and in the CSV too.
- A lost monitor is searched for as long as the workout runs, and connections are made one at a time.

## v0.13.0
- Results and History: "Send a result" for one athlete, with a tab for WODconnect, Strava and Garmin: the result, a title and notes to copy, the workout file to save, and a link to the service.
- The workout file (TCX) has one lap per interval with the rests between them, and always ends at the monitor's final time and distance.
- Nothing is sent by the app itself: Strava needs a server for its secret key, Garmin a partner approval, and WODconnect has no public interface that we found.

## v0.12.1
- A ready-made workout (5 × 500 m and the others, under Single and Intervals) shows as selected while the fields match it.

## v0.12.0
- A short tour on the first visit, in the same style as in REPGrind and WODGrind. It asks whether you are on an erg or coaching and shows the steps for that. A rider who opens a coach's link goes straight to the rider's steps.
- It can be skipped, closes by itself if the workout starts, and opens again from Setup. Phones that already use ERGGrind don't get it by themselves.

## v0.11.0
- BikeErg: the live screen opens in the calorie view, laid out like a real PM5: Cal/hr, Cal, metres, split Cal and projected metres. RowErg and SkiErg open in pace. Units is remembered per machine.
- The drawn monitor's screen is light grey, as on a real one.
- Split calories and metres count from the monitor's own split messages. After joining a piece part-way they count from the start until the next split.
- With no goal, the projection is for 30 minutes and then for full hours.

## v0.10.1
- Charity: the ride screen shows the goal and codes, and one button opens the setup with Goal, Riders and Stream as tabs (was three rows that looked like the same place).

## v0.10.0
- Connect card: an animated PM5 and phone go through the four steps (Menu, Connect, Connect to the erg, pick the number and pair). Folded away once this phone has connected to a real monitor, and shown again if connecting fails.
- Live screen drawn as the whole monitor, with the numbers where the PM5's All Data display has them and everyone's lanes below. Units switches between pace, watts and calories an hour. The colour screen stays as a choice in Setup.
- The monitor's screen after Connect is simplified: the manual does not show it.

## v0.9.1
- Vihreä kuula from the boxes: 12 pieces are 260 g and 23 are 500 g, with 320 kcal in 100 g, so 21.7 g and 69 kcal each (was a guess of 10 g and 359 kcal). A saved setup with the old guess is corrected if nothing has been biked or eaten yet. The first goal is 80,000 kcal, which is 25 kg.

## v0.9.0
- Charity setup in three steps: goal, riders (one gym or several), stream. Joining another gym's event is its own short path.
- During the ride the tab shows the total, eaten, who earned the most and the gyms; setup, backup, corrections and ending are tucked away below. The tab is called Charity.

## v0.8.0
- Charity stream: a boing when a piece of food lands, deeper for heavy food and softer for small bounces. Loud, quiet or off on the Stream tab; `&sound=off` in the link silences one picture. Browsers may need one tap on the page before they play sound.

## v0.7.0
- Several gyms, one charity goal: each gym keeps its own coach and WOD Code, and an event code (starts with C) joins the coaches' phones. Shared total, leaderboard by gym, and the gyms on the stream.
- Every phone in the event keeps every gym's newest total. A gym that drops out rides on and catches up; another gym can take over as the main screen.
- All charity settings moved from the WOD Code tab to their own Stream tab.
- Backup file on the Stream tab: another phone opens it and takes the place of the phone that broke.
- The stream picture draws 30 times a second, to leave room for a phone that films at the same time.
- A failed connection now tells to close ErgData and other tabs, since the PM5 takes one connection.
- `TURN` in `src/app.js` is the place for a relay service, if a network blocks direct connections. None is used now.

## v0.6.0
- Charity: an athlete can have a team or gym (tap the name); the coach's phone keeps who has earned how many pieces, by athlete or by team.

## v0.5.0
- Colour view on the rider's phone: the screen fills up on the way to the goal in the colour of the effort (easy, steady, hard, max). The limit is set per athlete in Setup. "Everyone" shows the leaderboard.
- Big screen: race lanes with watts and calories per hour, tried with 19 simulated ergs.
- Charity stream: food towers per rider, now and then, always or off. Three more foods.

## v0.4.0
- Calories per hour from the monitor: live screen, leaderboard, results, CSV and stream.
- Charity: turning the goal on sets a free ride on every erg; the live screen shows what is left of the shared goal, and an erg gets ready again when a rider gets off.
- Charity stream: one button runs it with made-up riders; nothing is saved.

## v0.3.0
- Charity stream: every calorie on every erg turns into food. The coach sets the target in calories or kilos, the food and pieces eaten; `?stream=CODE` is a transparent picture for PRISM Live or OBS.
- The food falls, bounces, rolls and settles. After a crash the coach can type in what was already done.

## v0.2.0
- Athletes: several names per phone, tap who is on the erg; the coach can change a name from the WOD Code tab.
- Same navigation as the other Grind apps: apps menu, gear, tab icons, running-workout pill.
- Same update notice: release notes, Later hides it until the next version, What's new after an update.
- Install button when Chrome offers it.

## v0.1.0
- First version: PM5 connection, live leaderboard, workouts sent by the coach, shared countdown, WOD Code rooms, results with charts, history, best results, CSV and TCX. English and Finnish.
- Checked with a simulated PM5 and recorded workouts. Not yet tried on a real machine.
