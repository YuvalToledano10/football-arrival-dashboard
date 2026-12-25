// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import App from './App';

afterEach(cleanup);

const setPitchRect = (width = 1050, height = 680) => {
  const pitch = screen.getByTestId('football-pitch');
  Object.defineProperty(pitch, 'getBoundingClientRect', {
    configurable: true,
    value: () => ({ left: 0, top: 0, width, height, right: width, bottom: height, x: 0, y: 0, toJSON: () => ({}) }),
  });
  return pitch;
};

const readMetric = (label: string) => screen.getByText(label).nextElementSibling?.textContent ?? '';
const clickPlayer = (id: string, pointerId = 1) => {
  const marker = screen.getByTestId(`player-${id}`);
  fireEvent.pointerDown(marker, { pointerId, clientX: 100, clientY: 100 });
  fireEvent.pointerUp(marker, { pointerId, clientX: 100, clientY: 100 });
};
const dragPlayer = (id: string, toX: number, toY: number, pointerId = 2) => {
  const marker = screen.getByTestId(`player-${id}`);
  fireEvent.pointerDown(marker, { pointerId, clientX: 100, clientY: 100 });
  fireEvent.pointerMove(marker, { pointerId, clientX: toX, clientY: toY });
  fireEvent.pointerUp(marker, { pointerId, clientX: toX, clientY: toY });
};

const dragBall = (toX: number, toY: number, pointerId = 20) => {
  const ball = screen.getByTestId('match-ball');
  fireEvent.pointerDown(ball, { pointerId, clientX: 500, clientY: 320 });
  fireEvent.pointerMove(ball, { pointerId, clientX: toX, clientY: toY });
  fireEvent.pointerUp(ball, { pointerId, clientX: toX, clientY: toY });
};

