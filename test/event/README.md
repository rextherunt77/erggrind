# A charity event where things go wrong

Five gyms, four ergs in each, a coach's phone per gym and the stream picture: 26 phones and 20 monitors on one computer. After every trouble the riders stop,
and the calories must be the same everywhere: on the monitors, the riders' phones, each coach's total, all screens of the event and the stream picture.

    npm i -g playwright && npx playwright install chromium     # once
    NODE_PATH=$(npm root -g) node test/event/run.js            # about 10 minutes, needs 4 processor cores and 8 GB of memory

- `--list` shows the troubles, `--only two-tabs,backup` runs some of them, `--seed 7` picks other riders and moments
- `--gyms 2 --ergs 20` changes the size, `--json file` saves the result, `--shots folder` saves pictures of the stream and a coach's phone

It tests the built `index.html`, so run `python3 tools/build.py` first. After a failed round the next one starts with a new event.

Real: the whole app, one browser per phone with its own memory, and the Bluetooth code down to the bytes.
Pretended: the monitors (`src/sim.js`), the Bluetooth radio, and the network between the phones (`?net=local` through the hub in `world.js`).
So this shows that the counting is right when messages and connections fail in these ways. It says nothing about whether real phones find each other in a gym's
network, how far Bluetooth reaches, or how Android treats a page in the background. The lost, doubled and mixed-up messages are harsher than WebRTC, which keeps the order.

| File | |
| --- | --- |
| `run.js` | sets the event up, runs the rounds, checks and reports |
| `troubles.js` | what goes wrong, one entry per round |
| `world.js` | the monitors and the network |
| `phone.js` | replaces Bluetooth, the network and the clock inside each page |
