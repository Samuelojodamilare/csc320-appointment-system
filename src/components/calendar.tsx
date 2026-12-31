export const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** Explains the calendar's colours in words. */
export function Legend() {
  return (
    <ul className="legend">
      <li>Free times</li>
      <li className="key-selected">Selected</li>
      <li className="key-closed">None free</li>
    </ul>
  );
}
