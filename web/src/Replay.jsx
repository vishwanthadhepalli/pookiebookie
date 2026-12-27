import Icon from "./Icon.jsx";

// Start the thing again from the beginning.
export default function Replay({ onClick, children = "Replay" }) {
  return <button className="replay" onClick={onClick}><Icon name="replay" /> {children}</button>;
}
