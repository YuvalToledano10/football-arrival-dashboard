import { writeFile } from 'node:fs/promises';

const sleep = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));
const pages = await fetch('http://127.0.0.1:9222/json/list').then((response) => response.json());
const socket = new WebSocket(pages[0].webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.addEventListener('open', resolve, { once: true });
  socket.addEventListener('error', reject, { once: true });
});

let nextId = 0;
const pending = new Map();
socket.addEventListener('message', ({ data }) => {
  const message = JSON.parse(data);
  if (!message.id) return;
  const callback = pending.get(message.id);
  if (callback) {
    pending.delete(message.id);
    callback(message);
  }
});

const send = (method, params = {}) => new Promise((resolve, reject) => {
  const id = ++nextId;
  pending.set(id, (message) => message.error ? reject(new Error(message.error.message)) : resolve(message.result));
  socket.send(JSON.stringify({ id, method, params }));
});

const evaluate = async (expression) => {
  const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
  return result.result.value;
};

const clickButton = (label) => evaluate(`Array.from(document.querySelectorAll('button')).find((button) => button.textContent.trim() === ${JSON.stringify(label)}).click()`);
const clickPlayer = (id) => evaluate(`document.querySelector('[data-testid="player-${id}"]').dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Enter' }))`);
const clickPitch = (xRatio, yRatio) => evaluate(`(() => {
  const pitch = document.querySelector('[data-testid="football-pitch"]');
  const rect = pitch.getBoundingClientRect();
  pitch.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: rect.left + rect.width * ${xRatio}, clientY: rect.top + rect.height * ${yRatio} }));
})()`);
const dragPlayer = async (id, xRatio, yRatio) => {
  const points = await evaluate(`(() => {
    const marker = document.querySelector('[data-testid="player-${id}"]').getBoundingClientRect();
    const pitch = document.querySelector('[data-testid="football-pitch"]').getBoundingClientRect();
    return { startX: marker.left + marker.width / 2, startY: marker.top + marker.height / 2, endX: pitch.left + pitch.width * ${xRatio}, endY: pitch.top + pitch.height * ${yRatio} };
  })()`);
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: points.startX, y: points.startY, button: 'left', clickCount: 1 });
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: points.endX, y: points.endY, button: 'left' });
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: points.endX, y: points.endY, button: 'left', clickCount: 1 });
};
const waitForSelector = async (selector, timeoutMilliseconds = 20000) => {
  const deadline = Date.now() + timeoutMilliseconds;
  while (Date.now() < deadline) {
    if (await evaluate(`Boolean(document.querySelector(${JSON.stringify(selector)}))`)) return;
    await sleep(250);
  }
  throw new Error(`Timed out waiting for ${selector}`);
};
const dragBall = async (xRatio, yRatio) => {
  const points = await evaluate(`(() => {
    const marker = document.querySelector('[data-testid="match-ball"]').getBoundingClientRect();
    const pitch = document.querySelector('[data-testid="football-pitch"]').getBoundingClientRect();
    return { startX: marker.left + marker.width / 2, startY: marker.top + marker.height / 2, endX: pitch.left + pitch.width * ${xRatio}, endY: pitch.top + pitch.height * ${yRatio} };
  })()`);
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: points.startX, y: points.startY, button: 'left', clickCount: 1 });
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: points.endX, y: points.endY, button: 'left' });
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: points.endX, y: points.endY, button: 'left', clickCount: 1 });
};
const rightClickBall = async () => {
  const point = await evaluate(`(() => {
    const marker = document.querySelector('[data-testid="match-ball"]').getBoundingClientRect();
    return { x: marker.left + marker.width / 2, y: marker.top + marker.height / 2 };
  })()`);
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: point.x, y: point.y });
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: point.x, y: point.y, button: 'right', clickCount: 1 });
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: point.x, y: point.y, button: 'right', clickCount: 1 });
};

await send('Runtime.enable');
await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: 'http://127.0.0.1:5173' });
await waitForSelector('[data-testid="match-ball"]');

