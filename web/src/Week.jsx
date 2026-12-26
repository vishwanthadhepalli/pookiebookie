import Icon from "./Icon.jsx";
// Days are the student's own calendar days, so they are counted here and not on the server.
const dayOf = (date) => date.toDateString();
const daysAgo = (n) => {
  const date = new Date();
  date.setDate(date.getDate() - n);
  return date;
};

export default function Week({ activity }) {
  const counts = {};
  activity.forEach((at) => {
    const day = dayOf(new Date(at * 1000));
    counts[day] = (counts[day] || 0) + 1;
  });
  // A streak is still alive if the last activity was yesterday.
  let streak = 0;
  for (let n = counts[dayOf(daysAgo(0))] ? 0 : 1; counts[dayOf(daysAgo(n))]; n++) streak++;
  const week = [6, 5, 4, 3, 2, 1, 0].map((n) => {
    const date = daysAgo(n);
    return { date, n: counts[dayOf(date)] || 0, today: n === 0 };
  });
  const most = Math.max(1, ...week.map((d) => d.n));

  return (
    <div className="panel-card week">
      <div className="week-head">
        <strong><Icon name="flame" /> {streak} day streak</strong>
        <small>Activities this week</small>
      </div>
      <ol>
        {week.map(({ date, n, today }) => {
          const name = date.toLocaleDateString("en", { weekday: "long" });
          return (
            <li key={name} className={today ? "today" : ""} title={`${name}: ${n}`}>
              <span className="column">
                {n > 0 && <b>{n}</b>}
                <i style={{ height: `${(n / most) * 100}%` }} />
              </span>
              <small aria-hidden="true">{name[0]}</small>
              <span className="sr">{name}: {n}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
