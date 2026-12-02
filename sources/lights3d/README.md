# 3D source: "Why does one loose bulb kill the whole string of Christmas lights?"

Built on sources/stopsign3d / manhole3d (billboard characters, labels) plus `lightString()` (bulbs on a wire curve with glow sprites), `house()`, `night()`.
Render like manhole3d: GL=swiftshader, 4 parallel time ranges, then mux with audio/mix.wav.

Facts: 50-light mini strings use 2.5 V bulbs in series (50 x 2.5 V = 120 V); each bulb has a shunt that keeps the string lit when a filament burns out; a loose or missing bulb breaks the circuit. Sources: HowStuffWorks "How Christmas Lights Work", Ace Hardware "How to Fix Broken Holiday Lights", iFixit "Christmas String Lights Not Working".
