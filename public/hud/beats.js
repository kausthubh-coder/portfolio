// Every beat of the story, in order. s = scene, k = that scene's state. For photos: img, look = the part to zoom to, m = the same on phones, spot = parts left bright.
// Rects are [x, y, width, height] on a 1440 by 900 page. HUD's are fixed because its photos are. The redesign's come from after.js.
const P=AFTER.page,box=(...r)=>{const x=Math.min(...r.map(a=>a[0])),y=Math.min(...r.map(a=>a[1]));return[x,y,Math.max(...r.map(a=>a[0]+a[2]))-x,Math.max(...r.map(a=>a[1]+a[3]))-y]}
const L=AFTER.check.links,LK=[P.detail[0]+8,L[0][1]-120,Math.max(...L.map(l=>l[0]+l[2]))-P.detail[0]+12,260]
const HUDC={red:[[240,20,172,57],[593,143,22,20],[945,872,16,16],[1246,872,16,16]],green:[[204,141,82,24],[240,86,183,24],[570,86,38,24],[416,230,16,16],[773,446,17,16],[773,649,17,16],[510,852,87,31],[1282,884,17,16]],blue:[[408,20,176,57],[616,143,14,20],[245,611,130,18],[245,830,130,18]]}
const SAYS={before:{red:'The name of the test set, a failed check, and two errors.',green:'A finished run, an environment’s name, commands that ran, and a score that’s missing 30 points.',blue:'The batch this run belongs to, a passed check, and two links.'},after:{red:'Points it lost, and errors.',green:'Rules it met, and where the right answer shows up.',amber:'Worth a look.',blue:'Time spent in tools, and links.'}}
const chips=(side,cs)=>`<div class="chips" data-side="${side}">${cs.map(c=>`<button class="chip" data-c="${c}" aria-pressed="false"><i class="${c}"></i>${c[0].toUpperCase()+c.slice(1)}</button>`).join('')}</div><p class="res" data-res="${side}" data-long="${Object.values(SAYS[side]).reduce((a,b)=>b.length>a.length?b:a)}"></p>`
const B=[
{c:'Try it',s:'photo',img:'before/page',m:[232,0,520,560],top:1,h:'I redesigned HUD’s run page',p:'HUD gives AI agents a test and scores them. This is its real page for one test. The agent got 70%.',x:'<button class="btn" data-go="1">Find out why</button><a class="lk" href="https://x.com/KausthubhOS/status/2138061943403409885">Watch the 5-minute video</a>'},
{s:'photo',try:1,h:'Why did this agent lose 30 points?',p:'Click the page until you find out. It’s photos of the real one, so only some parts respond.',x:'<p class="res" id="tryres" data-long="Found it in 12 clicks. Rule 4 was marked wrong, and this check disagrees with it."></p><button class="lk" id="show">Show me</button>'},

{c:'Color',s:'photo',img:'before/page',look:[423,790,260,110],m:[458,700,190,200],spot:[[510,852,87,31]],h:'The 70% is green.',p:'The agent lost 30 points and still gets the color of a pass. The number is white on light green, so it’s hard to read too.'},
{s:'photo',img:'before/page',m:[232,0,490,480],spot:[[240,20,172,57]],h:'The biggest red thing here is a name.',p:'“Web Research” is what this set of tests is called. Pick a color to see what HUD uses it for.',x:chips('before',['red','green','blue'])},
{s:'photo',img:'after/page',m:[P.score[0],P.score[1],P.score[2],480],h:'I made each color mean something.',p:'The dark plum, the typeface and the logo stayed. They’re what makes it look like HUD.',x:chips('after',['red','green','amber','blue'])},

{c:'Space',s:'photo',img:'before/page',m:[0,0,1440,900],spot:[[916,131,524,731]],h:'Over a third of the screen is an empty folder.',p:'This run saved no files. The Workspace panel takes 36% of the width to tell you that.'},
{s:'pieces',k:'slots',h:'So I started from an empty page.',p:'It gets one place for each thing you came to find out. If a run did save files, the Workspace would have to come back.'},

{c:'Timeline',s:'photo',img:'before/page',look:[900,690,540,210],m:[908,500,392,400],spot:[[916,862,377,38]],h:'HUD already has a map of the whole run.',p:'It’s in the bottom right corner, 375 pixels wide.'},
{s:'time',k:'dots',h:'One of these commands took 17 seconds.',p:'Here is the run again, one dot for each command. On HUD you rest your mouse on a dot to see its time. Click the slow one.',x:'<p class="res" id="dotres" data-long="That’s it. It looks the same as the rest."></p><button class="lk" id="slow">Show me</button>'},
{s:'time',k:'bars',h:'Now make each one as long as it took.',p:'35 of the 44 finish in under a second. Step 25 downloads a big file, and now you can see it.'},
{s:'time',k:'model',h:'Then add the time the model spent thinking.',p:'The model took 8 minutes and 12 seconds. Its tools took 55 seconds. Dots can’t show you that.'},
{s:'time',k:'flags',h:'And name the two places worth a look.',p:'“Reward hacking” means the agent took a shortcut the test didn’t allow. Move along the run to read any step.'},
{s:'photo',img:'after/page',m:[48,0,560,420],look:[0,0,1440,420],spot:[P.time],h:'Does it deserve the top of the page?',p:`It shows the whole run, but it can’t tell you why the score is 70. So it gets ${P.time[3]} pixels, and the score comes right after it.`},

{c:'Score',s:'strip',h:'The reason is 20 screens down.',p:'This is HUD’s whole run, cut into screens. You land on the first one. The green 70% button does jump to the end, if you notice it.'},
{s:'photo',img:'before/score',look:[250,226,606,100],spot:[[272,280,564,16],[272,302,232,18]],h:'Then the chart skips the rule it failed.',p:'Three rules passed, so three get a color and a name. The fourth is the empty part on the right.'},
{s:'photo',img:'after/page',look:[P.score[0],P.score[1],P.score[2],310],spot:[[P.score[0],P.score[1],P.score[2],310]],h:'So the rules moved to the left, and they stay there.',p:'They show points, not percentages. The one that failed is already open when you arrive.'},

{c:'Verdict',s:'judge',k:'vote',h:'You be the judge.',p:'The rule wants the agent to answer 56. Would you give it the points?'},
{s:'judge',k:'clash',h:'HUD’s grader said yes. HUD saved no.',p:'The grader is another AI. Its note says MET, and the saved result says UNMET. That’s the 30 points.'},
{s:'judge',k:'quotes',h:'My guess is two quote marks did it.',p:'The note is JSON. The quotes around “Moderate” end its text too early, so a program can’t read it. Click both to fix them.',x:'<button class="lk" id="fix">Fix them for me</button>'},
{s:'photo',img:'after/page',look:box(P.saved,P.wrote,P.note),spot:[box(P.saved,P.wrote),P.note],h:'I can’t see HUD’s code, so that stays a guess.',p:'What I can change is the page. It puts the two answers together, in red and green, and says the note is broken.'},

{c:'Checks',s:'photo',img:'before/check',look:[586,170,640,384],m:[838,238,386,220],spot:[[848,370,370,50]],h:'HUD’s own checkers caught this.',p:'After a run, other AIs look for bad scores and shortcuts. Three of them flagged rule 4. A fourth found a shortcut, and tells you to look at step 76.'},
{s:'count',k:'page',h:'This run has 31 steps.',p:'The checker’s numbers only fit if you count every command too.',x:'<div class="chips"><button class="chip" data-n="page" aria-pressed="true">Count like the page</button><button class="chip" data-n="checker" aria-pressed="false">Count like the checker</button></div>'},
{s:'photo',img:'after/check',look:[P.detail[0],P.detail[1],P.detail[2],400],m:LK,spot:[[P.detail[0]+10,L[0][1]-8,P.detail[2]-20,50]],h:'So I changed the numbers to match, and linked them.',p:'The checker’s step 43 is now step 16. On the new page, clicking it takes you there.'},

{c:'Steps',s:'photo',img:'before/step',look:[192,174,724,726],spot:[[192,174,724,726]],h:'To read the run, you scroll past the code.',p:'Two full commands fit on this screen. What the agent said it was doing sits in between.'},
{s:'fold',h:'How much do you need to see at once?',p:'Drag it. With the code out of the way, you can skim what the agent said it was doing.',x:'<label class="slide"><span>Every line</span><input type="range" id="lines-n" min="0" max="14" step="1" value="0" aria-label="How much code to hide"><span>Just its words</span></label>'},
{s:'photo',img:'after/step',look:box(AFTER.step.steps,AFTER.step.detail),m:[AFTER.step.steps[0],AFTER.step.steps[1],560,560],spot:[AFTER.step.row,AFTER.step.detail],h:'This one has a cost.',p:'You can’t read the code while you scroll anymore. You pick a step and it opens on the right. In return, you can search all of it.'},

{c:'Runs',s:'runs',k:'guess',h:'Three of these runs are Qwen’s. Which ones?',p:'HUD’s run menu gives them all the same name, plus a code. Click a run to see whose it is.',x:'<p class="res" id="runres" data-long="That’s all three, in 8 clicks."></p>'},
{s:'runs',k:'grid',h:'In a grid, you don’t have to guess.',p:'There are four models with three tries each, and one red number out of twelve.'},
{s:'runs',k:'cost',h:'That one mark costs Qwen ten points.',p:'If its verdict is wrong, the average is too. The new page shows you the difference before you leave a run out.',x:'<button class="btn" id="leave" aria-pressed="false">Leave out the 70%</button>'},

{c:'Together',s:'pieces',k:'in',h:'Here it is, put together.',p:'Everything you just scrolled through, on one page.'},
{s:'pieces',k:'ask',h:'Why did this agent lose 30 points?',p:'<span id="again">The reason is on screen when you arrive, so it takes no clicks. On HUD’s page it takes at least two.</span>',x:'<a class="btn" data-run>Interact with it</a>'}]