describe('football coaching flow', () => {
  it('shows a draggable match ball, keeps it normalized on resize, and does not create a target', () => {
    render(<App />);
    fireEvent.click(screen.getByTitle('הגדרות מגרש, מערכים והצגה'));
    setPitchRect();
    const ball = screen.getByTestId('match-ball');
    expect(ball.getAttribute('style')).toContain('translate(52.5px, 34px)');

    fireEvent.click(screen.getByRole('button', { name: 'בחר מגרש' }));
    fireEvent.click(screen.getByText('מגרש קומפקטי'));
    expect(ball.getAttribute('style')).toContain('translate(50px, 32px)');

    setPitchRect(1000, 640);
    clickPlayer('h2');
    dragBall(250, 160);
    expect(ball.getAttribute('style')).toContain('translate(25px, 16px)');
    expect(screen.queryByTestId('route-h2')).toBeNull();

    fireEvent.keyDown(ball, { key: 'ArrowRight' });
    expect(ball.getAttribute('style')).toContain('translate(26px, 16px)');
  });

  it('locks a selected player target to the movable ball and clears the target on unlock', () => {
    render(<App />);
    fireEvent.click(screen.getByTitle('הגדרות מגרש, מערכים והצגה'));
    setPitchRect();
    const ball = screen.getByTestId('match-ball');
    expect(screen.queryByTestId('ball-target-toggle')).toBeNull();
    fireEvent.contextMenu(ball);
    expect(screen.queryByTestId('route-h2')).toBeNull();

    clickPlayer('h2');
    fireEvent.contextMenu(ball);
    expect(screen.getByText('מחובר')).toBeTruthy();
    expect(screen.getByTestId('route-h2')).toBeTruthy();
    expect(ball.getAttribute('aria-label')).toContain('לחיצה ימנית מנתקת');

    const distanceBefore = readMetric('מרחק מהכדור');
    dragBall(800, 340);
    expect(readMetric('מרחק מהכדור')).not.toBe(distanceBefore);
    expect(screen.getByTestId('route-h2')).toBeTruthy();

    fireEvent.contextMenu(ball);
    expect(screen.queryByTestId('route-h2')).toBeNull();
    expect(screen.getByText('לא נבחרה')).toBeTruthy();
  });

  it('toggles the ball target with a right click without dragging the ball', () => {
    render(<App />);
    fireEvent.click(screen.getByTitle('הגדרות מגרש, מערכים והצגה'));
    setPitchRect();
    clickPlayer('h2');
    const ball = screen.getByTestId('match-ball');
    const positionBefore = ball.getAttribute('style');

    fireEvent.pointerDown(ball, { pointerId: 30, button: 2, clientX: 525, clientY: 340 });
    fireEvent.pointerMove(ball, { pointerId: 30, button: 2, clientX: 800, clientY: 500 });
    fireEvent.pointerUp(ball, { pointerId: 30, button: 2, clientX: 800, clientY: 500 });
    expect(ball.getAttribute('style')).toBe(positionBefore);

    expect(fireEvent.contextMenu(ball)).toBe(false);
    expect(screen.getByTestId('route-h2')).toBeTruthy();
    expect(ball.getAttribute('aria-label')).toContain('לחיצה ימנית מנתקת');

    fireEvent.contextMenu(ball);
    expect(screen.queryByTestId('route-h2')).toBeNull();
    expect(ball.getAttribute('aria-label')).toContain('לחיצה ימנית מחברת');
  });

  it('uses the movable ball as one shared target and updates the visibly marked leader', async () => {
    render(<App />);
    fireEvent.click(screen.getByTitle('הגדרות מגרש, מערכים והצגה'));
    setPitchRect();
    fireEvent.click(screen.getByRole('button', { name: 'מצב השוואה מרובה' }));
    clickPlayer('h2');
    clickPlayer('a2', 2);
    fireEvent.contextMenu(screen.getByTestId('match-ball'));

    expect(screen.getByRole('heading', { name: 'מי מגיע ראשון לכדור?' })).toBeTruthy();
    expect(screen.getByTestId('route-h2')).toBeTruthy();
    expect(screen.getByTestId('route-a2')).toBeTruthy();
    const readPlayerPosition = (id: string) => {
      const match = screen.getByTestId(`player-${id}`).getAttribute('style')?.match(/translate\(([\d.]+)px, ([\d.]+)px\)/);
      return { x: Number(match?.[1]), y: Number(match?.[2]) };
    };
    const homePosition = readPlayerPosition('h2');
    dragBall(homePosition.x * 10, homePosition.y * 10);
    await waitFor(() => expect(screen.getByTestId('fastest-player-h2')).toBeTruthy());

    const awayPosition = readPlayerPosition('a2');
    dragBall(awayPosition.x * 10, awayPosition.y * 10, 21);
    await waitFor(() => expect(screen.getByTestId('fastest-player-a2')).toBeTruthy());
    expect(screen.queryByTestId('fastest-player-h2')).toBeNull();
    expect(screen.getAllByTestId(/route-/)).toHaveLength(2);
  });

  it('selects a player without setting a target, then supports live and replaceable locked targets', async () => {
    render(<App />);
    fireEvent.click(screen.getByTitle('הגדרות מגרש, מערכים והצגה'));
    const pitch = setPitchRect();

    clickPlayer('h2');
    expect(screen.getByRole('heading', { name: 'נועם כהן' })).toBeTruthy();
    expect(screen.getByText('לא נבחרה')).toBeTruthy();

    fireEvent.mouseMove(pitch, { clientX: 525, clientY: 340 });
    expect(screen.getByText('חיה')).toBeTruthy();
    expect(readMetric('מרחק מהיעד')).not.toBe('—');

    fireEvent.click(pitch, { clientX: 700, clientY: 400 });
    expect(screen.getByText('נעולה')).toBeTruthy();
    expect(screen.getByText('X 70.0 · Y 40.0')).toBeTruthy();

    fireEvent.click(pitch, { clientX: 800, clientY: 500 });
    expect(screen.getByText('X 80.0 · Y 50.0')).toBeTruthy();
    await waitFor(() => expect(screen.getByText(/קמ״ש/)).toBeTruthy());
    expect(readMetric('זמן הגעה משוער')).not.toBe('—');
  });

  it('changes home and away formations independently', () => {
    render(<App />);
    fireEvent.click(screen.getByTitle('הגדרות מגרש, מערכים והצגה'));
    const homeMarker = screen.getByTestId('player-h5');
    const awayMarker = screen.getByTestId('player-a5');
    const initialHomeTransform = homeMarker.getAttribute('style');
    const initialAwayTransform = awayMarker.getAttribute('style');

    fireEvent.change(screen.getByLabelText('מערך הקבוצה שלי'), { target: { value: '3-5-2' } });
    expect(homeMarker.getAttribute('style')).not.toBe(initialHomeTransform);
    expect(awayMarker.getAttribute('style')).toBe(initialAwayTransform);

    fireEvent.change(screen.getByLabelText('מערך הקבוצה היריבה'), { target: { value: '5-3-2' } });
    expect(awayMarker.getAttribute('style')).not.toBe(initialAwayTransform);
  });

  it('keeps the selected player and recalculates results after a formation change', async () => {
    render(<App />);
    fireEvent.click(screen.getByTitle('הגדרות מגרש, מערכים והצגה'));
    const pitch = setPitchRect();
    clickPlayer('h7');
    fireEvent.click(pitch, { clientX: 880, clientY: 340 });
    await waitFor(() => expect(readMetric('זמן הגעה משוער')).not.toBe('—'));
    const distanceBefore = readMetric('מרחק מהיעד');
    const timeBefore = readMetric('זמן הגעה משוער');

    fireEvent.change(screen.getByLabelText('מערך הקבוצה שלי'), { target: { value: '4-4-2' } });
    expect(screen.getByRole('heading', { name: 'רועי שחר' })).toBeTruthy();
    expect(readMetric('מרחק מהיעד')).not.toBe(distanceBefore);
    expect(readMetric('זמן הגעה משוער')).not.toBe(timeBefore);
  });

  it('selects a pitch preset and preserves the target relative location', () => {
    render(<App />);
    fireEvent.click(screen.getByTitle('הגדרות מגרש, מערכים והצגה'));
    const pitch = setPitchRect();
    clickPlayer('h2');
    fireEvent.click(pitch, { clientX: 525, clientY: 340 });
    expect(screen.getByText('X 52.5 · Y 34.0')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'בחר מגרש' }));
    fireEvent.click(screen.getByText('מגרש קומפקטי'));

    expect(screen.getByTestId('football-pitch').getAttribute('viewBox')).toBe('0 0 100 64');
    expect(screen.getByText('X 50.0 · Y 32.0')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'נועם כהן' })).toBeTruthy();
  });

  it('supports custom dimensions and rejects invalid values', () => {
    render(<App />);
    fireEvent.click(screen.getByTitle('הגדרות מגרש, מערכים והצגה'));
    fireEvent.click(screen.getByRole('button', { name: /מידות המגרש:/ }));
    fireEvent.change(screen.getByLabelText('אורך'), { target: { value: '102' } });
    fireEvent.change(screen.getByLabelText('רוחב'), { target: { value: '66' } });
    fireEvent.click(screen.getByRole('button', { name: 'שמור' }));
    expect(screen.getByText('מידות מותאמות אישית')).toBeTruthy();
    expect(screen.getByTestId('football-pitch').getAttribute('viewBox')).toBe('0 0 102 66');

    fireEvent.click(screen.getByRole('button', { name: /מידות המגרש:/ }));
    fireEvent.change(screen.getByLabelText('אורך'), { target: { value: '0' } });
    fireEvent.click(screen.getByRole('button', { name: 'שמור' }));
    expect(screen.getByRole('alert').textContent).toBe('יש להזין מידות תקינות במטרים');
    expect(screen.getByTestId('football-pitch').getAttribute('viewBox')).toBe('0 0 102 66');
  });

  it('shows missing performance data clearly and clears player and target together', async () => {
    render(<App />);
    fireEvent.click(screen.getByTitle('הגדרות מגרש, מערכים והצגה'));
    const pitch = setPitchRect();
    clickPlayer('a7');
    expect(await screen.findByText('אין נתוני מהירות', {}, { timeout: 1000 })).toBeTruthy();
    fireEvent.click(pitch, { clientX: 600, clientY: 300 });
    fireEvent.click(screen.getByRole('button', { name: 'נקה בחירה' }));
    expect(screen.getAllByText('בחרו שחקן והתחברו לכדור בקליק ימני').length).toBe(1);
  });

  it('hides and restores teams without losing manual positions, and clears a hidden selection', () => {
    render(<App />);
    fireEvent.click(screen.getByTitle('הגדרות מגרש, מערכים והצגה'));
    setPitchRect();
    dragPlayer('a2', 500, 300);
    const movedStyle = screen.getByTestId('player-a2').getAttribute('style');

    clickPlayer('a2');
    expect(screen.getByRole('heading', { name: 'תום ארז' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'הקבוצה שלי בלבד' }));
    expect(screen.queryByTestId('player-a2')).toBeNull();
    expect(screen.queryByRole('heading', { name: 'תום ארז' })).toBeNull();
    expect(screen.getByTestId('player-h2')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'שתי הקבוצות' }));
    expect(screen.getByTestId('player-a2').getAttribute('style')).toBe(movedStyle);
  });

  it('selects multiple players from both teams, draws shared-target routes, removes players, and promotes a new primary', async () => {
    render(<App />);
    fireEvent.click(screen.getByTitle('הגדרות מגרש, מערכים והצגה'));
    const pitch = setPitchRect();
    fireEvent.click(screen.getByRole('button', { name: 'מצב השוואה מרובה' }));
    clickPlayer('h2');
    clickPlayer('a2', 2);
    clickPlayer('h3', 3);
    fireEvent.click(pitch, { clientX: 600, clientY: 340 });

    expect(screen.getByTestId('route-h2')).toBeTruthy();
    expect(screen.getByTestId('route-a2')).toBeTruthy();
    expect(screen.getByTestId('route-h3')).toBeTruthy();
    expect(screen.getByTestId('comparison-row-h2').textContent).toContain('שחקן מרכזי');
    expect(screen.getByTestId('comparison-row-a2').textContent).toContain('תום ארז');
    await waitFor(() => expect(screen.getByTestId('comparison-row-h2').textContent).toMatch(/\d+\.\d+ שנ׳/));

    clickPlayer('h3', 3);
    expect(screen.queryByTestId('comparison-row-h3')).toBeNull();
    expect(screen.queryByTestId('route-h3')).toBeNull();

    clickPlayer('h2', 4);
    expect(screen.queryByTestId('comparison-row-h2')).toBeNull();
    expect(screen.getByTestId('comparison-row-a2').textContent).toContain('שחקן מרכזי');
  });

  it('keeps a valid comparison result when the other player has missing data', async () => {
    render(<App />);
    fireEvent.click(screen.getByTitle('הגדרות מגרש, מערכים והצגה'));
    const pitch = setPitchRect();
    fireEvent.click(screen.getByRole('button', { name: 'מצב השוואה מרובה' }));
    clickPlayer('h2');
    clickPlayer('a7', 2);
    fireEvent.click(pitch, { clientX: 650, clientY: 350 });
    await waitFor(() => expect(screen.getByTestId('comparison-row-a7').textContent).toContain('אין נתוני מהירות'));
    await waitFor(() =>
      expect(screen.getByTestId('comparison-row-h2').textContent).toMatch(/\d+\.\d+ שנ׳/),
    );
    expect(screen.getByTestId('route-a7')).toBeTruthy();
  });

  it('enforces six unique comparison players without replacing existing selections', () => {
    render(<App />);
    fireEvent.click(screen.getByTitle('הגדרות מגרש, מערכים והצגה'));
    const pitch = setPitchRect();
    fireEvent.click(screen.getByRole('button', { name: 'מצב השוואה מרובה' }));
    ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'].forEach((id, index) => clickPlayer(id, index + 1));
    fireEvent.click(pitch, { clientX: 600, clientY: 340 });
    expect(screen.getAllByTestId(/comparison-row-/)).toHaveLength(6);
    expect(screen.getAllByTestId(/route-/)).toHaveLength(6);

    clickPlayer('h7', 8);
    expect(screen.getByRole('alert').textContent).toBe('ניתן להשוות עד 6 שחקנים במקביל');
    expect(screen.queryByTestId('comparison-row-h7')).toBeNull();
    expect(screen.getAllByTestId(/comparison-row-/)).toHaveLength(6);
  });

  it('marks the first-arriving player without selection-order numbers and links row hover to the matching line', async () => {
    render(<App />);
    fireEvent.click(screen.getByTitle('הגדרות מגרש, מערכים והצגה'));
    const pitch = setPitchRect();
    fireEvent.click(screen.getByRole('button', { name: 'מצב השוואה מרובה' }));
    clickPlayer('h2');
    clickPlayer('a2', 2);
    fireEvent.click(pitch, { clientX: 600, clientY: 340 });

    await waitFor(() => expect(screen.getAllByTestId(/fastest-player-/)).toHaveLength(1));
    expect(screen.getAllByTestId(/fastest-player-/)[0].textContent).toBe('ראשון');
    expect(screen.getAllByText('מגיע ראשון')).toHaveLength(1);
    const primaryRouteGroup = screen.getByTestId('route-h2').parentElement!;
    const otherRouteGroup = screen.getByTestId('route-a2').parentElement!;
    const primaryBefore = primaryRouteGroup.getAttribute('class');
    const otherBefore = otherRouteGroup.getAttribute('class');
    fireEvent.mouseEnter(screen.getByTestId('comparison-row-h2'));
    expect(primaryRouteGroup.getAttribute('class')).not.toBe(primaryBefore);
    expect(otherRouteGroup.getAttribute('class')).not.toBe(otherBefore);
  });

  it('removes only hidden compared players and preserves multi-selection through a formation change', () => {
    render(<App />);
    fireEvent.click(screen.getByTitle('הגדרות מגרש, מערכים והצגה'));
    fireEvent.click(screen.getByRole('button', { name: 'מצב השוואה מרובה' }));
    clickPlayer('h2');
    clickPlayer('a2', 2);
    clickPlayer('h3', 3);
    fireEvent.change(screen.getByLabelText('מערך הקבוצה שלי'), { target: { value: '3-5-2' } });
    expect(screen.getByTestId('comparison-row-h2')).toBeTruthy();
    expect(screen.getByTestId('comparison-row-a2')).toBeTruthy();
    expect(screen.getByTestId('comparison-row-h3')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'הקבוצה שלי בלבד' }));
    expect(screen.getByTestId('comparison-row-h2')).toBeTruthy();
    expect(screen.getByTestId('comparison-row-h3')).toBeTruthy();
    expect(screen.queryByTestId('comparison-row-a2')).toBeNull();
  });

  it('separates dragging from clicking, clamps positions, and recalculates a selected player', async () => {
    render(<App />);
    fireEvent.click(screen.getByTitle('הגדרות מגרש, מערכים והצגה'));
    const pitch = setPitchRect();
    const initialStyle = screen.getByTestId('player-h2').getAttribute('style');
    dragPlayer('h2', 500, 300);
    expect(screen.getByTestId('player-h2').getAttribute('style')).not.toBe(initialStyle);
    expect(screen.queryByRole('heading', { name: 'נועם כהן' })).toBeNull();
    expect(screen.queryByTestId('route-h2')).toBeNull();

    dragPlayer('h3', -100, 900, 3);
    expect(screen.getByTestId('player-h3').getAttribute('style')).toContain('translate(0px, 68px)');

    clickPlayer('h2', 4);
    fireEvent.click(pitch, { clientX: 800, clientY: 400 });
    await waitFor(() => expect(readMetric('זמן הגעה משוער')).not.toBe('—'));
    const distanceBefore = readMetric('מרחק מהיעד');
    dragPlayer('h2', 650, 300, 5);
    expect(readMetric('מרחק מהיעד')).not.toBe(distanceBefore);
    expect(screen.getByText('נעולה')).toBeTruthy();
  });

  it('preserves a dragged position through resizing and resets only the requested team', () => {
    render(<App />);
    fireEvent.click(screen.getByTitle('הגדרות מגרש, מערכים והצגה'));
    setPitchRect();
    dragPlayer('h5', 525, 340);
    dragPlayer('a5', 630, 272, 3);
    const awayManualStyle = screen.getByTestId('player-a5').getAttribute('style');

    fireEvent.click(screen.getByRole('button', { name: 'בחר מגרש' }));
    fireEvent.click(screen.getByText('מגרש קומפקטי'));
    expect(screen.getByTestId('player-h5').getAttribute('style')).toContain('translate(50px, 32px)');

    const awayAfterResize = screen.getByTestId('player-a5').getAttribute('style');
    fireEvent.change(screen.getByLabelText('מערך הקבוצה שלי'), { target: { value: '3-5-2' } });
    expect(screen.getByTestId('player-h5').getAttribute('style')).not.toContain('translate(50px, 32px)');
    expect(screen.getByTestId('player-a5').getAttribute('style')).toBe(awayAfterResize);
    expect(awayAfterResize).not.toBe(awayManualStyle);

    fireEvent.click(screen.getByRole('button', { name: 'הקבוצה היריבה' }));
    expect(screen.getByTestId('player-a5').getAttribute('style')).not.toBe(awayAfterResize);
  });

  it('returns both player positions and the ball to their defaults when resetting all', () => {
    render(<App />);
    fireEvent.click(screen.getByTitle('הגדרות מגרש, מערכים והצגה'));
    setPitchRect();
    const ball = screen.getByTestId('match-ball');
    const player = screen.getByTestId('player-h5');
    const initialPlayerPosition = player.getAttribute('style');

    dragPlayer('h5', 700, 400);
    dragBall(800, 500);
    expect(player.getAttribute('style')).not.toBe(initialPlayerPosition);
    expect(ball.getAttribute('style')).toContain('translate(80px, 50px)');

    fireEvent.click(screen.getByRole('button', { name: 'אפס הכול' }));
    expect(player.getAttribute('style')).toBe(initialPlayerPosition);
    expect(ball.getAttribute('style')).toContain('translate(52.5px, 34px)');
  });
});
