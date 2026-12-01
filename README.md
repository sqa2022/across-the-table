# Across the table

A six-position listening station mixes an unchanged voice with a changing restaurant bed. The dial controls the background level while both stems keep their place. You can compare the voice on its own and return to the mix without starting over.

[Listen in the browser](https://sqa2022.github.io/across-the-table/)

The six room levels come from Table 2 of Gregory Scott's 2018 restaurant study, where the means cover all qualifying restaurants in each neighbourhood, using sound measurements gathered from 2015 to 2017. The sample sets the Upper West Side, 75.1 dBA, as its reference. At the East Village value of 78.3 dBA, the same background has a 3.2 dB digital gain increase. The file `mix.mjs` stores the labels, means and venue counts so an exhibit can supply its own data.

The two included WAV stems are original test material. One contains an eSpeak NG rendering of the transcript. The other contains a synthesized wordless dining-room bed with glass and cutlery transients. The device volume and headphones determine the playback sound pressure. The exhibit interview, restaurant recordings, physical rotary controller and on-site calibration would be separate production inputs.

### Listening and controls

Start playback, then use the plus/minus buttons or choose a neighbourhood. Drag the dial up or to the right to increase its position, and down or to the left to decrease it. A focused dial accepts left/right or up/down arrow keys from a keyboard or a rotary encoder configured as a USB keyboard. Home and End select the endpoints. Gain changes use an 85 ms ramp. The voice solo switch changes only the ambient channel. Pausing suspends both tracks together.

```sh
node --test mix.test.mjs
python -m http.server 8000
```

Open `http://localhost:8000/` for a local audition. The tests include the published values, every sample in six possible digital mixes, ramp continuity on a quick change of direction, voice invariance and the two playback start times.

[Source data, Table 2, p. 73](https://www.scirp.org/pdf/JSS_2018080915301967.pdf#page=10)
