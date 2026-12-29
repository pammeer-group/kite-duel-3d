# How it works
1. Each frame reads input and moves both kites.
2. `crosses()` checks which side of each string the other string's ends are on. If both pairs are on opposite sides, the strings cross.
3. While crossed, both strings lose health. Pulling deals more damage but slows your kite.
4. The rival hunts your string, retreats when weak, and pulls in bursts set by difficulty.
5. Crossing uses straight lines; the sag is visual only.