const results = {};
const ballBeforeDrag = await evaluate(`document.querySelector('[data-testid="match-ball"]')?.getAttribute('style')`);
await dragBall(.58, .42);
await sleep(150);
const ballAfterDrag = await evaluate(`document.querySelector('[data-testid="match-ball"]')?.getAttribute('style')`);
results.matchBallRenderedAndDraggable = Boolean(ballBeforeDrag) && ballBeforeDrag !== ballAfterDrag;
await clickPlayer('h2');
await rightClickBall();
await sleep(150);
results.ballHoverShowsRightClickHint = await evaluate(`getComputedStyle(document.querySelector('[data-testid="match-ball"] g')).opacity === '1'`);
const lockedRouteBeforeDrag = await evaluate(`(() => {
  const route = document.querySelector('[data-testid="route-h2"]');
  return route ? [route.getAttribute('x2'), route.getAttribute('y2')].join(',') : null;
})()`);
await dragBall(.72, .36);
await sleep(150);
const lockedRouteAfterDrag = await evaluate(`(() => {
  const route = document.querySelector('[data-testid="route-h2"]');
  return route ? [route.getAttribute('x2'), route.getAttribute('y2')].join(',') : null;
})()`);
results.ballTargetLockFollowsMovement = Boolean(lockedRouteBeforeDrag)
  && lockedRouteBeforeDrag !== lockedRouteAfterDrag
  && await evaluate(`document.querySelector('[data-testid="match-ball"]').getAttribute('aria-label').includes('מנתקת')`);
results.topBallLockButtonRemoved = await evaluate(`!document.querySelector('[data-testid="ball-target-toggle"]')`);

const lockShot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
await writeFile('dashboard-ball-lock.png', Buffer.from(lockShot.data, 'base64'));

await rightClickBall();
await sleep(100);
results.ballTargetUnlockClearsRoute = await evaluate(`!document.querySelector('[data-testid="route-h2"]') && document.querySelector('[data-testid="match-ball"]').getAttribute('aria-label').includes('מחברת')`);
await dragBall(.31, .27);
await clickButton('אפס הכול');
await sleep(100);
results.resetAllCentersBall = await evaluate(`document.querySelector('[data-testid="match-ball"]').getAttribute('style').includes('translate(52.5px, 34px)')`);
await clickPlayer('h2');
await clickButton('מצב השוואה מרובה');
for (const id of ['h2', 'a2', 'h3', 'h4', 'a5', 'a6']) await clickPlayer(id);
await clickPitch(.63, .47);
await sleep(500);

results.sixPlayersShareTarget = await evaluate(`document.querySelectorAll('[data-testid^="comparison-row-"]').length === 6 && document.querySelectorAll('[data-testid^="route-"]').length === 6`);
results.rankingHasLeader = await evaluate(`Array.from(document.querySelectorAll('[data-testid^="comparison-row-"]')).some((row) => row.textContent.includes('מגיע ראשון'))`);
results.firstArrivalMarkedOnPitch = await evaluate(`document.querySelectorAll('[data-testid^="fastest-player-"]').length === 1 && document.querySelector('[data-testid^="fastest-player-"]').textContent.includes('ראשון')`);

await clickPlayer('h7');
results.limitIsEnforced = await evaluate(`document.querySelector('[role="alert"]')?.textContent.includes('עד 6 שחקנים') && document.querySelectorAll('[data-testid^="comparison-row-"]').length === 6`);

const primaryBeforeDrag = await evaluate(`document.querySelector('[data-testid="comparison-row-h2"]').textContent`);
await dragPlayer('h2', .42, .72);
await sleep(200);
const primaryAfterDrag = await evaluate(`document.querySelector('[data-testid="comparison-row-h2"]').textContent`);
results.dragRecalculates = primaryBeforeDrag !== primaryAfterDrag && (await evaluate(`document.querySelectorAll('[data-testid^="route-"]').length`)) === 6;

await clickButton('הקבוצה היריבה בלבד');
results.hiddenPlayersRemovedFromComparison = await evaluate(`document.querySelectorAll('[data-testid^="comparison-row-"]').length === 3 && !document.querySelector('[data-testid="player-h2"]')`);
await clickButton('שתי הקבוצות');

const desktopShot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
await writeFile('dashboard-desktop.png', Buffer.from(desktopShot.data, 'base64'));

await send('Emulation.setDeviceMetricsOverride', { width: 900, height: 900, deviceScaleFactor: 1, mobile: false });
await sleep(250);
results.tabletRendered = await evaluate(`document.querySelector('[data-testid="football-pitch"]').getBoundingClientRect().width > 600`);
const tabletShot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
await writeFile('dashboard-tablet.png', Buffer.from(tabletShot.data, 'base64'));

console.log(JSON.stringify(results, null, 2));
socket.close();
if (Object.values(results).some((passed) => !passed)) process.exitCode = 1;
