# Thou Shalt Defend • field manual

Open the built `Defend.html` in a WebGL 2 browser, or use the hosted game. On a phone, turn sideways. Tap **Begin campaign → The Order → To battle**. A muted device or a browser awaiting your first tap may start silently.

## The Unpaid Tithe

Defend the left gate. Five numbered lanes have seven buildable columns; the strip at the right is for arrivals. The red marks show where to expect trouble. You have three lives. Every ordinary breach costs one; a boss takes all three. Clear the last wave with a life left to win. Each surviving life earns a star.

Try this first: put Bonk in lane 2 a couple of tiles back from the right, Font near the left end of lane 5, and Tithe in lane 3. Start the wave. Bonk blocks and strikes with his book. Font fires down its lane. Tithe earns Faith but can't attack. Put a shooter behind Bonk next, then cover the empty lanes as attackers appear. Open Details before spending to check a card's range, cost, job and timing. During a wave the panel pauses play.

- **Invest.** Each fight starts with 140. The oldest surviving collector pays 16 per cycle; each extra pays 4. When the oldest disappears the next takes over. The well also supplies income, more slowly at night. Kills pay currency and charge your power.
- **Issue orders.** Open the purse, select a lane, then choose Rally or Guard. One free order per wave lasts ten seconds. Rally increases strike damage. Guard slows the attackers and reduces their blows. Check the arrival forecast before choosing.
- **Cast at 100%.** Judgement damages the whole attacking force. Briar storm also slows it. Peer review pushes it back. Wait for a crowded field; a cast needs an enemy.
- **Promote.** Beginning in chapter 2, tap an occupied tile to see its upgrade and again to confirm. Pay the original cost, refill increased health and get a faster, stronger defender with new 3D equipment. Collectors earn more often. Rank 2 is the cap. Upgrades are for this battle only. Sell refunds half the base cost rounded down, or the base cost at Rank 2.

## Campaigns

The Order spends Faith; The Grove spends Offerings. Finish all eight chapters with either to unlock Free Cities and spend Evidence. Each campaign starts with a shooter, collector and blocker, then opens slowing, healing, splash, piercing and multi-lane roles. The guide shows requirements even for locked cards. Day and night alternate. Chapter 8 is Last Rites. The game keeps the best stars for each chapter, including on replay. Easy uses the original pressure, Normal is the default, Hard increases it. Difficulty does not split saves. Change it before a fight. The speed button changes the clock, not difficulty.

## Controls

Tap or click a card then a tile, or drag a card to the field. Release outside the buildable area to cancel. Select Sell then an occupied tile. Use the lens for close view. The pause screen includes restart, leave and sound controls. Tap the victory flourish to skip it. Announcements are on the title screen.

| Keys | Action |
| --- | --- |
| H or ? · Esc | Field manual · back, close, pause or skip |
| Tab / Shift+Tab · Enter | Focus controls · activate focused control or primary menu action |
| C · N · G | Campaigns or chapters · announcements · guide (Guard in Orders) |
| 1–3 · [ / ] · ← / → | Choose faction or guide volume · change difficulty · turn pages |
| 1–8 · arrows or WASD | Select card · move cursor; S starts the first wave before battle, then moves down |
| Enter / Space | Act on the tile. Enter may start when there is no tile action. Space never starts the wave. |
| U twice · X or Backspace | Quote and confirm upgrade · select Sell |
| O, 1–5, R or G · Q | Open Orders, choose lane, issue Rally or Guard · cast |
| F · Z · I · P | 1×/2× · close view · Details · pause |
| R · L | Restart from pause or replay from results · leave from pause |
| M · V | Mute · volume, including separate Master/Music/Effects and pause-when-away preference |

## Saves and recovery

Continue returns to chapter selection, not a frozen battle. Browser storage belongs to one origin and profile, not to the repository, device account or game server. Clearing site data, private browsing, moving an offline file or changing domains can lose access. The iPhone wrapper stores data separately. Leave the tab open until the result appears. Keep pause when away on if you don't want waves to advance while you switch tabs. Native backgrounding pauses regardless.

For the hosted edition, close other game tabs and choose **How to play → Transfer stars** on the title screen. This opens `progress.html` beside the game. Copy the three eight-digit lines into a private note. On a new site paste them there and choose Merge stars. Each digit is the best rating for that chapter, 0–3, in Order/Grove/Free Cities order. You can also reconstruct them manually from your old chapter map or memory. If you already have the raw `tsd.holywell.1` value from browser storage, paste that JSON instead. Do not paste browser exports, cookies or credentials. Merge only raises scores; it does not copy preferences or ongoing fights. The page doesn't contact a save service. If a previous site has disappeared, this page cannot read its data automatically.

## Build and troubleshoot

From a source checkout, run `npm ci --ignore-scripts` in the sibling Atelier directory, then `python3 build.py --engine` here. The portable ZIP already contains the engine bundle and Mobile models; use `python3 build.py` without `--engine` there. See the repository development guide for packaging, inspector, iOS and tests. If a download stalls, check the connection and retry. A blank field calls for a browser with hardware-accelerated WebGL 2 and gzip streams, not a fallback sprite pack. Use HTTPS or a loopback server for web exports; `index.html` needs its models folder. The separate standalone HTML does not.
