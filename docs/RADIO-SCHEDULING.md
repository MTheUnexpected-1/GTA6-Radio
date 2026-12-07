# GTA VI Radio scheduling reference

Archived user-provided text from GTA VI Explorer (https://six.mics.dev/radio/schedule). Original attribution and interpretive caveats retained below. This is a reference, not a claim of exact implementation.

Home
/
Radio
/
Playlists, DJs & ads
GTA VI · From the game's radio config

Radio: playlists, DJs & ads
What each of the 23 stations on the radio wheel has to play, as stored in the game's audio config: the in-game playlists (695 song entries across the stations, 74 of them in unlockable lists), day and night lists, 3,292 recorded DJ lines by kind, the ads and station idents, and each station's rule table for what can follow what (ad breaks, idents, news, DJ talk). Also the hidden radios at venues, the 5 podcasts with their 20 episode titles, and the game's timing settings. Text only: nothing here plays.

How it decides
How each station runs
Stations
Hidden radios & venues
Podcasts
Radio player
Station pages

Find a song or artist on this page
e.g. Korn, Celia Cruz, In The End

How the radio decides what plays
The play order is not stored in the files. The game picks the next song, DJ line, ad or ident while you play. What the files hold is the material each station can draw from, a few probabilities, and weight curves that keep ads and idents from coming too often. So the playlists below are sets, listed A–Z by us, not a running order. What is stored is each station's rule table: see How each station runs.

DJ talk
Setting	Chance	Game name
The DJ talks over a song's start or end	85%	Radio.DjSpeech.PlayProbability
When there is a line made for that song, it is used	70%	Radio.DjSpeech.TrackSpecificIntroOutroPlayProbability
A time-of-day line is used in its window	80%	Radio.DjSpeech.TimeOfDayPlayProbability
A weather line is used	80%	Radio.DjSpeech.WeatherPlayProbability
Time-of-day lines are tied to these windows (game hours):

Morning	05:00–09:00
Afternoon	12:00–14:00
Evening	19:00–21:00
Night	21:00–03:00
Ads and idents
On almost every music station an ad cannot follow another ad for 8 minutes; after that it gets more likely until it reaches full weight at about 13 minutes (Kaleidoscope FM: 4.4 and 8.3 minutes). Idents (station jingles) wait at least 5 minutes, and the talk segments on Back Country Radio and V-Rock 30 minutes. These minutes are our reading of the weight curves (points read as seconds and weight).

Most stations also have a number tied to their song list that looks like a repeat window, for example 64 for Flash FM's 73 songs: probably “don't replay one of the last 64” (our guess).

News
15 stations have news breaks in their rotation. The news pools hold 46 and 84 clips (52 and 124 minutes); the clips have no titles in the data.

Other settings
Setting	Value	Game name
Mission news stories unlocked at once (max)	2	Radio.MaxNumUnlockedMissionNewsStories
News history size (unchecked items)	3	Radio.MaxUncheckedNewsHistorySize
Max time, in seconds, a station is caught up after you were away	600	Radio.Station.MaxTimeSincePhysicalToProcessSkipsSec
Radio fade-out for a phone call, seconds	2	Radio.MobileCall.FadeOutTimeSec
How each station runs
What the files do store is a rule table per station. When an item ends, the table lists what may come next and gives each candidate a weight from its conditions: a fixed number, how many of the same kind just played in a row, how long since that kind last played, and (on 4 stations) the hour of the day. The game then picks one at random by weight; that last step happens in the game's code, which we can't read. The numbers below are the game's; the plain-English wording and the minutes read off the curves are ours (*). How the weights combine (multiplied, then drawn) is the reading of the GTA VI Radio Simulator project, whose format notes led us here.

Ad breaks
A break is a fixed run of ads, set by “ads in a row” step tables: 16 stations play 2 ads and then an ident; Flash FM plays 3, then its own “ident after the ads” and a short sting before the music; Symphony FM plays a single ad. Vice City FM opens each break with an “ident into the ads”. For example Flash FM: another ad ×4 after 1 or 2 ads, ×0 after 3. Break lengths in minutes are our arithmetic* (ads per break × the station's median ad length), shown in each station's details.

By the clock
Some rows only get weight at certain hours. They are curves over 0–24, which we read as the game hour*:

Circoloco Records Radio: song only 06:00–21:00; night song only 21:00–06:00; ad only 06:00–21:00; DJ banter only 06:00–20:00; ident only 06:00–21:00; ident (second set) only 21:00–06:00
Emotion 98.3: talk segment only 06:00–21:00; night talk segment only 21:01–06:00
Honey FM: song only 06:00–20:00; night song only 20:00–06:00; ad only 06:00–20:00; DJ banter only 06:00–20:00; ident only 06:00–20:00; night show intro only 19:31–06:00; unnamed list 0x35224942 only 06:00–20:00; night talk segment only 20:00–06:00
Vice City Rap Radio: unnamed list 0x20e2bcb0 only 07:00–11:00
DJ talk
At each song's start and end the DJ may talk. Each station has an intro list and an outro list of line types, each with its own conditions: no talk right after a talk segment or banter, no generic outro right before the ads or news (the “link into the next item” type has no such block), and the generic intro is switched off when the song has its own line*. Time-of-day lines get no weight for 8:20 after the last one and reach full weight at 20:00; weather lines wait 11:40. Each station also has a talk setting: 0.5 on most; Back Country Radio, Emotion 98.3, Gloriana Blues Radio, Leonida Jazz Radio, Vice City FM have two equal-weight settings, 1 and 2; Kaleidoscope FM, Symphony FM have none (the simulator reads the value as the chance the DJ speaks at all*). The DJ lines themselves have no subtitles in the game's text tables, so we can count them but not quote them.

Station	Ad break	Ads wait*	Idents wait*	DJ talk	Time-of-day lines (M/A/E)	Weather lines (good/bad)
Afrobank FM *	2 ads, then ident	8:00 → 13:20	5:00	0.5	8 / 5 / 7	10 / 8
Back Country Radio	2 ads, then ident	8:00 → 13:20	5:00	1/2	5 / 4 / 3	5 / 3
The Chamber 106.6	2 ads, then ident	8:00 → 13:20	5:00	0.5	7 / 6 / 8	9 / 6
Circoloco Records Radio	2 ads, then ident or ident (second set)	8:00 → 13:20	5:00	0.5	12 / 10 / 5	12 / 9
Cocoteo FM	2 ads, then ident	8:00 → 13:20	5:00	0.5	7 / 7 / 7	7 / 7
Dirty South Classics	2 ads, then ident	8:00 → 13:20	5:00	0.5	6 / 3 / 6	11 / 6
Emotion 98.3	2 ads, then ident	8:00 → 13:20	5:00	1/2	7 / 7 / 7	8 / 6
Flash FM	3 ads, then ident after the ads + unnamed list 0x56f6ab6f	8:00 → 13:20	5:00	0.5	10 / 7 / 9	10 / 10
Gloriana Blues Radio	2 ads, then ident	8:00 → 13:20	5:00	1/2	0 / 0 / 0	0 / 0
Honey FM	2 ads, then ident	8:00 → 13:20	5:00	0.5	10 / 7 / 7	14 / 10
Kaleidoscope FM	2 ads, then ident	4:27 → 8:20	5:00	—	6 / 6 / 5	3 / 4
Leonida Jazz Radio	2 ads, then ident	8:00 → 13:20	5:00	1/2	5 / 5 / 5	10 / 5
Radio La Ola	2 ads, then ident	8:00 → 13:20	5:00	0.5	5 / 7 / 8	6 / 6
Radio On-U	—	—	—	—	—	—
Stockyard FM	2 ads, then ident	8:00 → 13:20	5:00	0.5	5 / 4 / 6	5 / 5
Symphony FM	1 ad, then song or DJ banter or DJ story banter	8:00 → 13:20	5:00	—	5 / 5 / 5	10 / 5
The Vault Radio	—	—	—	—	—	—
The Wipe Talk Radio	—	—	—	—	—	—
Vice City Rap Radio	2 ads, then ident	8:00 → 13:20	5:00	0.5	5 / 5 / 5	10 / 5
Vice City FM	ident into the ads, then 2 ads, then ident	8:00 → 13:20	5:00	1/2	5 / 5 / 5	10 / 6
V-Rock	2 ads, then ident	8:00 → 13:20	5:00	0.5	6 / 6 / 5	10 / 7
WKTT Talk Radio	—	—	—	—	—	—
Worldwide FM	—	—	—	—	—	—
Wait times: no weight for the first time shown, full weight at the second (read off the curves*). DJ talk: the station's talk setting (two values = two settings of equal weight). Line counts are recorded takes from the speech table. — = not set on that station. On narrow screens only the first three columns show; every number is also in the station's details below.

1Afrobank FM * 19 rule rows · 2-ad breaks
2Back Country Radio 21 rule rows · 2-ad breaks
3The Chamber 106.6 19 rule rows · 2-ad breaks
4Circoloco Records Radio 22 rule rows · 2-ad breaks
5Cocoteo FM 19 rule rows · 2-ad breaks
6Dirty South Classics 22 rule rows · 2-ad breaks
7Emotion 98.3 19 rule rows · 2-ad breaks
8Flash FM 23 rule rows · 3-ad breaks
9Gloriana Blues Radio 19 rule rows · 2-ad breaks
10Honey FM 23 rule rows · 2-ad breaks
11Kaleidoscope FM 26 rule rows · 2-ad breaks
12Leonida Jazz Radio 24 rule rows · 2-ad breaks
13Radio La Ola 19 rule rows · 2-ad breaks
14Radio On-U 6 rule rows
15Stockyard FM 19 rule rows · 2-ad breaks
16Symphony FM 20 rule rows · 1-ad breaks
17The Vault Radio 6 rule rows
18The Wipe Talk Radio 101 rule rows
19Vice City Rap Radio 22 rule rows · 2-ad breaks
20Vice City FM 20 rule rows · 2-ad breaks
21V-Rock 22 rule rows · 2-ad breaks
22WKTT Talk Radio 38 rule rows
23Worldwide FM 6 rule rows
“A condition we can't read yet” marks condition classes whose layout we haven't decoded (for example 0x26 on news and 0xc5 on the stations with two talk settings). [group: …] is class 0x05: we don't know yet how its parts combine. “The song has its own line” is the simulator's reading of classes 0x34/0x35*. List names such as identfromads or dj_banter are exact: the simulator listed the spellings and we kept only those whose hash matches the game's.

Stations on the wheel (23)
In wheel order. Songs are the station's main list; “+n” are songs in lists flagged unlockable (our reading of a list flag: it matches the stations that have a separate DJ voice for unlockable songs). DJ lines are recorded takes. Open a station for its full playlist, DJ line counts by kind, clip lists and spacing rules.

Slot	Station	Songs	Night	DJ lines	Ads	Idents
1	Afrobank FM*	31		146	39	32
2	Back Country Radio	24		135	47	32
3	The Chamber 106.6	21 +1		163	29	19
4	Circoloco Records Radio	27	27	167	46	34
5	Cocoteo FM	28 +2		144	73	36
6	Dirty South Classics	39		298	67	34
7	Emotion 98.3	34 +1		170	42	23
8	Flash FM	73 +10		287	70	33
9	Gloriana Blues Radio	23		58	23	47
10	Honey FM	36	19 +1	224	70	50
11	Kaleidoscope FM	18		122	22	25
12	Leonida Jazz Radio	25		253	22	20
13	Radio La Ola	25		154	35	30
14	Radio On-U	1 mix				
15	Stockyard FM	34 +3		155	53	27
16	Symphony FM	14 +2		110	25	16
17	The Vault Radio	1 mix				
18	The Wipe Talk Radio	talk				
19	Vice City Rap Radio	46 +36		271	55	29
20	Vice City FM	69 +3		192	62	34
21	V-Rock	54 +16		174	55	23
22	WKTT Talk Radio	talk				
23	Worldwide FM	1 mix				
* name is our guess. Titles come from the site's song list (Rockstar's credits); a “Game text” tag means the title is from the game's own text and the site has none yet. “Site lists it under …” marks songs the credits file under another station.

1Afrobank FM 31 songs · 146 DJ lines · 39 ads
2Back Country Radio 24 songs · 135 DJ lines · 47 ads
3The Chamber 106.6 21 songs · 1 unlockable · 163 DJ lines · 29 ads
4Circoloco Records Radio 27 songs · 27 at night · 167 DJ lines · 46 ads
5Cocoteo FM 28 songs · 2 unlockable · 144 DJ lines · 73 ads
6Dirty South Classics 39 songs · 298 DJ lines · 67 ads
7Emotion 98.3 34 songs · 1 unlockable · 170 DJ lines · 42 ads
8Flash FM 73 songs · 10 unlockable · 287 DJ lines · 70 ads
9Gloriana Blues Radio 23 songs · 58 DJ lines · 23 ads
10Honey FM 36 songs · 19 at night · 224 DJ lines · 70 ads
11Kaleidoscope FM 18 songs · 122 DJ lines · 22 ads
12Leonida Jazz Radio 25 songs · 253 DJ lines · 22 ads
13Radio La Ola 25 songs · 154 DJ lines · 35 ads
14Radio On-U one long mix
15Stockyard FM 34 songs · 3 unlockable · 155 DJ lines · 53 ads
16Symphony FM 14 songs · 2 unlockable · 110 DJ lines · 25 ads
17The Vault Radio one long mix
18The Wipe Talk Radio talk station
19Vice City Rap Radio 46 songs · 36 unlockable · 271 DJ lines · 55 ads
20Vice City FM 69 songs · 3 unlockable · 192 DJ lines · 62 ads
21V-Rock 54 songs · 16 unlockable · 174 DJ lines · 55 ads
22WKTT Talk Radio talk station
23Worldwide FM one long mix
Hidden radios & venues
Station records that are not on the wheel. 18 of them are named after a place or a kind of background music; they play in that venue or interior. The labels below are ours, made from the internal names.

Cellerica 1 track
Delights (cabaret club) 33 tracks
Dungeon club (clb_evi) 1 track
Hotel lobby 2 tracks
Jukebox no tracks
Kolt & Associates gang hideout 23 tracks
Minigolf course 7 tracks
Minigolf course, Wild West hole 1 track
Muzak: backbeat 6 tracks
Muzak: country 9 tracks
Muzak: Latin classic 8 tracks
Muzak: Latin modern 5 tracks
Muzak: soft rock 7 tracks
Rusty Anchor 52 tracks
The Sniper of La Perle (mixtape) 22 tracks
The Vault club no tracks
Thrillbilly Mud Club Radio 20 tracks
VYB club no tracks
Extra packs of wheel stations (18)
Each hidden_radio_<station> record holds the songs of a wheel station again. What they are for is not in the data (perhaps in-world radios in buildings and vehicles, our guess).

Record	Station	Songs	Compared with the wheel list
hidden_radio_back_country	Back Country Radio	24	same songs as the wheel station
hidden_radio_circoloco	Circoloco Records Radio	27	same songs as the wheel station
hidden_radio_cocoteo_fm	Cocoteo FM	30	same songs as the wheel station
hidden_radio_dirty_south_classics	Dirty South Classics	39	same songs as the wheel station
hidden_radio_emotion	Emotion 98.3	35	same songs as the wheel station
hidden_radio_flash_fm	Flash FM	83	same songs as the wheel station
hidden_radio_honey_fm	Honey FM	36	36 of the wheel station's 56
hidden_radio_kaleidoscope_fm	Kaleidoscope FM	18	same songs as the wheel station
hidden_radio_leonida_jazz_radio	Leonida Jazz Radio	36	same songs as the wheel station
hidden_radio_la_ola	Radio La Ola	25	same songs as the wheel station
hidden_radio_on_u	Radio On-U	16	0 shared with the wheel list, 16 only here
hidden_radio_stockyard_fm	Stockyard FM	37	same songs as the wheel station
hidden_radio_symphony_fm	Symphony FM	16	same songs as the wheel station
hidden_radio_the_chamber	The Chamber 106.6	22	same songs as the wheel station
hidden_radio_v_rock	V-Rock	70	same songs as the wheel station
hidden_radio_vice_city_fm	Vice City FM	71	71 of the wheel station's 72
hidden_radio_vcrr	Vice City Rap Radio	82	80 shared with the wheel list, 2 only here
hidden_radio_wwfm	Worldwide FM	40	0 shared with the wheel list, 40 only here
Radio On-U: the 16 songs only in hidden_radio_on_u
Worldwide FM: the 40 songs only in hidden_radio_wwfm
Unnamed lists (84)
84 more station records have only a hash for a name, with 1,504 track entries in all. Most are probably venue or interior radios. The ones with tracks:

Show the unnamed lists
Podcasts (5 shows, 20 episodes)
Episode titles are the game's own text. Each episode's sound bank carries a TRACKID marker with its text id, which ties titles to recordings: 18 of 20 episodes are matched this way. The other 2 (marked *) have no marker and get the two titles left over in their show.

Fuck, Marry, Murder
6 episodes · 66 min in all

Eddie Low * 11:06
Russo Assassination 12:15
Fatal Incursion 10:40
Brenda Strokes * 10:23
Bohan Beach Killer 10:42
Crime Couples 10:31
The Safe Trap
3 episodes · 35 min in all

Episode #021 - Countdown to Lockdown 8:48
Episode #022 - The Alchemist 14:24
Episode #023 - Too Late Now 12:01
Drunk Kings
5 episodes · 40 min in all

Episode #403 - The Real Dimez 11:44
Episode #404 - DWNPLY 10:09
Episode #405 - Wax 6:58
Episode #402 - Family 5:33
Episode #406 - Stevie J 5:47
Final Act
4 episodes · 51 min in all

I Was In a Titty Bar 13:18
Juggling with Dog Turds 10:53
Sucked Into a Girl-Pool 12:38
Meltdown 14:10
Vice City True Stories
2 episodes · 24 min in all

Episode #047 - Camila Fuentes 14:06
Episode #048 - The Last Frontier 10:12
Source
Station lists, songs in each list, lengths, DJ line counts, clip counts, tunables, weight curves and podcast episode titles come from the audio config and text of GTA VI (version 1.0.2.1, Xbox Series). No audio was read or decoded; for the podcasts only the TRACKID marker tags in the sound-bank headers were read. Song titles are the site's (from Rockstar's credits) or, where marked, the game's own text. Ours: the A–Z order, the unlockable reading, the spacing minutes, the repeat-window reading, the AfroBank FM name, the two podcast episodes placed by elimination, the wording of the station rules and the minutes and hours read off their curves, the venue labels and the guesses for unnamed categories.

Credit: the station rule tables, the curve layout, the talk setting, the podcast markers and the spellings of 12 list names (checked by us against the game's hashes) were found with the help of the format notes in GTA VI Radio Simulator by CherryXIV (MIT licence). The decoding on this page is our own code reading the game files.

Song details, hosts and credits are on each station page; every song A–Z is on the soundtrack page.

Spotted a mistake? Tell us on Discord.

mic.
GTA VI Explorer is a fan site made by Mic Scripts. It is not affiliated with or endorsed by Rockstar Games or Take-Two Interactive. Grand Theft Auto, GTA VI and their names, logos and images belong to Rockstar Games; pictures marked "Rockstar Games" are theirs.