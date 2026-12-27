import { chromium } from "playwright";
import assert from "node:assert/strict";
import { match } from "./match.ts";
for (let m = 0; m < 512; m++) {
  const slots = ["a", "b", "c"].map((time) => ({
    scope: "S",
    time,
    off: false,
  }));
  const rows = slots.map((_, i) => ({
    times: slots.filter((_, j) => m & (1 << (3 * i + j))).map((s) => s.time),
  }));
  const a = match(rows, slots).filter(Boolean);
  function best(i, free) {
    if (i === 3) return 0;
    return Math.max(
      best(i + 1, free),
      ...free
        .filter((s) => rows[i].times.includes(s.time))
        .map(
          (s) =>
            1 +
            best(
              i + 1,
              free.filter((t) => s !== t),
            ),
        ),
    );
  }
  assert.equal(a.length, best(0, slots));
  assert.equal(new Set(a).size, a.length);
}
const benches = ["A","B","C"].map(scope => ({scope,time:"14:00",off:scope==="B"}));
const shared = {skill:"trigger",times:["14:00"]};
const roster = [{...shared,name:"A",done:"A · 14:00"}, {...shared,name:"B"}, {...shared,name:"C"}];
assert.deepEqual(match(roster, benches), [undefined,benches[2],undefined]);
assert.deepEqual(match(roster, benches.slice(0,2)), [undefined,undefined,undefined]);
console.log("512 graphs and 2 reservation scenarios passed");
import { parse, infer } from "./intelligence.ts";
assert.deepEqual(parse("voltage at 2 or 3 pm").available, ["14:00", "15:00"]);
assert.deepEqual(parse("frequency tomorrow 4 pm").available, ["Day 2 · 16:00"]);
assert.deepEqual(parse("not at 4 pm").available, []);
assert.equal(parse("trigger and voltage").skill, "");
assert.equal(
  (
    await infer("other", {
      availability: async () => {
        throw Error();
      },
    })
  ).skill,
  "",
);
assert.equal(
  (
    await infer("other", {
      availability: async () => "available",
      create: async () => ({ prompt: async () => "99", destroy() {} }),
    })
  ).skill,
  "",
);
const b = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const p = await b.newPage();
  p.setDefaultTimeout(3000);
  p.on("dialog", (d) => d.accept());
  p.on("pageerror", console.error);
  await p.goto(new URL("LabEquity.html", import.meta.url).href);
  const click = (t) => p.getByText(t, { exact: true }).first().click();
  await p.waitForSelector("article");
  await click("How matching works");
  await p.getByText("Can someone swap?").waitFor();
  await click("Hide explanation");
  await click("Restore Scope 02");
  assert.match(await p.locator(".headlineGain").innerText(), /3\/3/);
  await click("Simulate fault on Scope 02");
  await click("Open practice queue ↓");
  const exported = p.waitForEvent("download");
  await click("Export record ↓");
  await exported;
  assert.match(
    await p.locator("article").first().innerText(),
    /Scope 01 · 15:00/,
  );
  await click("Restore");
  assert.equal(await p.getByText("Verify", { exact: true }).count(), 3);
  await click("Verify");
  await p.waitForSelector("text=Saved on this device");
  await p.reload();
  await p.waitForSelector("text=Undo");
  await click("Report fault");
  await click("Cancel slot");
  await p.setViewportSize({ width: 360, height: 800 });
  await click("+ Missed turn");
  await p.fill("[name=name]", "Test");
  await p.fill("[name=skill]", "Voltage");
  await p.check('[value="17:00"]');
  await click("Save");
  await click("+ Slot");
  await p.fill("[name=name]", "Scope X");
  await p.check('[value="17:00"]');
  await click("Save");
  await p.waitForSelector("text=Scope X · 17:00");
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  await click("Load demo");
  await click("Lab analytics");
  await p.locator(".studio .edge button").first().click();
  assert.match(await p.locator(".headlineGain").innerText(), /3\/3/);
  await click("Simulate fault on Scope 02");
  await click("Report a missed skill");
  await p.getByLabel("Anonymous student ID").fill("Z1");
  await p
    .getByLabel("Missed practice report")
    .fill("I missed voltage at 4 pm tomorrow");
  await click("Analyze report →");
  assert.equal(
    await p.getByLabel("Suggested skill").inputValue(),
    "Read peak voltage",
  );
  await click("Confirm missed turn");
  await p.getByText("No equipment offered").waitFor();
  await click("Lab analytics");
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  await click("Load demo");
  await click("Report a missed skill");
  await p.getByLabel("Missed practice report").fill("Something else");
  await click("Analyze report →");
  await p.getByText(/No clear skill/).waitFor();
  await click("Restart demo");
  await click("Restore Scope 02");
  await click("Undo last change");
  assert.match(await p.locator(".headlineGain").innerText(), /2\/3/);
  await click("Why this slot?");
  await p.locator(".studio").getByRole("button", { name: "Bala" }).click();
  await p
    .locator(".studio")
    .getByRole("button", { name: "Day 2 · 14:00" })
    .click();
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  console.log("browser passed");
  await click("Analyze a report ↓");
  await p.locator('input[type=date]').fill('2027-01-28')
  const download=p.waitForEvent('download')
  await click('Export schedule (.ics)')
  assert.match((await download).suggestedFilename(),/ics$/)
  await click('+ Slot');await click('Cancel')
  let cipher
  await p.route('**/api/workspace',async route=>{
   const body=route.request().postDataJSON()
   if(body.op==='save')cipher=body.cipher
   await route.fulfill({json:body.op==='save'?{id:'sample',token:'secret'}:body.op==='read'?{cipher}:body.op==='draft'?{text:'Synthetic draft'}:{removed:true},headers:{'access-control-allow-origin':'*'}})
  })
  await click('Prepare evidence');await click('Quick draft');await p.getByText(/Template ready|AI draft ready/).waitFor();await p.evaluate(()=>{window.Worker=class {postMessage(){queueMicrotask(()=>this.onmessage({data:{text:'Please review the waiting list against available equipment and confirm which supervised sessions can be restored?'}}))} terminate(){}}});await click('Generate with free AI')
  await p.getByText(/AI draft ready/).waitFor()
  await click('Save encrypted copy');await p.getByText(/Saved. Copy/).waitFor()
  await click('New session')
  await click('Restore cloud copy');await p.getByText(/Cloud copy restored/).waitFor()
  await click('Delete cloud copy');await p.getByText(/Cloud copy deleted/).waitFor()
} finally {
  await b.close();
}

assert.deepEqual(parse('5 volts at 3 pm').available,['15:00'])
assert.deepEqual(parse('scope 2 frequency 4 Hz').available,[])
assert.deepEqual(parse('5 students at 4 pm tomorrow').available,['Day 2 · 16:00'])
